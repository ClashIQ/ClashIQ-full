package matchmaking

import (
	"context"
	"log"
	"math"
	"sync"
	"time"

	"github.com/examarena/backend/internal/battle"
	"github.com/google/uuid"
)

const liveWait = 10 * time.Second

var BotUserID = battle.BotUserID

// BotMatchCallback is called after a bot battle is created so the engine can
// start the bot's auto-answer goroutine.
type BotMatchCallback func(battleID, botUserID uuid.UUID)

// MatchCreatorFunc creates a new authoritative battle and returns its ID.
type MatchCreatorFunc func(ctx context.Context, examID uuid.UUID, mode string, p1, p2 uuid.UUID) (*uuid.UUID, error)

type MatcherEngine struct {
	queueMgr        *RedisQueueManager
	createMatch     MatchCreatorFunc
	onBotMatch      BotMatchCallback
	queueMu         sync.Mutex
	activeQueues    map[string]uint64
	queueGeneration uint64
	stopCh          chan struct{}
}

func NewMatcherEngine(queueMgr *RedisQueueManager, createMatch MatchCreatorFunc) *MatcherEngine {
	return &MatcherEngine{
		queueMgr:     queueMgr,
		createMatch:  createMatch,
		activeQueues: make(map[string]uint64),
		stopCh:       make(chan struct{}),
	}
}

// SetBotMatchCallback registers a callback invoked when a player is matched with the bot.
func (m *MatcherEngine) SetBotMatchCallback(cb BotMatchCallback) {
	m.onBotMatch = cb
}

func (m *MatcherEngine) RegisterQueue(queueKey string) {
	m.queueMu.Lock()
	m.queueGeneration++
	m.activeQueues[queueKey] = m.queueGeneration
	m.queueMu.Unlock()
}

func (m *MatcherEngine) Start(ctx context.Context) {
	ticker := time.NewTicker(500 * time.Millisecond)
	go func() {
		defer ticker.Stop()
		for {
			select {
			case <-m.stopCh:
				return
			case <-ctx.Done():
				return
			case <-ticker.C:
				m.matchTick(ctx)
			}
		}
	}()
}

func (m *MatcherEngine) Stop() {
	close(m.stopCh)
}

func (m *MatcherEngine) matchTick(ctx context.Context) {
	now := time.Now().UnixMilli()

	m.queueMu.Lock()
	queues := make(map[string]uint64, len(m.activeQueues))
	for key, generation := range m.activeQueues {
		queues[key] = generation
	}
	m.queueMu.Unlock()
	for queueKey, generation := range queues {
		candidates, err := m.queueMgr.GetQueueCandidates(ctx, queueKey)
		if err != nil {
			continue
		}
		// Auto-unregister empty queues so we stop polling them
		if len(candidates) == 0 {
			m.queueMu.Lock()
			if m.activeQueues[queueKey] == generation {
				delete(m.activeQueues, queueKey)
			}
			m.queueMu.Unlock()
			continue
		}

		used := make([]bool, len(candidates))
		for i, player := range candidates {
			if used[i] {
				continue
			}
			wait := time.Duration(now-player.EnqueuedAt) * time.Millisecond
			if wait > time.Minute {
				_ = m.queueMgr.RemoveExpiredMember(ctx, queueKey, player)
				continue
			}
			j := closestOpponent(candidates, used, i, wait)
			if j >= 0 {
				used[j] = true
				m.makeMatch(ctx, queueKey, player, &candidates[j])
			} else if wait >= liveWait {
				m.makeMatch(ctx, queueKey, player, nil)
			}
		}
	}
}

// Tickets arrive oldest first. At the deadline any remaining player in this
// exam, mode and language takes priority over a simulated opponent.
func closestOpponent(candidates []QueueMember, used []bool, i int, wait time.Duration) int {
	tolerance := 80 + 15*wait.Seconds()
	best, closest := -1, math.MaxFloat64
	for j := i + 1; j < len(candidates); j++ {
		if used[j] || candidates[i].UserID == candidates[j].UserID {
			continue
		}
		diff := math.Abs(float64(candidates[i].Rating - candidates[j].Rating))
		if diff < closest && (diff <= tolerance || wait >= liveWait) {
			best, closest = j, diff
		}
	}
	return best
}

func (m *MatcherEngine) makeMatch(ctx context.Context, queue string, player QueueMember, peer *QueueMember) {
	opponentID := BotUserID
	members := []QueueMember{player}
	if peer != nil {
		opponentID = peer.UserID
		members = append(members, *peer)
	}
	claimed, err := m.queueMgr.claim(ctx, queue, members)
	if !claimed || err != nil {
		return
	}
	examID, mode := parseQueueKey(queue)
	battleID, err := m.createMatch(ctx, examID, mode, player.UserID, opponentID)
	if err != nil || battleID == nil {
		log.Printf("Could not create match for %s: %v", player.UserID, err)
		for _, member := range members {
			if err := m.queueMgr.restore(ctx, queue, member); err != nil {
				log.Printf("Could not restore ticket for %s: %v", member.UserID, err)
			}
		}
		return
	}
	if err := m.queueMgr.publishMatch(ctx, *battleID, player.UserID, opponentID, members); err != nil {
		log.Printf("Could not publish match %s: %v", *battleID, err)
		return
	}
	if peer == nil && m.onBotMatch != nil {
		go m.onBotMatch(*battleID, BotUserID)
	}
}

func parseQueueKey(queueKey string) (uuid.UUID, string) {
	// Pattern: matchmaking:{exam_id}:{mode}:{lang}
	var (
		prefix  string
		examStr string
		mode    string
		lang    string
	)
	_, _ = ParseQueueParts(queueKey, &prefix, &examStr, &mode, &lang)
	examID, _ := uuid.Parse(examStr)
	return examID, mode
}

func ParseQueueParts(key string, prefix, examID, mode, lang *string) (int, error) {
	parts := [4]*string{prefix, examID, mode, lang}
	curr := 0
	start := 0
	for i := 0; i <= len(key); i++ {
		if i == len(key) || key[i] == ':' {
			if curr < 4 {
				*parts[curr] = key[start:i]
				curr++
			}
			start = i + 1
		}
	}
	return curr, nil
}

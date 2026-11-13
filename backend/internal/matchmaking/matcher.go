package matchmaking

import (
	"context"
	"log"
	"math"
	"sync"
	"time"

	"github.com/google/uuid"
)

// BotUserID is the well-known UUID for the ClashIQ bot dummy player.
var BotUserID = uuid.MustParse("00000000-0000-0000-0000-000000000001")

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

		matchedIndices := make(map[int]bool)

		// ── Real-player matching ─────────────────────────────────────────────
		if len(candidates) >= 2 {
			for i := 0; i < len(candidates); i++ {
				if matchedIndices[i] {
					continue
				}

				p1 := candidates[i]
				waitSeconds := float64(now-p1.EnqueuedAt) / 1000.0

				// 60-second hard timeout — dequeue silently
				if waitSeconds > 60 {
					_ = m.queueMgr.RemoveExpiredMember(ctx, queueKey, p1)
					matchedIndices[i] = true
					continue
				}

				// Dynamic Elo Tolerance Expansion
				// Base: 80 pts, grows 15 pts/sec, capped at 400 pts
				tolerance := 80.0 + (waitSeconds * 15.0)
				if tolerance > 400.0 {
					tolerance = 400.0
				}

				bestMatchIndex := -1
				closestDiff := math.MaxFloat64

				for j := i + 1; j < len(candidates); j++ {
					if matchedIndices[j] || now-candidates[j].EnqueuedAt > 60_000 {
						continue
					}
					p2 := candidates[j]
					diff := math.Abs(float64(p1.Rating - p2.Rating))
					if diff <= tolerance && diff < closestDiff {
						closestDiff = diff
						bestMatchIndex = j
					}
				}

				if bestMatchIndex == -1 {
					continue
				}

				p2 := candidates[bestMatchIndex]

				locked1, err1 := m.queueMgr.AcquireLock(ctx, p1.UserID, 5*time.Second)
				locked2, err2 := m.queueMgr.AcquireLock(ctx, p2.UserID, 5*time.Second)
				if !locked1 || !locked2 || err1 != nil || err2 != nil {
					if locked1 {
						m.queueMgr.ReleaseLock(ctx, p1.UserID)
					}
					if locked2 {
						m.queueMgr.ReleaseLock(ctx, p2.UserID)
					}
					continue
				}

				m.queueMgr.RemoveCandidates(ctx, queueKey, p1, p2)
				matchedIndices[i] = true
				matchedIndices[bestMatchIndex] = true

				examID, mode := parseQueueKey(queueKey)
				battleID, err := m.createMatch(ctx, examID, mode, p1.UserID, p2.UserID)
				if err != nil {
					log.Printf("Failed to spawn battle for %s and %s: %v", p1.UserID, p2.UserID, err)
				} else if battleID != nil {
					m.queueMgr.SetMatchedBattle(ctx, p1.UserID, *battleID, p2.UserID)
					m.queueMgr.SetMatchedBattle(ctx, p2.UserID, *battleID, p1.UserID)
					log.Printf("✓ Match created: Battle %s between %s (Elo %d) and %s (Elo %d)", battleID, p1.UserID, p1.Rating, p2.UserID, p2.Rating)
				}

				m.queueMgr.ReleaseLock(ctx, p1.UserID)
				m.queueMgr.ReleaseLock(ctx, p2.UserID)
			}
		}

		// ── Bot fallback: waiting ≥ 10 s without a real opponent ─────────────
		for i := 0; i < len(candidates); i++ {
			if matchedIndices[i] {
				continue
			}
			p1 := candidates[i]
			waitSeconds := float64(now-p1.EnqueuedAt) / 1000.0
			if waitSeconds > 60 {
				_ = m.queueMgr.RemoveExpiredMember(ctx, queueKey, p1)
				continue
			}
			if waitSeconds < 10 {
				continue
			}

			locked, err := m.queueMgr.AcquireLock(ctx, p1.UserID, 5*time.Second)
			if !locked || err != nil {
				continue
			}

			if err := m.queueMgr.ClaimBotCandidate(ctx, queueKey, p1); err != nil {
				m.queueMgr.ReleaseLock(ctx, p1.UserID)
				continue
			}
			matchedIndices[i] = true

			examID, mode := parseQueueKey(queueKey)
			battleID, err := m.createMatch(ctx, examID, mode, p1.UserID, BotUserID)
			if err != nil {
				log.Printf("Failed to spawn bot battle for %s: %v", p1.UserID, err)
			} else if battleID != nil {
				m.queueMgr.SetMatchedBattle(ctx, p1.UserID, *battleID, BotUserID)
				log.Printf("🤖 Bot match: Battle %s — %s (Elo %d) vs Bot", battleID, p1.UserID, p1.Rating)
				if m.onBotMatch != nil {
					go m.onBotMatch(*battleID, BotUserID)
				}
			}

			m.queueMgr.ReleaseLock(ctx, p1.UserID)
		}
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

package matchmaking

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"time"

	"github.com/google/uuid"
	goredis "github.com/redis/go-redis/v9"
)

var (
	ErrAlreadyQueued = errors.New("user is already waiting in matchmaking queue")
	ErrNotQueued     = errors.New("user is not currently queued")
)

type QueueMember struct {
	UserID     uuid.UUID `json:"user_id"`
	Rating     int       `json:"rating"`
	EnqueuedAt int64     `json:"enqueued_at"`
	// rawJSON holds the exact bytes stored in the sorted set so callers
	// can call ZREM without an extra ZRANGE scan.
	rawJSON string
}

type RedisQueueManager struct {
	client *goredis.Client
}

func NewRedisQueueManager(client *goredis.Client) *RedisQueueManager {
	return &RedisQueueManager{client: client}
}

func (m *RedisQueueManager) BuildQueueKey(examID uuid.UUID, mode, language string) string {
	if language == "" {
		language = "en"
	}
	return fmt.Sprintf("matchmaking:%s:%s:%s", examID.String(), mode, language)
}

func (m *RedisQueueManager) UserTrackerKey(userID uuid.UUID) string {
	return fmt.Sprintf("matchmaking:user:%s", userID.String())
}

var enqueue = goredis.NewScript(`
	local queue = redis.call('HGET', KEYS[2], 'queue_key')
	if queue then
		if queue == KEYS[1] then return tonumber(redis.call('HGET', KEYS[2], 'enqueued_at')) end
		return 0
	end
	redis.call('DEL', KEYS[3])
	redis.call('ZADD', KEYS[1], ARGV[1], ARGV[2])
	redis.call('HSET', KEYS[2], 'queue_key', KEYS[1], 'enqueued_at', ARGV[1], 'member_json', ARGV[2],
		'exam_id', ARGV[3], 'game_mode', ARGV[4], 'rating', ARGV[5])
	redis.call('EXPIRE', KEYS[2], 120)
	return tonumber(ARGV[1])
`)

func (m *RedisQueueManager) Enqueue(ctx context.Context, examID, userID uuid.UUID, mode, language string, rating int) (time.Time, error) {
	member := QueueMember{UserID: userID, Rating: rating, EnqueuedAt: time.Now().UnixMilli()}
	raw, err := json.Marshal(member)
	if err != nil {
		return time.Time{}, err
	}
	keys := []string{m.BuildQueueKey(examID, mode, language), m.UserTrackerKey(userID), resultKey(userID)}
	joined, err := enqueue.Run(ctx, m.client, keys, member.EnqueuedAt, raw, examID.String(), mode, rating).Int64()
	if err == nil && joined == 0 {
		err = ErrAlreadyQueued
	}
	return time.UnixMilli(joined), err
}

var cancelTicket = goredis.NewScript(`
	local queue = redis.call('HGET', KEYS[1], 'queue_key')
	local member = redis.call('HGET', KEYS[1], 'member_json')
	if not queue or not member or redis.call('ZREM', queue, member) == 0 then return 0 end
	return redis.call('DEL', KEYS[1])
`)

func (m *RedisQueueManager) Dequeue(ctx context.Context, userID uuid.UUID) error {
	removed, err := cancelTicket.Run(ctx, m.client, []string{m.UserTrackerKey(userID)}).Int()
	if err == nil && removed == 0 {
		return ErrNotQueued
	}
	return err
}

func (m *RedisQueueManager) GetQueueCandidates(ctx context.Context, queueKey string) ([]QueueMember, error) {
	rawMembers, err := m.client.ZRange(ctx, queueKey, 0, -1).Result()
	if err != nil {
		return nil, err
	}

	var candidates []QueueMember
	for _, raw := range rawMembers {
		var member QueueMember
		if err := json.Unmarshal([]byte(raw), &member); err == nil {
			member.rawJSON = raw // preserve exact bytes for O(1) ZREM later
			candidates = append(candidates, member)
		}
	}
	return candidates, nil
}

// Reserve exact tickets together. A cancelled, replaced or already claimed
// ticket cannot create another battle from a stale queue snapshot.
var claimTickets = goredis.NewScript(`
	for i, member in ipairs(ARGV) do
		if redis.call('HGET', KEYS[i + 1], 'member_json') ~= member then
			redis.call('ZREM', KEYS[1], member)
			return 0
		end
		if not redis.call('ZSCORE', KEYS[1], member) then return 0 end
	end
	redis.call('ZREM', KEYS[1], unpack(ARGV))
	return 1
`)

func (m *RedisQueueManager) claim(ctx context.Context, queue string, members []QueueMember) (bool, error) {
	keys := []string{queue}
	args := make([]interface{}, 0, len(members))
	for _, member := range members {
		keys = append(keys, m.UserTrackerKey(member.UserID))
		args = append(args, member.rawJSON)
	}
	claimed, err := claimTickets.Run(ctx, m.client, keys, args...).Int()
	return claimed == 1, err
}

var restoreTicket = goredis.NewScript(`
	if redis.call('HGET', KEYS[2], 'member_json') == ARGV[1] then
		return redis.call('ZADD', KEYS[1], ARGV[2], ARGV[1])
	end
	return 0
`)

func (m *RedisQueueManager) restore(ctx context.Context, queue string, member QueueMember) error {
	return restoreTicket.Run(ctx, m.client, []string{queue, m.UserTrackerKey(member.UserID)}, member.rawJSON, member.EnqueuedAt).Err()
}

var expireTicket = goredis.NewScript(`
	redis.call('ZREM', KEYS[1], ARGV[1])
	if redis.call('HGET', KEYS[2], 'member_json') == ARGV[1] then redis.call('DEL', KEYS[2]) end
	return 1
`)

func (m *RedisQueueManager) RemoveExpiredMember(ctx context.Context, queue string, member QueueMember) error {
	return expireTicket.Run(ctx, m.client, []string{queue, m.UserTrackerKey(member.UserID)}, member.rawJSON).Err()
}

func resultKey(userID uuid.UUID) string {
	return "matchmaking:result:" + userID.String()
}

func writeMatch(ctx context.Context, pipe goredis.Pipeliner, userID, battleID, opponentID uuid.UUID) {
	key := resultKey(userID)
	pipe.HSet(ctx, key, "battle_id", battleID.String(), "opponent_id", opponentID.String(), "matched_at", time.Now().Unix())
	pipe.Expire(ctx, key, time.Minute)
}

func (m *RedisQueueManager) publishMatch(ctx context.Context, battleID, p1, p2 uuid.UUID, members []QueueMember) error {
	_, err := m.client.TxPipelined(ctx, func(pipe goredis.Pipeliner) error {
		for _, member := range members {
			opponent := p2
			if member.UserID == p2 {
				opponent = p1
			}
			writeMatch(ctx, pipe, member.UserID, battleID, opponent)
			pipe.Del(ctx, m.UserTrackerKey(member.UserID))
		}
		return nil
	})
	return err
}

func (m *RedisQueueManager) SetMatchedBattle(ctx context.Context, userID, battleID, opponentID uuid.UUID) {
	_, _ = m.client.TxPipelined(ctx, func(pipe goredis.Pipeliner) error {
		writeMatch(ctx, pipe, userID, battleID, opponentID)
		return nil
	})
}

func (m *RedisQueueManager) CheckMatchedBattle(ctx context.Context, userID uuid.UUID) (*uuid.UUID, *uuid.UUID, error) {
	key := resultKey(userID)
	data, err := m.client.HGetAll(ctx, key).Result()
	if err != nil || len(data) == 0 {
		return nil, nil, err
	}

	bID, err := uuid.Parse(data["battle_id"])
	if err != nil {
		return nil, nil, nil
	}
	oppID, err := uuid.Parse(data["opponent_id"])
	if err != nil {
		return nil, nil, nil
	}

	return &bID, &oppID, nil
}

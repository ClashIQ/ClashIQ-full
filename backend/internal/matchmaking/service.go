package matchmaking

import (
	"context"
	"crypto/rand"
	"encoding/hex"
	"errors"
	"strings"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

var (
	ErrNoActiveExam          = errors.New("you must select an active exam before joining matchmaking")
	ErrExamMismatchChallenge = errors.New("both players must be preparing for the same examination to duel")
	ErrChallengeNotFound     = errors.New("challenge invite code not found or expired")
)

type Service interface {
	JoinQueue(ctx context.Context, userID uuid.UUID, req JoinQueueRequest) (*QueueTicketResponse, error)
	CancelQueue(ctx context.Context, userID uuid.UUID) error
	GetQueueStatus(ctx context.Context, userID uuid.UUID) (*QueueStatusResponse, error)
	CreateChallenge(ctx context.Context, userID uuid.UUID, req CreateChallengeRequest) (*CreateChallengeResponse, error)
	JoinChallenge(ctx context.Context, userID uuid.UUID, req JoinChallengeRequest) (*uuid.UUID, error)
	GetChallenge(ctx context.Context, challengeID uuid.UUID) (*ChallengeResponse, error)
	GetChallengeByCode(ctx context.Context, code string) (*ChallengeResponse, error)
	EnsureBotUser(ctx context.Context) error
}

type matchmakingService struct {
	db          *pgxpool.Pool
	queueMgr    *RedisQueueManager
	matcher     *MatcherEngine
	createMatch MatchCreatorFunc
}

func NewService(db *pgxpool.Pool, queueMgr *RedisQueueManager, matcher *MatcherEngine, createMatch MatchCreatorFunc) Service {
	return &matchmakingService{
		db:          db,
		queueMgr:    queueMgr,
		matcher:     matcher,
		createMatch: createMatch,
	}
}

func (s *matchmakingService) JoinQueue(ctx context.Context, userID uuid.UUID, req JoinQueueRequest) (*QueueTicketResponse, error) {
	if req.GameMode == "" {
		req.GameMode = "QUICK_DUEL"
	}

	// 1. Authoritative check: Fetch user's active exam and their rating for that exam from PostgreSQL
	query := `
		SELECT u.active_exam_id, COALESCE(ur.rating, 1200), u.preferred_language
		FROM users u
		LEFT JOIN user_ratings ur ON ur.user_id = u.id AND ur.exam_id = u.active_exam_id
		WHERE u.id = $1
	`
	var (
		activeExamID *uuid.UUID
		rating       int
		lang         string
	)
	err := s.db.QueryRow(ctx, query, userID).Scan(&activeExamID, &rating, &lang)
	if err != nil || activeExamID == nil {
		return nil, ErrNoActiveExam
	}

	// 2. Enqueue in Redis
	err = s.queueMgr.Enqueue(ctx, *activeExamID, userID, req.GameMode, lang, rating)
	if err != nil {
		return nil, err
	}

	// 3. Register queue key with matcher engine
	queueKey := s.queueMgr.BuildQueueKey(*activeExamID, req.GameMode, lang)
	s.matcher.RegisterQueue(queueKey)

	ticketID := "ticket-" + uuid.New().String()[:8]

	return &QueueTicketResponse{
		TicketID:             ticketID,
		ExamID:               *activeExamID,
		GameMode:             req.GameMode,
		CurrentRating:        rating,
		Status:               "QUEUED",
		EnqueuedAt:           time.Now(),
		EstimatedWaitSeconds: 4,
	}, nil
}

func (s *matchmakingService) CancelQueue(ctx context.Context, userID uuid.UUID) error {
	return s.queueMgr.Dequeue(ctx, userID)
}

func (s *matchmakingService) GetQueueStatus(ctx context.Context, userID uuid.UUID) (*QueueStatusResponse, error) {
	// Check if already matched
	battleID, oppID, err := s.queueMgr.CheckMatchedBattle(ctx, userID)
	if err == nil && battleID != nil {
		oppName := "Opponent"
		oppRating := 1200
		if oppID != nil {
			_ = s.db.QueryRow(ctx, "SELECT name FROM users WHERE id = $1", *oppID).Scan(&oppName)
			_ = s.db.QueryRow(ctx, "SELECT rating FROM user_ratings WHERE user_id = $1 ORDER BY updated_at DESC LIMIT 1", *oppID).Scan(&oppRating)
			if oppRating == 0 {
				oppRating = 1200
			}
		}
		return &QueueStatusResponse{
			Status:         "MATCHED",
			BattleID:       battleID,
			OpponentID:     oppID,
			OpponentName:   oppName,
			OpponentRating: oppRating,
		}, nil
	}

	// Check if queued
	trackerKey := s.queueMgr.UserTrackerKey(userID)
	exists, err := s.queueMgr.client.Exists(ctx, trackerKey).Result()
	if err == nil && exists > 0 {
		return &QueueStatusResponse{
			Status: "QUEUED",
		}, nil
	}

	return &QueueStatusResponse{
		Status: "NOT_QUEUED",
	}, nil
}

func (s *matchmakingService) CreateChallenge(ctx context.Context, userID uuid.UUID, req CreateChallengeRequest) (*CreateChallengeResponse, error) {
	if req.GameMode == "" {
		req.GameMode = "QUICK_DUEL"
	}

	// Get user's active exam
	var activeExamID *uuid.UUID
	err := s.db.QueryRow(ctx, "SELECT active_exam_id FROM users WHERE id = $1", userID).Scan(&activeExamID)
	if err != nil || activeExamID == nil {
		return nil, ErrNoActiveExam
	}

	// Generate 6-char unique invite code (e.g., "7A2F9B")
	codeBytes := make([]byte, 3)
	_, _ = rand.Read(codeBytes)
	inviteCode := strings.ToUpper(hex.EncodeToString(codeBytes))

	expiresAt := time.Now().Add(15 * time.Minute)

	var challengeID uuid.UUID
	insertQuery := `
		INSERT INTO friend_challenges (challenger_id, exam_id, game_mode, invite_code, status, expires_at)
		VALUES ($1, $2, $3, $4, 'PENDING', $5)
		RETURNING id
	`
	err = s.db.QueryRow(ctx, insertQuery, userID, *activeExamID, req.GameMode, inviteCode, expiresAt).Scan(&challengeID)
	if err != nil {
		return nil, err
	}

	return &CreateChallengeResponse{
		ChallengeID: challengeID.String(),
		InviteCode:  inviteCode,
		ExamID:      *activeExamID,
		GameMode:    req.GameMode,
		ExpiresAt:   expiresAt,
	}, nil
}

func (s *matchmakingService) JoinChallenge(ctx context.Context, userID uuid.UUID, req JoinChallengeRequest) (*uuid.UUID, error) {
	code := strings.TrimSpace(strings.ToUpper(req.InviteCode))

	tx, err := s.db.Begin(ctx)
	if err != nil {
		return nil, err
	}
	defer tx.Rollback(ctx)

	// 1. Fetch challenge
	query := `
		SELECT id, challenger_id, exam_id, game_mode, status, expires_at
		FROM friend_challenges
		WHERE invite_code = $1 AND status = 'PENDING'
		FOR UPDATE
	`
	var (
		challengeID  uuid.UUID
		challengerID uuid.UUID
		examID       uuid.UUID
		mode         string
		status       string
		expiresAt    time.Time
	)
	err = tx.QueryRow(ctx, query, code).Scan(&challengeID, &challengerID, &examID, &mode, &status, &expiresAt)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return nil, ErrChallengeNotFound
		}
		return nil, err
	}

	if time.Now().After(expiresAt) {
		_, _ = tx.Exec(ctx, "UPDATE friend_challenges SET status = 'EXPIRED' WHERE id = $1", challengeID)
		_ = tx.Commit(ctx)
		return nil, ErrChallengeNotFound
	}

	// 2. Validate current user has matching active exam
	var userActiveExam *uuid.UUID
	err = tx.QueryRow(ctx, "SELECT active_exam_id FROM users WHERE id = $1", userID).Scan(&userActiveExam)
	if err != nil || userActiveExam == nil || *userActiveExam != examID {
		return nil, ErrExamMismatchChallenge
	}

	// 3. Spawn direct battle bypassing matchmaking queue!
	battleID, err := s.createMatch(ctx, examID, mode, challengerID, userID)
	if err != nil {
		return nil, err
	}

	// 4. Update challenge status to ACCEPTED
	updateChallenge := `
		UPDATE friend_challenges
		SET status = 'ACCEPTED', challenged_id = $1, battle_id = $2
		WHERE id = $3
	`
	_, err = tx.Exec(ctx, updateChallenge, userID, battleID, challengeID)
	if err != nil {
		return nil, err
	}

	if err := tx.Commit(ctx); err != nil {
		return nil, err
	}

	// Set matched status in Redis for both players
	s.queueMgr.SetMatchedBattle(ctx, challengerID, *battleID, userID)
	s.queueMgr.SetMatchedBattle(ctx, userID, *battleID, challengerID)

	return battleID, nil
}

func (s *matchmakingService) GetChallenge(ctx context.Context, challengeID uuid.UUID) (*ChallengeResponse, error) {
	query := `
		SELECT id, challenger_id, challenged_id, exam_id, game_mode, invite_code, status, battle_id, expires_at, created_at
		FROM friend_challenges
		WHERE id = $1
	`
	var res ChallengeResponse
	err := s.db.QueryRow(ctx, query, challengeID).Scan(
		&res.ID,
		&res.ChallengerID,
		&res.ChallengedID,
		&res.ExamID,
		&res.GameMode,
		&res.InviteCode,
		&res.Status,
		&res.BattleID,
		&res.ExpiresAt,
		&res.CreatedAt,
	)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return nil, ErrChallengeNotFound
		}
		return nil, err
	}

	if res.Status == "PENDING" && time.Now().After(res.ExpiresAt) {
		res.Status = "EXPIRED"
		_, _ = s.db.Exec(ctx, "UPDATE friend_challenges SET status = 'EXPIRED' WHERE id = $1", challengeID)
	}

	return &res, nil
}

func (s *matchmakingService) GetChallengeByCode(ctx context.Context, code string) (*ChallengeResponse, error) {
	query := `
		SELECT id, challenger_id, challenged_id, exam_id, game_mode, invite_code, status, battle_id, expires_at, created_at
		FROM friend_challenges
		WHERE invite_code = $1
	`
	var res ChallengeResponse
	err := s.db.QueryRow(ctx, query, strings.ToUpper(strings.TrimSpace(code))).Scan(
		&res.ID,
		&res.ChallengerID,
		&res.ChallengedID,
		&res.ExamID,
		&res.GameMode,
		&res.InviteCode,
		&res.Status,
		&res.BattleID,
		&res.ExpiresAt,
		&res.CreatedAt,
	)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return nil, ErrChallengeNotFound
		}
		return nil, err
	}

	if res.Status == "PENDING" && time.Now().After(res.ExpiresAt) {
		res.Status = "EXPIRED"
		_, _ = s.db.Exec(ctx, "UPDATE friend_challenges SET status = 'EXPIRED' WHERE id = $1", res.ID)
	}

	return &res, nil
}

// EnsureBotUser upserts the bot dummy user into the database so bot matches work.
func (s *matchmakingService) EnsureBotUser(ctx context.Context) error {
	botID := BotUserID
	query := `
		INSERT INTO users (id, name, email, password_hash, role, preferred_language, is_active, is_email_verified)
		VALUES ($1, 'ClashIQ Bot', 'bot@clashiq.internal', '$2a$10$placeholder', 'bot', 'en', true, true)
		ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name
	`
	_, err := s.db.Exec(ctx, query, botID)
	return err
}


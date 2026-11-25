package battle

import (
	"context"
	"errors"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

var (
	ErrBattleNotFound = errors.New("battle record not found")
)

type Repository interface {
	CreateBattleRecord(ctx context.Context, examID uuid.UUID, mode string, p1, p2 uuid.UUID, questionIDs []uuid.UUID, rematchBot *BotOpponent) (*BattleDetailsRecord, error)
	GetBattleDetails(ctx context.Context, battleID uuid.UUID) (*BattleDetailsRecord, error)
	RecordAnswer(ctx context.Context, battleID, questionID, userID uuid.UUID, optID *uuid.UUID, val *string, isCorrect bool, responseTimeMS int, score, bonus float64) error
	FinalizeBattle(ctx context.Context, battleID uuid.UUID, winnerID *uuid.UUID, p1Score, p2Score float64) (*BattleRatings, error)
	GetBattleHistory(ctx context.Context, userID uuid.UUID, limit, offset int) ([]BattleHistoryItem, error)
}

type BattleDetailsRecord struct {
	ID          uuid.UUID
	ExamID      uuid.UUID
	ExamName    string
	GameMode    string
	Status      string
	PlayerOneID uuid.UUID
	PlayerTwoID uuid.UUID
	WinnerID    *uuid.UUID
	P1Score     float64
	P2Score     float64
	CreatedAt   time.Time
	Config      BattleConfig `json:"-"`
}

type pgRepository struct {
	db *pgxpool.Pool
}

func NewRepository(db *pgxpool.Pool) Repository {
	return &pgRepository{db: db}
}

func (r *pgRepository) CreateBattleRecord(ctx context.Context, examID uuid.UUID, mode string, p1, p2 uuid.UUID, questionIDs []uuid.UUID, rematchBot *BotOpponent) (*BattleDetailsRecord, error) {
	tx, err := r.db.Begin(ctx)
	if err != nil {
		return nil, err
	}
	defer tx.Rollback(ctx)

	var record BattleDetailsRecord
	cfg := &record.Config
	err = tx.QueryRow(ctx, `
		SELECT COALESCE((SELECT rating FROM user_ratings WHERE user_id = $1 AND exam_id = $3), 1200),
		       COALESCE((SELECT rating FROM user_ratings WHERE user_id = $2 AND exam_id = $3), 1200)
	`, p1, p2, examID).Scan(&cfg.P1Rating, &cfg.P2Rating)
	if err != nil {
		return nil, err
	}
	if p1 == BotUserID || p2 == BotUserID {
		humanRating, botRating := cfg.P1Rating, &cfg.P2Rating
		if p1 == BotUserID {
			humanRating, botRating = cfg.P2Rating, &cfg.P1Rating
		}
		cfg.Bot = rematchBot
		if cfg.Bot == nil {
			cfg.Bot = newBotOpponent(humanRating)
		}
		*botRating = cfg.Bot.Rating
	}
	insertBattle := `
		INSERT INTO battles (exam_id, game_mode, status, player_one_id, player_two_id, config)
		VALUES ($1, $2, 'MATCHED', $3, $4, $5)
		RETURNING id
	`
	err = tx.QueryRow(ctx, insertBattle, examID, mode, p1, p2, cfg).Scan(&record.ID)
	if err != nil {
		return nil, err
	}

	insertBQ := `
		INSERT INTO battle_questions (battle_id, question_id, sequence_number, duration_seconds, marks)
		VALUES ($1, $2, $3, 30, 4.00)
	`
	for seq, qID := range questionIDs {
		_, err = tx.Exec(ctx, insertBQ, record.ID, qID, seq+1)
		if err != nil {
			return nil, err
		}
	}

	if err := tx.Commit(ctx); err != nil {
		return nil, err
	}

	return &record, nil
}

func (r *pgRepository) GetBattleDetails(ctx context.Context, battleID uuid.UUID) (*BattleDetailsRecord, error) {
	query := `
		SELECT b.id, b.exam_id, e.name, b.game_mode, b.status, b.player_one_id, b.player_two_id,
		       b.winner_id, COALESCE(b.player_one_score, 0), COALESCE(b.player_two_score, 0), b.created_at, b.config
		FROM battles b
		INNER JOIN exams e ON e.id = b.exam_id
		WHERE b.id = $1
	`
	var res BattleDetailsRecord
	err := r.db.QueryRow(ctx, query, battleID).Scan(
		&res.ID, &res.ExamID, &res.ExamName, &res.GameMode, &res.Status,
		&res.PlayerOneID, &res.PlayerTwoID, &res.WinnerID, &res.P1Score, &res.P2Score, &res.CreatedAt, &res.Config,
	)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return nil, ErrBattleNotFound
		}
		return nil, err
	}
	return &res, nil
}

func (r *pgRepository) RecordAnswer(ctx context.Context, battleID, questionID, userID uuid.UUID, optID *uuid.UUID, val *string, isCorrect bool, responseTimeMS int, score, bonus float64) error {
	query := `
		INSERT INTO battle_answers (battle_id, question_id, user_id, selected_option_id, selected_value, is_correct, response_time_ms, score, bonus_score)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
		ON CONFLICT (battle_id, question_id, user_id) DO NOTHING
	`
	_, err := r.db.Exec(ctx, query, battleID, questionID, userID, optID, val, isCorrect, responseTimeMS, score, bonus)
	return err
}

func (r *pgRepository) FinalizeBattle(ctx context.Context, battleID uuid.UUID, winnerID *uuid.UUID, p1Score, p2Score float64) (*BattleRatings, error) {
	tx, err := r.db.Begin(ctx)
	if err != nil {
		return nil, err
	}
	defer tx.Rollback(ctx)

	var p1, p2, examID uuid.UUID
	var status string
	var cfg BattleConfig
	err = tx.QueryRow(ctx, `
		SELECT player_one_id, player_two_id, exam_id, status, config
		FROM battles WHERE id = $1 FOR UPDATE
	`, battleID).Scan(&p1, &p2, &examID, &status, &cfg)
	if err != nil {
		return nil, err
	}
	if status == "COMPLETED" {
		if cfg.Ratings != nil {
			return cfg.Ratings, nil
		}
		return nil, ErrBattleComplete
	}

	// Create missing exam ratings and lock both players in a consistent order.
	// Other battles for the same player then start from their last committed rating.
	rows, err := tx.Query(ctx, `
		INSERT INTO user_ratings (user_id, exam_id)
		SELECT id, $3 FROM (VALUES ($1::uuid), ($2::uuid)) AS players(id)
		WHERE id <> $4 ORDER BY id
		ON CONFLICT (user_id, exam_id) DO UPDATE SET rating = user_ratings.rating
		RETURNING user_id, rating
	`, p1, p2, examID, BotUserID)
	if err != nil {
		return nil, err
	}
	var id uuid.UUID
	var rating int
	r1, r2 := cfg.P1Rating, cfg.P2Rating
	// Older records predate the per-battle opponent snapshot.
	if p1 == BotUserID && r1 == 0 {
		r1 = 1200
	}
	if p2 == BotUserID && r2 == 0 {
		r2 = 1200
	}
	_, err = pgx.ForEachRow(rows, []any{&id, &rating}, func() error {
		if id == p1 {
			r1 = rating
		} else {
			r2 = rating
		}
		return nil
	})
	if err != nil {
		return nil, err
	}

	outcome := 0.5
	if winnerID != nil {
		outcome = 0
		if *winnerID == p1 {
			outcome = 1
		}
	}
	result := CalculateEloRatings(r1, r2, outcome, p1 == BotUserID || p2 == BotUserID)
	for _, player := range []uuid.UUID{p1, p2} {
		if player == BotUserID {
			// The same simulated profile can be used for a rematch.
			if player == p1 {
				result.P1NewRating, result.P1RatingChange = r1, 0
			} else {
				result.P2NewRating, result.P2RatingChange = r2, 0
			}
			continue
		}
		newRating := result.P1NewRating
		if player == p2 {
			newRating = result.P2NewRating
		}
		win := winnerID != nil && *winnerID == player
		_, err = tx.Exec(ctx, `
			UPDATE user_ratings
			SET rating = $3, total_battles = total_battles + 1,
			    wins = wins + $4::boolean::int, draws = draws + $5::boolean::int,
			    losses = losses + (NOT $4 AND NOT $5)::int,
			    win_streak = CASE WHEN $4 THEN win_streak + 1 ELSE 0 END,
			    best_win_streak = CASE WHEN $4 THEN GREATEST(best_win_streak, win_streak + 1) ELSE best_win_streak END
			WHERE user_id = $1 AND exam_id = $2
		`, player, examID, newRating, win, winnerID == nil)
		if err != nil {
			return nil, err
		}
		_, err = tx.Exec(ctx, `
			INSERT INTO user_xp (user_id, total_xp, current_level)
			VALUES ($1, $2, 1 + $2::bigint / 500)
			ON CONFLICT (user_id) DO UPDATE
			SET total_xp = user_xp.total_xp + EXCLUDED.total_xp,
			    current_level = 1 + (user_xp.total_xp + EXCLUDED.total_xp) / 500,
			    updated_at = now()
		`, player, battleXP(winnerID, player))
		if err != nil {
			return nil, err
		}
	}

	_, err = tx.Exec(ctx, `
		UPDATE battles
		SET status = 'COMPLETED', winner_id = $2, player_one_score = $3, player_two_score = $4,
		    completed_at = now(), config = jsonb_set(config, '{ratings}', $5::jsonb)
		WHERE id = $1
	`, battleID, winnerID, p1Score, p2Score, result)
	if err != nil {
		return nil, err
	}
	if err = tx.Commit(ctx); err != nil {
		return nil, err
	}
	return &result, nil
}

func (r *pgRepository) GetBattleHistory(ctx context.Context, userID uuid.UUID, limit, offset int) ([]BattleHistoryItem, error) {
	if limit <= 0 {
		limit = 20
	}

	query := `
		SELECT 
			b.id, e.name, b.game_mode,
			COALESCE(b.config #>> '{bot,name}', opponent.name), opponent.avatar_url,
			COALESCE((b.config ->> CASE WHEN b.player_one_id = $1 THEN 'p2_rating' ELSE 'p1_rating' END)::int, 1200),
			CASE WHEN b.player_one_id = $1 THEN COALESCE(b.player_one_score, 0) ELSE COALESCE(b.player_two_score, 0) END,
			CASE WHEN b.player_one_id = $1 THEN COALESCE(b.player_two_score, 0) ELSE COALESCE(b.player_one_score, 0) END,
			CASE 
				WHEN b.winner_id = $1 THEN 'WIN'
				WHEN b.winner_id IS NULL THEN 'DRAW'
				ELSE 'LOSS'
			END,
			COALESCE((b.config -> 'ratings' ->> CASE WHEN b.player_one_id = $1 THEN 'p1_rating_change' ELSE 'p2_rating_change' END)::int, 0),
			b.created_at
		FROM battles b
		INNER JOIN exams e ON e.id = b.exam_id
		JOIN users opponent ON opponent.id = CASE WHEN b.player_one_id = $1 THEN b.player_two_id ELSE b.player_one_id END
		WHERE (b.player_one_id = $1 OR b.player_two_id = $1)
		  AND b.status = 'COMPLETED'
		ORDER BY b.created_at DESC
		LIMIT $2 OFFSET $3
	`
	rows, err := r.db.Query(ctx, query, userID, limit, offset)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var history []BattleHistoryItem
	for rows.Next() {
		var item BattleHistoryItem
		if err := rows.Scan(
			&item.ID, &item.ExamName, &item.GameMode, &item.OpponentName, &item.OpponentAva, &item.OpponentRating,
			&item.YourScore, &item.TheirScore, &item.Result, &item.RatingChange, &item.CreatedAt,
		); err != nil {
			return nil, err
		}
		history = append(history, item)
	}

	return history, rows.Err()
}

package practice

import (
	"context"
	"errors"
	"time"

	"github.com/examarena/backend/internal/question"
	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

var (
	ErrSessionNotFound = errors.New("practice session not found")
	ErrSessionFinished = errors.New("practice session already finished")
)

type Repository interface {
	GetStreak(ctx context.Context, userID uuid.UUID) (*StreakResponse, error)
	CreateSession(ctx context.Context, userID, examID uuid.UUID, subjectID, topicID *uuid.UUID, count int) (*PracticeSessionDTO, []uuid.UUID, error)
	GetSession(ctx context.Context, sessionID uuid.UUID) (*PracticeSessionDTO, error)
	RecordAnswer(ctx context.Context, sessionID, questionID uuid.UUID, optID *uuid.UUID, val *string, isCorrect bool, responseTimeMS int) error
	CompleteSession(ctx context.Context, sessionID, userID uuid.UUID) (*PracticeSummaryResponse, error)
	VerifyAnswer(ctx context.Context, questionID uuid.UUID, selectedOptID *uuid.UUID) (bool, uuid.UUID, string, error)
}

type pgRepository struct {
	db           *pgxpool.Pool
	questionRepo question.Repository
}

func NewRepository(db *pgxpool.Pool, questionRepo question.Repository) Repository {
	return &pgRepository{db: db, questionRepo: questionRepo}
}

func (r *pgRepository) CreateSession(ctx context.Context, userID, examID uuid.UUID, subjectID, topicID *uuid.UUID, count int) (*PracticeSessionDTO, []uuid.UUID, error) {
	if count <= 0 || count > 50 {
		count = 10
	}

	tx, err := r.db.Begin(ctx)
	if err != nil {
		return nil, nil, err
	}
	defer tx.Rollback(ctx)

	// 1. Insert session
	var sessionID uuid.UUID
	insertSession := `
		INSERT INTO practice_sessions (user_id, exam_id, subject_id, topic_id, total_questions, correct_answers)
		VALUES ($1, $2, $3, $4, $5, 0)
		RETURNING id
	`
	err = tx.QueryRow(ctx, insertSession, userID, examID, subjectID, topicID, count).Scan(&sessionID)
	if err != nil {
		return nil, nil, err
	}

	// 2. Select questions matching exam and optional topic
	selectQuestions := `
		SELECT q.id
		FROM questions q
		INNER JOIN exam_questions eq ON eq.question_id = q.id
		
		WHERE eq.exam_id = $1
		  AND q.status = 'PUBLISHED'
		  AND (($2::uuid IS NULL AND $4::uuid IS NULL) OR EXISTS (
 SELECT 1 FROM question_topics qt JOIN topics t ON t.id=qt.topic_id
 WHERE qt.question_id=q.id AND ($2::uuid IS NULL OR t.id=$2)
 AND ($4::uuid IS NULL OR t.subject_id=$4)))
		ORDER BY RANDOM()
		LIMIT $3
	`
	rows, err := tx.Query(ctx, selectQuestions, examID, topicID, count, subjectID)
	if err != nil {
		return nil, nil, err
	}
	defer rows.Close()

	var questionIDs []uuid.UUID
	for rows.Next() {
		var qid uuid.UUID
		if err := rows.Scan(&qid); err != nil {
			return nil, nil, err
		}
		questionIDs = append(questionIDs, qid)
	}

	if err := rows.Err(); err != nil {
		return nil, nil, err
	}
	if len(questionIDs) == 0 {
		return nil, nil, ErrNoQuestionsAvailable
	}
	if len(questionIDs) != count {
		if _, err := tx.Exec(ctx, "UPDATE practice_sessions SET total_questions = $2 WHERE id = $1", sessionID, len(questionIDs)); err != nil {
			return nil, nil, err
		}
	}

	if err := tx.Commit(ctx); err != nil {
		return nil, nil, err
	}

	return &PracticeSessionDTO{
		ID:             sessionID,
		ExamID:         examID,
		TotalQuestions: len(questionIDs),
		CorrectAnswers: 0,
		StartedAt:      time.Now(),
	}, questionIDs, nil
}

func (r *pgRepository) GetSession(ctx context.Context, sessionID uuid.UUID) (*PracticeSessionDTO, error) {
	query := `
		SELECT id, exam_id, total_questions, correct_answers, started_at
		FROM practice_sessions
		WHERE id = $1
	`
	var s PracticeSessionDTO
	err := r.db.QueryRow(ctx, query, sessionID).Scan(
		&s.ID, &s.ExamID, &s.TotalQuestions, &s.CorrectAnswers, &s.StartedAt,
	)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return nil, ErrSessionNotFound
		}
		return nil, err
	}
	return &s, nil
}

func (r *pgRepository) VerifyAnswer(ctx context.Context, questionID uuid.UUID, selectedOptID *uuid.UUID) (bool, uuid.UUID, string, error) {
	// Find correct option and explanation
	query := `
		SELECT qo.id, q.explanation
		FROM question_options qo
		INNER JOIN questions q ON q.id = qo.question_id
		WHERE q.id = $1 AND qo.is_correct = TRUE
		LIMIT 1
	`
	var (
		correctOptID uuid.UUID
		explanation  *string
	)
	err := r.db.QueryRow(ctx, query, questionID).Scan(&correctOptID, &explanation)
	if err != nil {
		return false, uuid.Nil, "", err
	}

	explStr := ""
	if explanation != nil {
		explStr = *explanation
	}

	isCorrect := selectedOptID != nil && *selectedOptID == correctOptID
	return isCorrect, correctOptID, explStr, nil
}

func (r *pgRepository) RecordAnswer(ctx context.Context, sessionID, questionID uuid.UUID, optID *uuid.UUID, val *string, isCorrect bool, responseTimeMS int) error {
	tx, err := r.db.Begin(ctx)
	if err != nil {
		return err
	}
	defer tx.Rollback(ctx)

	insertAns := `
		INSERT INTO practice_answers (session_id, question_id, selected_option_id, selected_value, is_correct, response_time_ms)
		VALUES ($1, $2, $3, $4, $5, $6)
	`
	_, err = tx.Exec(ctx, insertAns, sessionID, questionID, optID, val, isCorrect, responseTimeMS)
	if err != nil {
		return err
	}

	if isCorrect {
		_, err = tx.Exec(ctx, "UPDATE practice_sessions SET correct_answers = correct_answers + 1 WHERE id = $1", sessionID)
		if err != nil {
			return err
		}
	}

	return tx.Commit(ctx)
}

func (r *pgRepository) CompleteSession(ctx context.Context, sessionID, userID uuid.UUID) (*PracticeSummaryResponse, error) {
	tx, err := r.db.Begin(ctx)
	if err != nil {
		return nil, err
	}
	defer tx.Rollback(ctx)

	query := `
		UPDATE practice_sessions
		SET completed_at = now()
		WHERE id = $1 AND user_id = $2 AND completed_at IS NULL
		RETURNING total_questions, correct_answers, completed_at
	`
	var (
		total       int
		correct     int
		completedAt time.Time
	)
	err = tx.QueryRow(ctx, query, sessionID, userID).Scan(&total, &correct, &completedAt)
	firstCompletion := err == nil
	if errors.Is(err, pgx.ErrNoRows) {
		err = tx.QueryRow(ctx, "SELECT total_questions, correct_answers, completed_at FROM practice_sessions WHERE id=$1 AND user_id=$2", sessionID, userID).Scan(&total, &correct, &completedAt)
	}
	if err != nil {
		return nil, err
	}

	accuracy := 0.0
	if total > 0 {
		accuracy = (float64(correct) / float64(total)) * 100.0
	}

	// Calculate XP earned: 10 XP per correct practice answer
	xpEarned := correct * 10
	if xpEarned > 0 && firstCompletion {
		// Log XP transaction
		xpTxQuery := `
			INSERT INTO xp_transactions (user_id, amount, source, reference_id)
			VALUES ($1, $2, 'PRACTICE', $3)
		`
		_, _ = tx.Exec(ctx, xpTxQuery, userID, xpEarned, sessionID)

		// Update user_xp table
		updateXPQuery := `
			UPDATE user_xp
			SET total_xp = total_xp + $2,
			    current_level = 1 + CAST((total_xp + $2) / 500 AS INTEGER),
			    updated_at = now()
			WHERE user_id = $1
		`
		_, _ = tx.Exec(ctx, updateXPQuery, userID, xpEarned)
	}

	if err := tx.Commit(ctx); err != nil {
		return nil, err
	}

	return &PracticeSummaryResponse{
		SessionID:       sessionID,
		TotalQuestions:  total,
		CorrectAnswers:  correct,
		AccuracyPercent: accuracy,
		XPEarned:        xpEarned,
		CompletedAt:     completedAt,
	}, nil
}

func (r *pgRepository) GetStreak(ctx context.Context, userID uuid.UUID) (*StreakResponse, error) {
	const query = `
		WITH calendar AS (SELECT (now() AT TIME ZONE 'Asia/Kolkata')::date AS today),
		activity AS (
			SELECT p.id, p.completed_at, (p.completed_at AT TIME ZONE 'Asia/Kolkata')::date AS day
			FROM practice_sessions p
			WHERE p.user_id = $1 AND p.completed_at IS NOT NULL AND p.total_questions > 0
			  AND (SELECT count(DISTINCT a.question_id) FROM practice_answers a WHERE a.session_id = p.id) >= p.total_questions
			UNION ALL
			SELECT b.id, b.completed_at, (b.completed_at AT TIME ZONE 'Asia/Kolkata')::date
			FROM battles b
			WHERE (b.player_one_id = $1 OR b.player_two_id = $1)
			  AND b.player_two_id IS NOT NULL AND b.status = 'COMPLETED' AND b.completed_at IS NOT NULL
			  AND EXISTS (
				SELECT 1 FROM battle_answers a WHERE a.battle_id = b.id AND a.user_id = $1
				  AND (a.selected_option_id IS NOT NULL OR a.selected_value IS NOT NULL)
			  )
		),
		days AS (SELECT DISTINCT day FROM activity, calendar WHERE day <= today),
		ranked AS (SELECT day, row_number() OVER (ORDER BY day DESC)::int AS position FROM days)
		SELECT to_char(today, 'YYYY-MM-DD'),
			(SELECT count(*) FROM ranked WHERE day = (SELECT max(day) FROM days) - (position - 1) AND (SELECT max(day) FROM days) >= today - 1),
			ARRAY(SELECT to_char(day, 'YYYY-MM-DD') FROM days WHERE day >= today - 6 ORDER BY day),
			COALESCE((SELECT id::text FROM activity WHERE day = today ORDER BY completed_at, id LIMIT 1), '')
		FROM calendar
	`
	var streak StreakResponse
	err := r.db.QueryRow(ctx, query, userID).Scan(&streak.Today, &streak.Count, &streak.Days, &streak.FirstActivityID)
	return &streak, err
}

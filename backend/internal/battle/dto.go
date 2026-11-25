package battle

import (
	"time"

	"github.com/google/uuid"
)

type BattleQuestionDTO struct {
	ID              uuid.UUID `json:"id"`
	QuestionText    string    `json:"question_text"`
	QuestionType    string    `json:"question_type"`
	SequenceNumber  int       `json:"sequence_number"`
	DurationSeconds int       `json:"duration_seconds"`
	Marks           float64   `json:"marks"`
	Options         []Option  `json:"options"`
	Deadline        time.Time `json:"deadline"`
	DeadlineEpochMS int64     `json:"serverDeadlineEpochMs"`
}

// PlayerBattleState is the public round plus this participant's accepted choice.
type PlayerBattleState struct {
	Question         *BattleQuestionDTO      `json:"question,omitempty"`
	SelectedOptionID *uuid.UUID              `json:"selected_option_id,omitempty"`
	OpponentAnswered bool                    `json:"opponent_answered"`
	Result           *QuestionResultPayload  `json:"result,omitempty"`
	Completed        *BattleCompletedPayload `json:"completed,omitempty"`
}

type Option struct {
	ID          uuid.UUID `json:"id"`
	OptionLabel string    `json:"option_label"`
	OptionText  string    `json:"option_text"`
}

type AnswerSubmission struct {
	QuestionID       uuid.UUID  `json:"question_id"`
	SelectedOptionID *uuid.UUID `json:"selected_option_id,omitempty"`
	SelectedValue    *string    `json:"selected_value,omitempty"`
	ClientTimestamp  time.Time  `json:"client_timestamp"`
	ResponseTimeMS   int        `json:"response_time_ms,omitempty"`
}

type QuestionResultPayload struct {
	SequenceNumber  int       `json:"sequence_number"`
	QuestionID      uuid.UUID `json:"question_id"`
	CorrectOptionID uuid.UUID `json:"correct_option_id"`
	Explanation     string    `json:"explanation"`

	P1Result PlayerAnswerSummary `json:"p1_result"`
	P2Result PlayerAnswerSummary `json:"p2_result"`
}

type PlayerAnswerSummary struct {
	UserID         uuid.UUID  `json:"user_id"`
	SelectedOption *uuid.UUID `json:"selected_option,omitempty"`
	IsCorrect      bool       `json:"is_correct"`
	ResponseTimeMS int        `json:"response_time_ms"`
	ScoreAwarded   float64    `json:"score_awarded"`
	SpeedBonus     float64    `json:"speed_bonus"`
	TotalScore     float64    `json:"total_score"`
}

type BattleCompletedPayload struct {
	BattleRatings
	P1UserID       uuid.UUID  `json:"p1_user_id"`
	P2UserID       uuid.UUID  `json:"p2_user_id"`
	P1CorrectCount int        `json:"p1_correct_count"`
	P2CorrectCount int        `json:"p2_correct_count"`
	P1AvgSeconds   float64    `json:"p1_avg_seconds"`
	P2AvgSeconds   float64    `json:"p2_avg_seconds"`
	BattleID       uuid.UUID  `json:"battle_id"`
	WinnerID       *uuid.UUID `json:"winner_id"` // nil for DRAW
	IsDraw         bool       `json:"is_draw"`
	P1FinalScore   float64    `json:"p1_final_score"`
	P2FinalScore   float64    `json:"p2_final_score"`
	RewardsSaved   bool       `json:"rewards_saved"`
	P1XP           int        `json:"p1_xp_earned"`
	P2XP           int        `json:"p2_xp_earned"`
}

type BattleRatings struct {
	P1RatingChange int `json:"p1_rating_change"`
	P2RatingChange int `json:"p2_rating_change"`
	P1NewRating    int `json:"p1_new_rating"`
	P2NewRating    int `json:"p2_new_rating"`
}

type BattleHistoryItem struct {
	ID             uuid.UUID `json:"id"`
	ExamName       string    `json:"exam_name"`
	GameMode       string    `json:"game_mode"`
	OpponentName   string    `json:"opponent_name"`
	OpponentRating int       `json:"opponent_rating"`
	OpponentAva    *string   `json:"opponent_avatar"`
	YourScore      float64   `json:"your_score"`
	TheirScore     float64   `json:"their_score"`
	Result         string    `json:"result"` // WIN, LOSS, DRAW
	RatingChange   int       `json:"rating_change"`
	CreatedAt      time.Time `json:"created_at"`
}

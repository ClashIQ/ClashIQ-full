package battle

import (
	"context"
	"errors"
	"testing"
	"testing/synctest"
	"time"

	"github.com/examarena/backend/internal/question"
	"github.com/google/uuid"
)

type roundTestQuestions struct {
	question.Repository
	questions []question.QuestionDTO
}

func (r roundTestQuestions) GetRandomQuestionsForExam(context.Context, uuid.UUID, int, bool, ...uuid.UUID) ([]question.QuestionDTO, error) {
	return r.questions, nil
}

type roundTestRepo struct {
	Repository
	answers  int
	finishes int
}

func (r *roundTestRepo) CreateBattleRecord(context.Context, uuid.UUID, string, uuid.UUID, uuid.UUID, []uuid.UUID, *BotOpponent) (*BattleDetailsRecord, error) {
	return &BattleDetailsRecord{ID: uuid.New(), Config: BattleConfig{P1Rating: 1200, P2Rating: 1200}}, nil
}

func (r *roundTestRepo) RecordAnswer(context.Context, uuid.UUID, uuid.UUID, uuid.UUID, *uuid.UUID, *string, bool, int, float64, float64) error {
	r.answers++
	return nil
}

func (r *roundTestRepo) FinalizeBattle(context.Context, uuid.UUID, *uuid.UUID, float64, float64) (*BattleRatings, error) {
	r.finishes++
	return &BattleRatings{P1NewRating: 1208, P2NewRating: 1200}, nil
}

func TestBotDuelAdvancesAfterAnswersAndTimeout(t *testing.T) {
	synctest.Test(t, func(t *testing.T) {
		questions := make([]question.QuestionDTO, 5)
		for i := range questions {
			questions[i] = question.QuestionDTO{ID: uuid.New(), Options: []question.OptionDTO{
				{ID: uuid.New(), IsCorrect: true}, {ID: uuid.New()},
			}}
		}
		repo := &roundTestRepo{}
		engine := NewBattleEngine(repo, roundTestQuestions{questions: questions}, nil, func(uuid.UUID, string, interface{}) {})
		player := uuid.New()
		ctx := t.Context()
		id, err := engine.CreateBattleRoom(ctx, uuid.New(), "QUICK_DUEL", player, BotUserID)
		if err != nil {
			t.Fatal(err)
		}
		if err := engine.MarkPlayerReady(ctx, *id, player); err != nil {
			t.Fatal(err)
		}
		if _, err := engine.StateForPlayer(*id, uuid.New()); !errors.Is(err, ErrBattleNotFound) {
			t.Fatal("a non-participant could read the battle")
		}
		state := func() *PlayerBattleState {
			t.Helper()
			s, err := engine.StateForPlayer(*id, player)
			if err != nil {
				t.Fatal(err)
			}
			return s
		}
		for i, q := range questions {
			s := state()
			if s.Question == nil || s.Question.ID != q.ID || s.Question.SequenceNumber != i+1 || s.Result != nil || s.SelectedOptionID != nil {
				t.Fatalf("round %d did not open cleanly: %+v", i+1, s)
			}
			if i == 2 {
				// A missed submission still resolves on the authoritative deadline.
				time.Sleep(time.Until(s.Question.Deadline))
			} else {
				sub := AnswerSubmission{QuestionID: q.ID, SelectedOptionID: &q.Options[0].ID, ResponseTimeMS: 300}
				if err := engine.SubmitAnswer(ctx, *id, player, sub); err != nil {
					t.Fatal(err)
				}
				if err := engine.SubmitAnswer(ctx, *id, player, sub); !errors.Is(err, ErrNotYourTurn) {
					t.Fatalf("duplicate submission: %v", err)
				}
				if selected := state().SelectedOptionID; selected == nil || *selected != q.Options[0].ID {
					t.Fatal("resume lost the accepted answer")
				}
				// The bot answers in 2–6 seconds. Stop at its actual result.
				for range 61 {
					time.Sleep(100 * time.Millisecond)
					synctest.Wait()
					if state().Result != nil {
						break
					}
				}
			}
			synctest.Wait()
			result := state().Result
			if result == nil || result.QuestionID != q.ID || result.P2Result.SelectedOption == nil {
				t.Fatalf("round %d never settled with a bot answer", i+1)
			}
			// A late deadline must not grade the round or schedule advancement twice.
			engine.evaluateCurrentQuestion(ctx, *id, q.ID)
			time.Sleep(3 * time.Second)
			synctest.Wait()
			if err := engine.SubmitAnswer(ctx, *id, player, AnswerSubmission{QuestionID: q.ID}); !errors.Is(err, ErrRoundClosed) {
				t.Fatalf("late answer from the previous round: %v", err)
			}
		}
		s := state()
		if s.Completed == nil || !s.Completed.RewardsSaved || repo.answers != 10 || repo.finishes != 1 {
			t.Fatalf("expected five settled rounds and one recoverable result, got answers=%d finishes=%d result=%+v", repo.answers, repo.finishes, s.Completed)
		}
	})
}

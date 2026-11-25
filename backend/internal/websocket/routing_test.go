package websocket

import (
	"context"
	"encoding/json"
	"errors"
	"net/http"
	"net/http/httptest"
	"strings"
	"sync/atomic"
	"testing"
	"time"

	"github.com/alicebob/miniredis/v2"
	"github.com/examarena/backend/internal/battle"
	"github.com/examarena/backend/internal/question"
	"github.com/examarena/backend/pkg/jwt"
	"github.com/google/uuid"
	ws "github.com/gorilla/websocket"
	goredis "github.com/redis/go-redis/v9"
)

type routingQuestions struct {
	question.Repository
	questions []question.QuestionDTO
}

func (r routingQuestions) GetRandomQuestionsForExam(context.Context, uuid.UUID, int, bool, ...uuid.UUID) ([]question.QuestionDTO, error) {
	return r.questions, nil
}

type routingRepo struct {
	battle.Repository
	answers  atomic.Int32
	finishes atomic.Int32
}

func (r *routingRepo) CreateBattleRecord(context.Context, uuid.UUID, string, uuid.UUID, uuid.UUID, []uuid.UUID, *battle.BotOpponent) (*battle.BattleDetailsRecord, error) {
	return &battle.BattleDetailsRecord{ID: uuid.New(), Config: battle.BattleConfig{P1Rating: 1200, P2Rating: 1200}}, nil
}
func (r *routingRepo) RecordAnswer(context.Context, uuid.UUID, uuid.UUID, uuid.UUID, *uuid.UUID, *string, bool, int, float64, float64) error {
	r.answers.Add(1)
	return nil
}
func (r *routingRepo) FinalizeBattle(context.Context, uuid.UUID, *uuid.UUID, float64, float64) (*battle.BattleRatings, error) {
	r.finishes.Add(1)
	return &battle.BattleRatings{P1NewRating: 1208, P2NewRating: 1200, P1RatingChange: 8}, nil
}

type routingFrame struct {
	EventType string          `json:"event_type"`
	Payload   json.RawMessage `json:"payload"`
}

func TestBotDuelAcrossInstances(t *testing.T) {
	redisServer := miniredis.RunT(t)
	repo := &routingRepo{}
	questions := make([]question.QuestionDTO, 5)
	for i := range questions {
		questions[i] = question.QuestionDTO{ID: uuid.New(), Options: []question.OptionDTO{
			{ID: uuid.New(), IsCorrect: true}, {ID: uuid.New()},
		}}
	}
	manager := jwt.NewManager("routing-test-only-secret", "routing-test", time.Hour, time.Hour)
	player := uuid.New()
	token, _, err := manager.GenerateAccessToken(player, "routing@example.test")
	if err != nil {
		t.Fatal(err)
	}

	startInstance := func() (*battle.BattleEngine, *httptest.Server) {
		t.Helper()
		redisClient := goredis.NewClient(&goredis.Options{Addr: redisServer.Addr()})
		t.Cleanup(func() { _ = redisClient.Close() })
		hub := NewHub(redisClient)
		engine := battle.NewBattleEngine(repo, routingQuestions{questions: questions}, redisClient, hub.BroadcastToBattle)
		handler := NewHandler(hub, manager, engine)
		ctx, cancel := context.WithCancel(context.Background())
		t.Cleanup(cancel)
		go hub.Run(ctx)
		server := httptest.NewServer(http.HandlerFunc(handler.ServeWS))
		t.Cleanup(server.Close)
		return engine, server
	}
	owner, _ := startInstance()
	gateway, gatewayServer := startInstance()
	_, reconnectServer := startInstance()
	id, err := owner.CreateBattleRoom(t.Context(), uuid.New(), "QUICK_DUEL", player, battle.BotUserID)
	if err != nil {
		t.Fatal(err)
	}
	if _, err := gateway.StateForPlayer(*id, player); !errors.Is(err, battle.ErrBattleNotFound) {
		t.Fatal("test requires the socket instance to have no local battle")
	}
	connect := func(server *httptest.Server) *ws.Conn {
		t.Helper()
		socket, _, err := ws.DefaultDialer.Dial("ws"+strings.TrimPrefix(server.URL, "http")+"?token="+token, nil)
		if err != nil {
			t.Fatal(err)
		}
		t.Cleanup(func() { _ = socket.Close() })
		return socket
	}
	socket := connect(gatewayServer)
	send := func(kind string, payload any) {
		t.Helper()
		if err := socket.WriteJSON(map[string]any{"event_type": kind, "battle_id": id, "payload": payload}); err != nil {
			t.Fatal(err)
		}
	}
	send("join_battle", nil)
	send("player_ready", nil)
	send("sync_battle", nil)
	submitted := map[uuid.UUID]bool{}
	results := map[uuid.UUID]bool{}
	droppedThird := false
	reconnected := false
	completed := false
	submit := func(q *battle.BattleQuestionDTO) {
		t.Helper()
		if q == nil || submitted[q.ID] {
			return
		}
		if q.SequenceNumber < 1 || q.SequenceNumber > 5 {
			t.Fatalf("invalid question sequence: %d", q.SequenceNumber)
		}
		submitted[q.ID] = true
		send("submit_answer", battle.AnswerSubmission{QuestionID: q.ID, SelectedOptionID: &questions[q.SequenceNumber-1].Options[0].ID, ResponseTimeMS: 300})
	}
	for !completed {
		_ = socket.SetReadDeadline(time.Now().Add(12 * time.Second))
		var frame routingFrame
		if err := socket.ReadJSON(&frame); err != nil {
			t.Fatalf("round stopped after %d results: %v", len(results), err)
		}
		switch frame.EventType {
		case "battle_unavailable", "answer_rejected":
			t.Fatalf("command failed on remote instance: %s", frame.EventType)
		case "question_received":
			var q battle.BattleQuestionDTO
			if err := json.Unmarshal(frame.Payload, &q); err != nil {
				t.Fatal(err)
			}
			if q.SequenceNumber == 3 && !droppedThird {
				droppedThird = true
				send("sync_battle", nil)
				continue
			}
			submit(&q)
		case "battle_state":
			var state battle.PlayerBattleState
			if err := json.Unmarshal(frame.Payload, &state); err != nil {
				t.Fatal(err)
			}
			if state.Completed != nil {
				t.Fatal("completed snapshot arrived before the normal final event")
			}
			submit(state.Question)
		case "question_result":
			var result battle.QuestionResultPayload
			if err := json.Unmarshal(frame.Payload, &result); err != nil {
				t.Fatal(err)
			}
			if results[result.QuestionID] {
				t.Fatal("round was delivered twice")
			}
			results[result.QuestionID] = true
			if result.P1Result.SelectedOption == nil || !result.P1Result.IsCorrect || result.P2Result.SelectedOption == nil {
				t.Fatal("remote answer or automatic bot answer was lost")
			}
			if len(results) == 1 {
				_ = socket.Close()
				socket = connect(reconnectServer)
				reconnected = true
				send("join_battle", nil)
				send("player_ready", nil)
				send("sync_battle", nil)
			}
		case "battle_completed":
			var result battle.BattleCompletedPayload
			if err := json.Unmarshal(frame.Payload, &result); err != nil {
				t.Fatal(err)
			}
			if !result.RewardsSaved || result.P1CorrectCount != 5 || len(results) != 5 {
				t.Fatalf("incomplete result: %+v", result)
			}
			completed = true
		}
	}
	if !reconnected || !droppedThird || len(submitted) != 5 || repo.answers.Load() != 10 || repo.finishes.Load() != 1 {
		t.Fatalf("incorrect lifecycle: questions=%d answers=%d finalizations=%d", len(submitted), repo.answers.Load(), repo.finishes.Load())
	}
	send("sync_battle", nil)
	for {
		_ = socket.SetReadDeadline(time.Now().Add(5 * time.Second))
		var frame routingFrame
		if err := socket.ReadJSON(&frame); err != nil {
			t.Fatal(err)
		}
		if frame.EventType != "battle_state" {
			continue
		}
		var state battle.PlayerBattleState
		if err := json.Unmarshal(frame.Payload, &state); err != nil {
			t.Fatal(err)
		}
		if state.Completed == nil || !state.Completed.RewardsSaved {
			t.Fatal("final result could not be recovered remotely")
		}
		break
	}
}

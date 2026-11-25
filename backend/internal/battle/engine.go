package battle

import (
	"context"
	"errors"
	"fmt"
	"log"
	"math"
	"math/rand"
	"sync"
	"time"

	"github.com/examarena/backend/internal/question"
	"github.com/google/uuid"
	goredis "github.com/redis/go-redis/v9"
)

var (
	ErrNotYourTurn     = errors.New("answer already submitted for this question")
	ErrDeadlineExpired = errors.New("answer deadline has expired")
	ErrBattleComplete  = errors.New("battle is already complete")
)

type EventBroadcaster func(battleID uuid.UUID, eventType string, payload interface{})

// SendToUserFunc sends a direct message to a single user (not broadcast).
type SendToUserFunc func(userID uuid.UUID, eventType string, payload interface{})

type CreateMatchFunc func(ctx context.Context, examID uuid.UUID, mode string, p1, p2 uuid.UUID) (*uuid.UUID, error)

type PlayerState struct {
	UserID         uuid.UUID
	Rating         int
	CurrentScore   float64
	CorrectCount   int
	TotalTimeMS    int
	AnswerCount    int
	IsReady        bool
	HasAnsweredQ   bool
	LastAnswer     *AnswerSubmission
	ReconnectToken string
}

type ActiveBattleRoom struct {
	ID        uuid.UUID
	ExamID    uuid.UUID
	GameMode  string
	Status    string
	CreatedAt time.Time

	P1 *PlayerState
	P2 *PlayerState

	Questions         []question.QuestionDTO
	CurrentQIndex     int
	CurrentDeadline   time.Time
	QuestionStartTime time.Time

	mu          sync.RWMutex
	cancelTimer context.CancelFunc
}

// rematchState tracks per-battle rematch requests.
type rematchState struct {
	requestedBy map[uuid.UUID]bool
	creating    bool
	completed   bool
}

type BattleEngine struct {
	repo         Repository
	questionRepo question.Repository
	redisClient  *goredis.Client
	broadcast    EventBroadcaster
	sendToUser   SendToUserFunc
	createMatch  CreateMatchFunc

	roomsMu sync.RWMutex
	rooms   map[uuid.UUID]*ActiveBattleRoom

	rematchMu sync.Mutex
	rematch   map[uuid.UUID]*rematchState // battleID -> state
}

func NewBattleEngine(repo Repository, questionRepo question.Repository, redisClient *goredis.Client, broadcast EventBroadcaster) *BattleEngine {
	return &BattleEngine{
		repo:         repo,
		questionRepo: questionRepo,
		redisClient:  redisClient,
		broadcast:    broadcast,
		rooms:        make(map[uuid.UUID]*ActiveBattleRoom),
		rematch:      make(map[uuid.UUID]*rematchState),
	}
}

// SetSendToUser registers the function used to send direct messages to a user.
func (e *BattleEngine) SetSendToUser(fn SendToUserFunc) {
	e.sendToUser = fn
}

func (e *BattleEngine) SetCreateMatch(fn CreateMatchFunc) {
	e.createMatch = fn
}

func (e *BattleEngine) CreateBattleRoom(ctx context.Context, examID uuid.UUID, mode string, p1ID, p2ID uuid.UUID) (*uuid.UUID, error) {
	return e.createBattleRoom(ctx, examID, mode, p1ID, p2ID, nil)
}

func (e *BattleEngine) createBattleRoom(ctx context.Context, examID uuid.UUID, mode string, p1ID, p2ID uuid.UUID, rematchBot *BotOpponent) (*uuid.UUID, error) {
	if p1ID == p2ID {
		return nil, errors.New("a duel requires two different players")
	}
	// 1. Fetch 5 random questions for Quick Duel, 10 for Classic Duel
	count := 5
	if mode == "CLASSIC_DUEL" {
		count = 10
	}
	var players []uuid.UUID
	for _, id := range []uuid.UUID{p1ID, p2ID} {
		if id != BotUserID {
			players = append(players, id)
		}
	}
	questions, err := e.questionRepo.GetRandomQuestionsForExam(ctx, examID, count, true, players...)
	if err != nil {
		return nil, fmt.Errorf("could not fetch questions for exam: %w", err)
	}
	if len(questions) == 0 {
		return nil, fmt.Errorf("no published questions available for exam %s", examID)
	}

	var qIDs []uuid.UUID
	for _, q := range questions {
		qIDs = append(qIDs, q.ID)
	}

	// 2. Persist initial battle in PostgreSQL
	record, err := e.repo.CreateBattleRecord(ctx, examID, mode, p1ID, p2ID, qIDs, rematchBot)
	if err != nil {
		return nil, err
	}

	battleID := &record.ID
	p1Token := uuid.New().String()
	p2Token := uuid.New().String()

	room := &ActiveBattleRoom{
		ID:        *battleID,
		ExamID:    examID,
		GameMode:  mode,
		Status:    "MATCHED",
		CreatedAt: time.Now(),
		P1: &PlayerState{
			UserID:         p1ID,
			Rating:         record.Config.P1Rating,
			ReconnectToken: p1Token,
		},
		P2: &PlayerState{
			UserID:         p2ID,
			Rating:         record.Config.P2Rating,
			ReconnectToken: p2Token,
		},
		Questions:     questions,
		CurrentQIndex: -1,
	}

	e.roomsMu.Lock()
	e.rooms[*battleID] = room
	e.roomsMu.Unlock()

	// Cache reconnect tokens in Redis (10-min TTL)
	if e.redisClient != nil {
		e.redisClient.Set(ctx, fmt.Sprintf("battle:%s:reconnect:%s", battleID, p1ID), p1Token, 10*time.Minute)
		e.redisClient.Set(ctx, fmt.Sprintf("battle:%s:reconnect:%s", battleID, p2ID), p2Token, 10*time.Minute)
	}

	// Broadcast battle_matched
	e.broadcast(*battleID, "battle_matched", map[string]interface{}{
		"battle_id": battleID,
		"exam_id":   examID,
		"game_mode": mode,
		"p1_id":     p1ID,
		"p2_id":     p2ID,
	})

	return battleID, nil
}

func (e *BattleEngine) MarkPlayerReady(ctx context.Context, battleID, userID uuid.UUID) error {
	e.roomsMu.RLock()
	room, exists := e.rooms[battleID]
	e.roomsMu.RUnlock()

	if !exists {
		return ErrBattleNotFound
	}

	room.mu.Lock()
	if room.P1.UserID == userID {
		room.P1.IsReady = true
	} else if room.P2.UserID == userID {
		room.P2.IsReady = true
	}

	shouldStart := room.P1.IsReady && room.P2.IsReady && room.Status == "MATCHED"
	if shouldStart {
		room.Status = "STARTING"
	}
	room.mu.Unlock()

	if shouldStart {
		// Clients finish their countdown before signalling readiness.
		e.broadcast(battleID, "battle_starting", map[string]interface{}{
			"battle_id":         battleID,
			"countdown_seconds": 0,
			"total_questions":   len(room.Questions),
		})

		e.deliverNextQuestion(ctx, battleID)
	}

	return nil
}

func (e *BattleEngine) deliverNextQuestion(ctx context.Context, battleID uuid.UUID) {
	e.roomsMu.RLock()
	room, exists := e.rooms[battleID]
	e.roomsMu.RUnlock()

	if !exists {
		return
	}

	room.mu.Lock()
	room.CurrentQIndex++

	// Check if all questions are finished
	if room.CurrentQIndex >= len(room.Questions) {
		room.mu.Unlock()
		e.completeBattle(ctx, battleID)
		return
	}

	q := room.Questions[room.CurrentQIndex]
	durationSec := 30
	room.QuestionStartTime = time.Now()
	deadline := room.QuestionStartTime.Add(time.Duration(durationSec)*time.Second + 500*time.Millisecond) // 500ms network buffer
	room.CurrentDeadline = deadline

	// Reset player question state
	room.P1.HasAnsweredQ = false
	room.P1.LastAnswer = nil
	room.P2.HasAnsweredQ = false
	room.P2.LastAnswer = nil

	// Prepare options WITHOUT is_correct for anti-cheat
	var clientOptions []Option
	for _, o := range q.Options {
		clientOptions = append(clientOptions, Option{
			ID:          o.ID,
			OptionLabel: o.OptionLabel,
			OptionText:  o.OptionText,
		})
	}

	payload := BattleQuestionDTO{
		ID:              q.ID,
		QuestionText:    q.QuestionText,
		QuestionType:    q.QuestionType,
		SequenceNumber:  room.CurrentQIndex + 1,
		DurationSeconds: durationSec,
		Marks:           q.Marks,
		Options:         clientOptions,
		Deadline:        deadline,
	}
	room.mu.Unlock()

	// Broadcast question_received
	e.broadcast(battleID, "question_received", payload)

	// Set authoritative server timer: when deadline hits, evaluate question results
	timerCtx, cancel := context.WithCancel(context.Background())
	room.cancelTimer = cancel

	time.AfterFunc(time.Duration(durationSec)*time.Second+500*time.Millisecond, func() {
		select {
		case <-timerCtx.Done():
			return // Timer was cancelled because both answered early
		default:
			e.evaluateCurrentQuestion(context.Background(), battleID)
		}
	})
}

func (e *BattleEngine) SubmitAnswer(ctx context.Context, battleID, userID uuid.UUID, sub AnswerSubmission) error {
	e.roomsMu.RLock()
	room, exists := e.rooms[battleID]
	e.roomsMu.RUnlock()

	if !exists {
		return ErrBattleNotFound
	}

	room.mu.Lock()
	if time.Now().After(room.CurrentDeadline) {
		room.mu.Unlock()
		return ErrDeadlineExpired
	}

	var player *PlayerState
	var isP1 bool
	if room.P1.UserID == userID {
		player = room.P1
		isP1 = true
	} else if room.P2.UserID == userID {
		player = room.P2
		isP1 = false
	} else {
		room.mu.Unlock()
		return errors.New("unauthorized player")
	}

	if player.HasAnsweredQ {
		room.mu.Unlock()
		return ErrNotYourTurn
	}

	player.HasAnsweredQ = true
	player.LastAnswer = &sub

	// Notify peer that opponent has made their move
	bothAnswered := room.P1.HasAnsweredQ && room.P2.HasAnsweredQ
	room.mu.Unlock()

	opponentID := room.P2.UserID
	if !isP1 {
		opponentID = room.P1.UserID
	}
	e.broadcast(battleID, "opponent_progress", map[string]interface{}{
		"battle_id":         battleID,
		"opponent_answered": true,
		"opponent_id":       opponentID,
	})

	// If both players have answered, cancel the remaining timer and evaluate immediately!
	if bothAnswered {
		if room.cancelTimer != nil {
			room.cancelTimer()
		}
		go e.evaluateCurrentQuestion(context.Background(), battleID)
	}

	return nil
}

func (e *BattleEngine) evaluateCurrentQuestion(ctx context.Context, battleID uuid.UUID) {
	e.roomsMu.RLock()
	room, exists := e.rooms[battleID]
	e.roomsMu.RUnlock()

	if !exists {
		return
	}

	room.mu.Lock()
	q := room.Questions[room.CurrentQIndex]

	// Find correct option ID and explanation
	var correctOptID uuid.UUID
	for _, o := range q.Options {
		if o.IsCorrect {
			correctOptID = o.ID
			break
		}
	}
	explanation := ""
	if q.Explanation != nil {
		explanation = *q.Explanation
	}

	// Score P1
	p1Summary := e.gradePlayerAnswer(room.P1, q.ID, correctOptID, 30, room.QuestionStartTime)
	room.P1.CurrentScore += p1Summary.TotalScore
	if p1Summary.IsCorrect {
		room.P1.CorrectCount++
	}
	room.P1.TotalTimeMS += p1Summary.ResponseTimeMS
	if p1Summary.SelectedOption != nil {
		room.P1.AnswerCount++
	}

	// Score P2
	p2Summary := e.gradePlayerAnswer(room.P2, q.ID, correctOptID, 30, room.QuestionStartTime)
	room.P2.CurrentScore += p2Summary.TotalScore
	if p2Summary.IsCorrect {
		room.P2.CorrectCount++
	}
	room.P2.TotalTimeMS += p2Summary.ResponseTimeMS
	if p2Summary.SelectedOption != nil {
		room.P2.AnswerCount++
	}

	payload := QuestionResultPayload{
		SequenceNumber:  room.CurrentQIndex + 1,
		QuestionID:      q.ID,
		CorrectOptionID: correctOptID,
		Explanation:     explanation,
		P1Result:        p1Summary,
		P2Result:        p2Summary,
	}
	room.mu.Unlock()

	// Persist both answers in PostgreSQL asynchronously
	go func() {
		var p1Opt *uuid.UUID
		if room.P1.LastAnswer != nil {
			p1Opt = room.P1.LastAnswer.SelectedOptionID
		}
		_ = e.repo.RecordAnswer(context.Background(), battleID, q.ID, room.P1.UserID, p1Opt, nil, p1Summary.IsCorrect, p1Summary.ResponseTimeMS, p1Summary.ScoreAwarded, p1Summary.SpeedBonus)

		var p2Opt *uuid.UUID
		if room.P2.LastAnswer != nil {
			p2Opt = room.P2.LastAnswer.SelectedOptionID
		}
		_ = e.repo.RecordAnswer(context.Background(), battleID, q.ID, room.P2.UserID, p2Opt, nil, p2Summary.IsCorrect, p2Summary.ResponseTimeMS, p2Summary.ScoreAwarded, p2Summary.SpeedBonus)
	}()

	// Broadcast question_result
	e.broadcast(battleID, "question_result", payload)

	// Wait 3 seconds for result animation, then deliver next question
	time.AfterFunc(3*time.Second, func() {
		e.deliverNextQuestion(context.Background(), battleID)
	})
}

func (e *BattleEngine) gradePlayerAnswer(p *PlayerState, qID, correctOptID uuid.UUID, durationSec int, qStartTime time.Time) PlayerAnswerSummary {
	summary := PlayerAnswerSummary{
		UserID: p.UserID,
	}

	if p.LastAnswer != nil && p.LastAnswer.SelectedOptionID != nil {
		summary.SelectedOption = p.LastAnswer.SelectedOptionID

		if p.LastAnswer.ResponseTimeMS > 0 && p.LastAnswer.ResponseTimeMS <= (durationSec+1)*1000 {
			summary.ResponseTimeMS = p.LastAnswer.ResponseTimeMS
		} else if !qStartTime.IsZero() {
			elapsed := int(p.LastAnswer.ClientTimestamp.Sub(qStartTime).Milliseconds())
			if elapsed < 100 {
				elapsed = 100
			}
			if elapsed > durationSec*1000 {
				elapsed = durationSec * 1000
			}
			summary.ResponseTimeMS = elapsed
		} else {
			summary.ResponseTimeMS = 1200
		}

		if *p.LastAnswer.SelectedOptionID == correctOptID {
			summary.IsCorrect = true
			summary.ScoreAwarded = BaseCorrectScore
			summary.SpeedBonus = CalculateSpeedBonus(true, summary.ResponseTimeMS, durationSec)
			summary.TotalScore = summary.ScoreAwarded + summary.SpeedBonus
		}
	}

	return summary
}

func battleXP(winnerID *uuid.UUID, userID uuid.UUID) int {
	if winnerID == nil {
		return 50
	}
	if *winnerID == userID {
		return 100
	}
	return 25
}

func averageResponseSeconds(player *PlayerState) float64 {
	if player.AnswerCount == 0 {
		return 0
	}
	return math.Round(float64(player.TotalTimeMS)/float64(player.AnswerCount)/100) / 10
}

func (e *BattleEngine) completeBattle(ctx context.Context, battleID uuid.UUID) {
	e.roomsMu.Lock()
	room, exists := e.rooms[battleID]
	if !exists {
		e.roomsMu.Unlock()
		return
	}
	delete(e.rooms, battleID)
	e.roomsMu.Unlock()

	room.mu.Lock()
	room.Status = "COMPLETED"

	// Apply 4-tier tie breaking
	winnerCode := DetermineWinner(
		room.P1.CurrentScore, room.P2.CurrentScore,
		room.P1.CorrectCount, room.P2.CorrectCount,
		room.P1.TotalTimeMS, room.P2.TotalTimeMS,
	)

	var winnerID *uuid.UUID
	if winnerCode == 1 {
		winnerID = &room.P1.UserID
	} else if winnerCode == 2 {
		winnerID = &room.P2.UserID
	}

	payload := BattleCompletedPayload{
		BattleID:       battleID,
		WinnerID:       winnerID,
		P1UserID:       room.P1.UserID,
		P2UserID:       room.P2.UserID,
		P1CorrectCount: room.P1.CorrectCount,
		P2CorrectCount: room.P2.CorrectCount,
		P1AvgSeconds:   averageResponseSeconds(room.P1),
		P2AvgSeconds:   averageResponseSeconds(room.P2),
		IsDraw:         winnerID == nil,
		P1FinalScore:   room.P1.CurrentScore,
		P2FinalScore:   room.P2.CurrentScore,
		BattleRatings:  BattleRatings{P1NewRating: room.P1.Rating, P2NewRating: room.P2.Rating},
	}
	room.mu.Unlock()

	// A retry after a lost commit acknowledgement returns the stored result.
	ratings, err := e.repo.FinalizeBattle(ctx, battleID, winnerID, payload.P1FinalScore, payload.P2FinalScore)
	if err != nil && ctx.Err() == nil {
		ratings, err = e.repo.FinalizeBattle(ctx, battleID, winnerID, payload.P1FinalScore, payload.P2FinalScore)
	}
	if err != nil {
		log.Printf("Could not finalize battle %s: %v", battleID, err)
	} else {
		payload.BattleRatings = *ratings
		payload.RewardsSaved = true
		if room.P1.UserID != BotUserID {
			payload.P1XP = battleXP(winnerID, room.P1.UserID)
		}
		if room.P2.UserID != BotUserID {
			payload.P2XP = battleXP(winnerID, room.P2.UserID)
		}
	}

	// Broadcast battle_completed
	e.broadcast(battleID, "battle_completed", payload)
}

// ─── Bot Player ──────────────────────────────────────────────────────────────

// RunBotPlayer starts a goroutine that plays automatically for the bot user in
// the given battle. The bot marks itself ready immediately, then auto-answers
// each question after a random delay (3-8 seconds).
func (e *BattleEngine) RunBotPlayer(battleID, botUserID uuid.UUID) {
	// Mark bot ready after a short natural delay
	time.AfterFunc(1*time.Second, func() {
		ctx := context.Background()
		_ = e.MarkPlayerReady(ctx, battleID, botUserID)
	})

	// Subscribe to question events on this room
	go e.botAnswerLoop(battleID, botUserID)
}

func (e *BattleEngine) botAnswerLoop(battleID, botUserID uuid.UUID) {
	// Poll the room every 500ms, detect when a new question arrives and auto-answer
	var lastQIndex = -1

	ticker := time.NewTicker(500 * time.Millisecond)
	defer ticker.Stop()

	for range ticker.C {
		e.roomsMu.RLock()
		room, exists := e.rooms[battleID]
		e.roomsMu.RUnlock()

		if !exists {
			return // Battle over, room removed
		}

		room.mu.RLock()
		currentIdx := room.CurrentQIndex
		status := room.Status
		bot := room.P2
		if room.P1.UserID == botUserID {
			bot = room.P1
		}
		hasAnswered, accuracy := bot.HasAnsweredQ, botAccuracy(bot.Rating)
		var currentQ *question.QuestionDTO
		if currentIdx >= 0 && currentIdx < len(room.Questions) {
			q := room.Questions[currentIdx]
			currentQ = &q
		}
		room.mu.RUnlock()

		if status == "COMPLETED" {
			return
		}

		// New question appeared that the bot hasn't answered yet
		if currentIdx > lastQIndex && currentQ != nil && !hasAnswered {
			lastQIndex = currentIdx

			q := *currentQ
			var chosenOptID *uuid.UUID
			var correctOptID uuid.UUID
			for _, o := range q.Options {
				if o.IsCorrect {
					correctOptID = o.ID
				}
			}

			if rand.Float64() < accuracy {
				chosenOptID = &correctOptID
			} else {
				// Pick a random wrong option
				for _, o := range q.Options {
					if o.ID != correctOptID {
						id := o.ID
						chosenOptID = &id
						break
					}
				}
			}

			// Random answer delay 2–6 seconds
			delay := time.Duration(2000+rand.Intn(4000)) * time.Millisecond

			capturedBattleID := battleID
			capturedBotUserID := botUserID
			capturedQID := q.ID
			capturedOptID := chosenOptID

			time.AfterFunc(delay, func() {
				sub := AnswerSubmission{
					QuestionID:       capturedQID,
					SelectedOptionID: capturedOptID,
					ClientTimestamp:  time.Now(),
					ResponseTimeMS:   int(delay.Milliseconds()),
				}
				ctx := context.Background()
				_ = e.SubmitAnswer(ctx, capturedBattleID, capturedBotUserID, sub)
			})
		}
	}
}

// ─── Rematch System ───────────────────────────────────────────────────────────

// RequestRematch is called when a player requests a rematch after a completed battle.
// It notifies the opponent via a direct WS message.
func (e *BattleEngine) RequestRematch(ctx context.Context, battleID, requesterID uuid.UUID) error {
	_, err := e.AcceptRematch(ctx, battleID, requesterID, e.createMatch)
	return err
}

// AcceptRematch is called when a player accepts the rematch. If the other player
// already requested rematch, a new battle is created immediately.
func (e *BattleEngine) AcceptRematch(ctx context.Context, battleID, accepterID uuid.UUID, createMatch func(ctx context.Context, examID uuid.UUID, mode string, p1, p2 uuid.UUID) (*uuid.UUID, error)) (*uuid.UUID, error) {
	record, err := e.repo.GetBattleDetails(ctx, battleID)
	if err != nil {
		return nil, err
	}

	if record.Status != "COMPLETED" || (accepterID != record.PlayerOneID && accepterID != record.PlayerTwoID) {
		return nil, fmt.Errorf("rematch requires a completed battle and a participating player")
	}
	e.rematchMu.Lock()
	state, ok := e.rematch[battleID]
	if !ok {
		state = &rematchState{requestedBy: make(map[uuid.UUID]bool)}
		e.rematch[battleID] = state
		time.AfterFunc(2*time.Minute, func() {
			e.rematchMu.Lock()
			defer e.rematchMu.Unlock()
			if e.rematch[battleID] == state && !state.creating {
				delete(e.rematch, battleID)
			}
		})
	}
	if state.creating || state.completed || state.requestedBy[accepterID] {
		e.rematchMu.Unlock()
		return nil, nil
	}
	state.requestedBy[accepterID] = true
	if record.PlayerOneID == BotUserID || record.PlayerTwoID == BotUserID {
		state.requestedBy[BotUserID] = true
	}

	// Check if both players have requested / accepted
	bothReady := state.requestedBy[record.PlayerOneID] && state.requestedBy[record.PlayerTwoID]
	if bothReady {
		state.creating = true
	}
	e.rematchMu.Unlock()

	if !bothReady {
		// Notify the other player that this player accepted
		opponentID := record.PlayerTwoID
		if record.PlayerTwoID == accepterID {
			opponentID = record.PlayerOneID
		}
		if e.sendToUser != nil {
			e.sendToUser(opponentID, "rematch_requested", map[string]interface{}{
				"battle_id":    battleID,
				"requester_id": accepterID,
			})
		}
		return nil, nil
	}

	var newBattleID *uuid.UUID
	if record.Config.Bot != nil {
		newBattleID, err = e.createBattleRoom(ctx, record.ExamID, record.GameMode, record.PlayerOneID, record.PlayerTwoID, record.Config.Bot)
	} else if createMatch != nil {
		newBattleID, err = createMatch(ctx, record.ExamID, record.GameMode, record.PlayerOneID, record.PlayerTwoID)
	}
	e.rematchMu.Lock()
	state.creating = false
	state.completed = err == nil && newBattleID != nil
	if !state.completed {
		delete(e.rematch, battleID)
	}
	e.rematchMu.Unlock()
	if err != nil || newBattleID == nil {
		if e.sendToUser != nil {
			for _, player := range []uuid.UUID{record.PlayerOneID, record.PlayerTwoID} {
				e.sendToUser(player, "rematch_failed", map[string]interface{}{"battle_id": battleID})
			}
		}
		if err == nil {
			err = fmt.Errorf("rematch could not create a battle")
		}
		return nil, err
	}
	if record.PlayerOneID == BotUserID || record.PlayerTwoID == BotUserID {
		go e.RunBotPlayer(*newBattleID, BotUserID)
	}

	// Also send to individual users since they may not be in the new room yet
	if e.sendToUser != nil {
		e.sendToUser(record.PlayerOneID, "rematch_accepted", map[string]interface{}{
			"old_battle_id": battleID,
			"new_battle_id": newBattleID,
		})
		e.sendToUser(record.PlayerTwoID, "rematch_accepted", map[string]interface{}{
			"old_battle_id": battleID,
			"new_battle_id": newBattleID,
		})
	}

	return newBattleID, nil
}

// DeclineRematch notifies the requesting player that the rematch was declined.
func (e *BattleEngine) DeclineRematch(ctx context.Context, battleID, declinerID uuid.UUID) {
	record, err := e.repo.GetBattleDetails(ctx, battleID)
	if err != nil {
		return
	}

	if record.Status != "COMPLETED" || (declinerID != record.PlayerOneID && declinerID != record.PlayerTwoID) {
		return
	}
	e.rematchMu.Lock()
	if state := e.rematch[battleID]; state == nil || state.creating || state.completed {
		e.rematchMu.Unlock()
		return
	}
	delete(e.rematch, battleID)
	e.rematchMu.Unlock()

	opponentID := record.PlayerTwoID
	if record.PlayerTwoID == declinerID {
		opponentID = record.PlayerOneID
	}

	if e.sendToUser != nil {
		e.sendToUser(opponentID, "rematch_declined", map[string]interface{}{
			"battle_id":   battleID,
			"declined_by": declinerID,
		})
	}
}

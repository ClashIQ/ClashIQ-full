package websocket

import (
	"context"
	"encoding/json"
	"errors"
	"log"
	"time"

	"github.com/google/uuid"
)

const battleCommandsChannel = "battle:commands"
const battleRepliesPrefix = "battle:command-replies:"

var errBattleOwnerUnavailable = errors.New("battle owner did not respond")

type battleCommand struct {
	RequestID string          `json:"request_id"`
	SourceID  string          `json:"source_id"`
	UserID    uuid.UUID       `json:"user_id"`
	Message   IncomingMessage `json:"message"`
}

type battleCommandReply struct {
	RequestID string        `json:"request_id"`
	Event     EventEnvelope `json:"event"`
}

// forwardBattleCommand waits for the instance holding this battle to handle it.
// Reply channels are private to the requesting instance. Accepted answers remain
// idempotent in the battle engine if a client retries after losing a reply.
func (h *Hub) forwardBattleCommand(ctx context.Context, userID uuid.UUID, msg IncomingMessage) (*EventEnvelope, error) {
	if h.redisClient == nil {
		return nil, errBattleOwnerUnavailable
	}
	ctx, cancel := context.WithTimeout(ctx, 5*time.Second)
	defer cancel()
	select {
	case <-h.redisReady:
	case <-ctx.Done():
		return nil, ctx.Err()
	}

	request := battleCommand{RequestID: uuid.NewString(), SourceID: h.instanceID, UserID: userID, Message: msg}
	reply := make(chan EventEnvelope, 1)
	h.mu.Lock()
	h.pendingCommands[request.RequestID] = reply
	h.mu.Unlock()
	defer func() {
		h.mu.Lock()
		delete(h.pendingCommands, request.RequestID)
		h.mu.Unlock()
	}()
	data, err := json.Marshal(request)
	if err != nil {
		return nil, err
	}
	if err = h.redisClient.Publish(ctx, battleCommandsChannel, data).Err(); err != nil {
		return nil, err
	}
	select {
	case event := <-reply:
		return &event, nil
	case <-ctx.Done():
		return nil, errBattleOwnerUnavailable
	}
}

func (h *Hub) handleRemoteBattleCommand(ctx context.Context, data []byte) {
	var command battleCommand
	if json.Unmarshal(data, &command) != nil || command.SourceID == h.instanceID {
		return
	}
	h.mu.RLock()
	handle := h.commandHandler
	h.mu.RUnlock()
	if handle == nil {
		return
	}
	// Only the instance with a matching battle and authenticated participant replies.
	event := handle(ctx, command.UserID, command.Message)
	if event == nil {
		return
	}
	reply, err := json.Marshal(battleCommandReply{RequestID: command.RequestID, Event: *event})
	if err != nil {
		return
	}
	ctx, cancel := context.WithTimeout(ctx, 3*time.Second)
	defer cancel()
	if err := h.redisClient.Publish(ctx, battleRepliesPrefix+command.SourceID, reply).Err(); err != nil {
		log.Printf("Battle command reply failed: battle=%s event=%s error=%v", command.Message.BattleID, command.Message.EventType, err)
	}
}

func (h *Hub) handleBattleCommandReply(data []byte) {
	var reply battleCommandReply
	if json.Unmarshal(data, &reply) != nil {
		return
	}
	h.mu.RLock()
	waiting := h.pendingCommands[reply.RequestID]
	h.mu.RUnlock()
	if waiting != nil {
		select {
		case waiting <- reply.Event:
		default:
		}
	}
}

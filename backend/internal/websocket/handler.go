package websocket

import (
	"context"
	"encoding/json"
	"log"
	"net/http"
	"time"

	"github.com/examarena/backend/internal/battle"
	"github.com/examarena/backend/pkg/jwt"
	"github.com/google/uuid"
	"github.com/gorilla/websocket"
)

var upgrader = websocket.Upgrader{
	ReadBufferSize:  1024,
	WriteBufferSize: 1024,
	CheckOrigin: func(r *http.Request) bool {
		return true // Allow cross-origin WebSocket connection for mobile
	},
}

type IncomingMessage struct {
	EventType string          `json:"event_type"`
	BattleID  uuid.UUID       `json:"battle_id"`
	Payload   json.RawMessage `json:"payload"`
}

type Handler struct {
	hub          *Hub
	jwtManager   *jwt.Manager
	battleEngine *battle.BattleEngine
	createMatch  CreateMatchFunc
}

// CreateMatchFunc is the same signature as matchmaking.MatchCreatorFunc but
// imported here to avoid a circular dependency.
type CreateMatchFunc func(ctx context.Context, examID uuid.UUID, mode string, p1, p2 uuid.UUID) (*uuid.UUID, error)

func NewHandler(hub *Hub, jwtManager *jwt.Manager, battleEngine *battle.BattleEngine) *Handler {
	handler := &Handler{
		hub:          hub,
		jwtManager:   jwtManager,
		battleEngine: battleEngine,
	}
	hub.mu.Lock()
	hub.commandHandler = handler.executeBattleCommand
	hub.mu.Unlock()
	return handler
}

// SetCreateMatch registers the match-creator callback used by the rematch system.
func (h *Handler) SetCreateMatch(fn CreateMatchFunc) {
	h.createMatch = fn
}

func (h *Handler) ServeWS(w http.ResponseWriter, r *http.Request) {
	tokenStr := r.URL.Query().Get("token")
	if tokenStr == "" {
		http.Error(w, "Missing authentication token", http.StatusUnauthorized)
		return
	}

	claims, err := h.jwtManager.ValidateAccessToken(tokenStr)
	if err != nil {
		http.Error(w, "Invalid or expired token", http.StatusUnauthorized)
		return
	}

	conn, err := upgrader.Upgrade(w, r, nil)
	if err != nil {
		log.Printf("WebSocket upgrade failed: %v", err)
		return
	}

	client := &Client{
		hub:    h.hub,
		conn:   conn,
		userID: claims.UserID,
		send:   make(chan []byte, 256),
	}

	h.hub.register <- client

	go client.writePump()
	client.readPump(h)
}

func (c *Client) readPump(h *Handler) {
	defer func() {
		c.hub.unregister <- c
		c.conn.Close()
	}()

	c.conn.SetReadLimit(512 * 1024)
	_ = c.conn.SetReadDeadline(time.Now().Add(60 * time.Second))
	c.conn.SetPongHandler(func(string) error {
		_ = c.conn.SetReadDeadline(time.Now().Add(60 * time.Second))
		return nil
	})

	for {
		_, message, err := c.conn.ReadMessage()
		if err != nil {
			break
		}

		_ = c.conn.SetReadDeadline(time.Now().Add(60 * time.Second))
		var msg IncomingMessage
		if err := json.Unmarshal(message, &msg); err != nil {
			continue
		}

		ctx := context.Background()

		switch msg.EventType {
		case "join_battle":
			c.hub.JoinBattleRoom(c.userID, msg.BattleID)
			// Acknowledge connection
			c.sendAck("joined_battle", msg.BattleID)

		case "player_ready", "sync_battle", "submit_answer":
			event := h.executeBattleCommand(ctx, c.userID, msg)
			if event == nil {
				var err error
				event, err = c.hub.forwardBattleCommand(ctx, c.userID, msg)
				if err != nil {
					log.Printf("Battle command unavailable: battle=%s user=%s event=%s error=%v", msg.BattleID, c.userID, msg.EventType, err)
					c.sendAck("battle_unavailable", msg.BattleID)
					continue
				}
			}
			c.sendEvent(event.EventType, msg.BattleID, event.Payload)

		case "heartbeat":
			c.sendAck("heartbeat_ack", msg.BattleID)

		case "request_rematch":
			_ = h.battleEngine.RequestRematch(ctx, msg.BattleID, c.userID)

		case "accept_rematch":
			if h.createMatch != nil {
				newBattleID, err := h.battleEngine.AcceptRematch(ctx, msg.BattleID, c.userID, h.createMatch)
				if err == nil && newBattleID != nil {
					log.Printf("Rematch created: new battle %s", newBattleID)
				}
			}

		case "decline_rematch":
			h.battleEngine.DeclineRematch(ctx, msg.BattleID, c.userID)
		}
	}
}

func (c *Client) writePump() {
	ticker := time.NewTicker(30 * time.Second)
	defer func() {
		ticker.Stop()
		c.conn.Close()
	}()

	for {
		select {
		case message, ok := <-c.send:
			_ = c.conn.SetWriteDeadline(time.Now().Add(10 * time.Second))
			if !ok {
				_ = c.conn.WriteMessage(websocket.CloseMessage, []byte{})
				return
			}
			w, err := c.conn.NextWriter(websocket.TextMessage)
			if err != nil {
				return
			}
			_, _ = w.Write(message)
			if err := w.Close(); err != nil {
				return
			}

		case <-ticker.C:
			_ = c.conn.SetWriteDeadline(time.Now().Add(10 * time.Second))
			if err := c.conn.WriteMessage(websocket.PingMessage, nil); err != nil {
				return
			}
		}
	}
}

func (c *Client) sendAck(eventType string, battleID uuid.UUID) {
	c.sendEvent(eventType, battleID, nil)
}

func (c *Client) sendEvent(eventType string, battleID uuid.UUID, payload any) {
	data, err := json.Marshal(EventEnvelope{
		EventType: eventType, BattleID: battleID, Timestamp: time.Now().UTC().Format(wireTime), Payload: payload,
	})
	if err != nil {
		return
	}
	select {
	case c.send <- data:
	default:
	}
}

// executeBattleCommand returns nil when this instance does not own the battle.
// The user ID comes from the authenticated socket and is checked before routing
// any answer or returning a participant's private selection.
func (h *Handler) executeBattleCommand(ctx context.Context, userID uuid.UUID, msg IncomingMessage) *EventEnvelope {
	state, err := h.battleEngine.StateForPlayer(msg.BattleID, userID)
	if err != nil {
		return nil
	}
	event := &EventEnvelope{BattleID: msg.BattleID}
	switch msg.EventType {
	case "player_ready":
		if err := h.battleEngine.MarkPlayerReady(ctx, msg.BattleID, userID); err != nil {
			event.EventType = "battle_unavailable"
		} else {
			event.EventType = "player_ready_ack"
		}
	case "sync_battle":
		event.EventType = "battle_state"
		event.Payload = state
	case "submit_answer":
		var sub battle.AnswerSubmission
		err := json.Unmarshal(msg.Payload, &sub)
		if err == nil {
			if sub.ClientTimestamp.IsZero() {
				sub.ClientTimestamp = time.Now()
			}
			err = h.battleEngine.SubmitAnswer(ctx, msg.BattleID, userID, sub)
		}
		event.EventType = "answer_acknowledged"
		if err != nil {
			event.EventType = "answer_rejected"
		}
		event.Payload = map[string]uuid.UUID{"question_id": sub.QuestionID}
	default:
		return nil
	}
	return event
}

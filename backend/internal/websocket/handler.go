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
	return &Handler{
		hub:          hub,
		jwtManager:   jwtManager,
		battleEngine: battleEngine,
	}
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

		case "player_ready":
			if err := h.battleEngine.MarkPlayerReady(ctx, msg.BattleID, c.userID); err != nil {
				log.Printf("Battle readiness failed: battle=%s user=%s error=%v", msg.BattleID, c.userID, err)
				c.sendAck("battle_unavailable", msg.BattleID)
			} else {
				log.Printf("Battle readiness accepted: battle=%s user=%s", msg.BattleID, c.userID)
				c.sendAck("player_ready_ack", msg.BattleID)
			}

		case "sync_battle":
			state, err := h.battleEngine.StateForPlayer(msg.BattleID, c.userID)
			if err != nil {
				c.sendAck("battle_unavailable", msg.BattleID)
			} else {
				c.sendEvent("battle_state", msg.BattleID, state)
			}

		case "submit_answer":
			var sub battle.AnswerSubmission
			err := json.Unmarshal(msg.Payload, &sub)
			if err == nil {
				if sub.ClientTimestamp.IsZero() {
					sub.ClientTimestamp = time.Now()
				}
				err = h.battleEngine.SubmitAnswer(ctx, msg.BattleID, c.userID, sub)
			}
			event := "answer_acknowledged"
			if err != nil {
				event = "answer_rejected"
			}
			c.sendEvent(event, msg.BattleID, map[string]uuid.UUID{"question_id": sub.QuestionID})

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

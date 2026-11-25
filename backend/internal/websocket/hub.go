package websocket

import (
	"context"
	"encoding/json"
	"log"
	"sync"
	"time"

	"github.com/google/uuid"
	"github.com/gorilla/websocket"
	goredis "github.com/redis/go-redis/v9"
)

const wireTime = "2006-01-02T15:04:05.000Z07:00"

type EventEnvelope struct {
	EventID        string      `json:"event_id"`
	EventType      string      `json:"event_type"`
	BattleID       uuid.UUID   `json:"battle_id"`
	SequenceNumber int         `json:"sequence_number"`
	Timestamp      string      `json:"timestamp"`
	SourceID       string      `json:"source_id,omitempty"`
	Payload        interface{} `json:"payload"`
}

type Client struct {
	hub      *Hub
	conn     *websocket.Conn
	userID   uuid.UUID
	send     chan []byte
	battleID *uuid.UUID
}

type Hub struct {
	clients         map[uuid.UUID]*Client
	battleRooms     map[uuid.UUID]map[uuid.UUID]*Client // battleID -> userID -> Client
	register        chan *Client
	unregister      chan *Client
	broadcast       chan EventEnvelope
	mu              sync.RWMutex
	redisClient     *goredis.Client
	instanceID      string
	redisReady      chan struct{}
	pendingCommands map[string]chan EventEnvelope
	commandHandler  func(context.Context, uuid.UUID, IncomingMessage) *EventEnvelope
}

func NewHub(redisClient *goredis.Client) *Hub {
	return &Hub{
		clients:         make(map[uuid.UUID]*Client),
		battleRooms:     make(map[uuid.UUID]map[uuid.UUID]*Client),
		register:        make(chan *Client),
		unregister:      make(chan *Client),
		broadcast:       make(chan EventEnvelope, 100),
		redisClient:     redisClient,
		instanceID:      uuid.NewString(),
		redisReady:      make(chan struct{}),
		pendingCommands: make(map[string]chan EventEnvelope),
	}
}

func (h *Hub) Run(ctx context.Context) {
	// If Redis is enabled, subscribe to global cross-instance battle events
	if h.redisClient != nil {
		go h.subscribeRedisEvents(ctx)
	}

	for {
		select {
		case <-ctx.Done():
			return
		case client := <-h.register:
			h.mu.Lock()
			h.clients[client.userID] = client
			h.mu.Unlock()

		case client := <-h.unregister:
			h.removeClient(client)

		case env := <-h.broadcast:
			h.dispatchToLocalRoom(env)
		}
	}
}

func (h *Hub) BroadcastToBattle(battleID uuid.UUID, eventType string, payload interface{}) {
	env := EventEnvelope{
		EventID:   uuid.New().String(),
		EventType: eventType,
		BattleID:  battleID,
		Timestamp: time.Now().UTC().Format(wireTime),
		SourceID:  h.instanceID,
		Payload:   payload,
	}

	// 1. Dispatch locally
	h.broadcast <- env

	// 2. Publish to Redis Pub/Sub for other Cloud Run instances
	if h.redisClient != nil {
		data, err := json.Marshal(env)
		if err == nil {
			_ = h.redisClient.Publish(context.Background(), "battle:events:"+battleID.String(), data).Err()
		}
	}
}

func (h *Hub) dispatchToLocalRoom(env EventEnvelope) {
	data, err := json.Marshal(env)
	if err != nil {
		return
	}

	h.mu.RLock()
	room, exists := h.battleRooms[env.BattleID]
	if !exists {
		h.mu.RUnlock()
		return
	}

	for _, client := range room {
		select {
		case client.send <- data:
		default:
			// Disconnect slow consumers through the normal unregister path.
			_ = client.conn.Close()
		}
	}
	h.mu.RUnlock()
}

func (h *Hub) subscribeRedisEvents(ctx context.Context) {
	pubsub := h.redisClient.PSubscribe(ctx, "battle:events:*", battleCommandsChannel, battleRepliesPrefix+h.instanceID)
	defer pubsub.Close()

	// Do not publish a request before its reply subscription is established.
	for {
		if message, err := pubsub.Receive(ctx); err == nil {
			if subscription, ok := message.(*goredis.Subscription); ok && subscription.Count >= 3 {
				break
			}
			continue
		} else {
			log.Printf("Battle Redis subscription failed: %v", err)
		}
		select {
		case <-ctx.Done():
			return
		case <-time.After(time.Second):
		}
	}
	close(h.redisReady)
	ch := pubsub.Channel()
	for {
		select {
		case <-ctx.Done():
			return
		case msg, ok := <-ch:
			if !ok {
				return
			}
			switch msg.Channel {
			case battleCommandsChannel:
				go h.handleRemoteBattleCommand(ctx, []byte(msg.Payload))
			case battleRepliesPrefix + h.instanceID:
				h.handleBattleCommandReply([]byte(msg.Payload))
			default:
				var env EventEnvelope
				if json.Unmarshal([]byte(msg.Payload), &env) == nil && env.SourceID != h.instanceID {
					h.dispatchToLocalRoom(env)
				}
			}
		}
	}
}

func (h *Hub) JoinBattleRoom(userID, battleID uuid.UUID) {
	h.mu.Lock()
	defer h.mu.Unlock()

	client, exists := h.clients[userID]
	if !exists {
		return
	}
	h.leaveBattleRoom(client)
	client.battleID = &battleID

	if _, ok := h.battleRooms[battleID]; !ok {
		h.battleRooms[battleID] = make(map[uuid.UUID]*Client)
	}
	h.battleRooms[battleID][userID] = client
	log.Printf("User %s joined WebSocket battle room %s", userID, battleID)
}

// SendToUser delivers a direct WS message to a single connected user.
func (h *Hub) SendToUser(userID uuid.UUID, eventType string, payload interface{}) {
	env := EventEnvelope{
		EventID:   uuid.New().String(),
		EventType: eventType,
		Payload:   payload,
	}

	data, err := json.Marshal(env)
	if err != nil {
		return
	}

	h.mu.RLock()
	client, ok := h.clients[userID]
	h.mu.RUnlock()

	if !ok {
		return
	}

	select {
	case client.send <- data:
	default:
	}
}

// removeClient preserves a replacement connection when an older socket closes.
func (h *Hub) removeClient(client *Client) {
	h.mu.Lock()
	defer h.mu.Unlock()
	if h.clients[client.userID] == client {
		delete(h.clients, client.userID)
	}
	h.leaveBattleRoom(client)
	close(client.send)
}

// leaveBattleRoom must be called with h.mu held.
func (h *Hub) leaveBattleRoom(client *Client) {
	if client.battleID != nil {
		room := h.battleRooms[*client.battleID]
		if room[client.userID] == client {
			delete(room, client.userID)
			if len(room) == 0 {
				delete(h.battleRooms, *client.battleID)
			}
		}
	}
	client.battleID = nil
}

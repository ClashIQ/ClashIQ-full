package websocket

import (
	"github.com/google/uuid"
	"testing"
)

func TestOldDisconnectPreservesReplacement(t *testing.T) {
	h := NewHub(nil)
	userID, battleID := uuid.New(), uuid.New()
	old := &Client{userID: userID, battleID: &battleID, send: make(chan []byte, 1)}
	current := &Client{userID: userID, battleID: &battleID, send: make(chan []byte, 1)}
	h.clients[userID] = current
	h.battleRooms[battleID] = map[uuid.UUID]*Client{userID: current}
	h.removeClient(old)
	if h.clients[userID] != current || h.battleRooms[battleID][userID] != current {
		t.Fatal("disconnect removed the replacement connection")
	}
	h.dispatchToLocalRoom(EventEnvelope{BattleID: battleID, EventType: "question_received"})
	select {
	case <-current.send:
	default:
		t.Fatal("replacement did not receive the question")
	}
}

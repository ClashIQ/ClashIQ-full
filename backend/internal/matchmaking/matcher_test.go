package matchmaking

import (
	"testing"
	"time"

	"github.com/google/uuid"
)

func TestClosestOpponentAtLiveDeadline(t *testing.T) {
	players := []QueueMember{
		{UserID: uuid.New(), Rating: 1200},
		{UserID: uuid.New(), Rating: 1950},
		{UserID: uuid.New(), Rating: 1680},
	}
	used := make([]bool, len(players))
	if got := closestOpponent(players, used, 0, 10*time.Second-time.Millisecond); got != -1 {
		t.Fatalf("matched a distant opponent before the deadline: %d", got)
	}
	if got := closestOpponent(players, used, 0, 10*time.Second); got != 2 {
		t.Fatalf("expected nearest available live player at the deadline, got %d", got)
	}
	used[2] = true
	if got := closestOpponent(players, used, 0, 10*time.Second); got != 1 {
		t.Fatalf("expected remaining live player, got %d", got)
	}
}

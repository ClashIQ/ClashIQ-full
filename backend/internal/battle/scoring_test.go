package battle

import (
	"testing"
)

func TestCalculateSpeedBonus(t *testing.T) {
	// If incorrect, speed bonus is 0
	if bonus := CalculateSpeedBonus(false, 1000, 30); bonus != 0 {
		t.Errorf("Expected 0 bonus for incorrect answer, got %f", bonus)
	}

	// If answered in 0 ms, bonus is max 50
	bonus := CalculateSpeedBonus(true, 0, 30)
	if bonus != 50.0 {
		t.Errorf("Expected 50.0 bonus for instant answer, got %f", bonus)
	}

	// If answered halfway (15s out of 30s), bonus should be 25
	halfBonus := CalculateSpeedBonus(true, 15000, 30)
	if halfBonus != 25.0 {
		t.Errorf("Expected 25.0 bonus for halfway answer, got %f", halfBonus)
	}

	// If answered at or after deadline, bonus should be 0
	lateBonus := CalculateSpeedBonus(true, 30000, 30)
	if lateBonus != 0.0 {
		t.Errorf("Expected 0.0 bonus for answer at deadline, got %f", lateBonus)
	}
}

func TestDetermineWinnerTieBreakers(t *testing.T) {
	// Rule 1: Highest total score wins
	winner := DetermineWinner(450.0, 420.0, 4, 4, 10000, 9000)
	if winner != 1 {
		t.Errorf("Expected P1 to win on score, got %d", winner)
	}

	// Rule 2: If scores tied, player with more correct answers wins
	winner = DetermineWinner(400.0, 400.0, 4, 3, 12000, 10000)
	if winner != 1 {
		t.Errorf("Expected P1 to win on correct count, got %d", winner)
	}

	// Rule 3: If scores and correct count tied, player with lowest total response time wins
	winner = DetermineWinner(400.0, 400.0, 4, 4, 8000, 11000)
	if winner != 1 {
		t.Errorf("Expected P1 to win on faster response time, got %d", winner)
	}

	// Rule 4: Absolute Draw
	winner = DetermineWinner(400.0, 400.0, 4, 4, 8000, 8000)
	if winner != 0 {
		t.Errorf("Expected Draw (0), got %d", winner)
	}
}

func TestCalculateEloRatings(t *testing.T) {
	for _, tc := range []struct {
		name             string
		one, two         int
		score            float64
		bot              bool
		wantOne, wantTwo int
	}{
		{"equal win", 1200, 1200, 1, false, 16, -16},
		{"equal draw", 1200, 1200, 0.5, false, 0, 0},
		{"upset", 1000, 1400, 1, false, 29, -29},
		{"favored win", 1400, 1000, 1, false, 3, -3},
		{"underdog draw", 1000, 1400, 0.5, false, 13, -13},
		{"loss at floor", 100, 100, 0, false, 0, 16},
		{"partial loss at floor", 103, 103, 0, false, -3, 16},
		{"bot win", 1200, 1200, 1, true, 8, -8},
		{"bot loss", 1200, 1200, 0, true, -8, 8},
	} {
		t.Run(tc.name, func(t *testing.T) {
			got := CalculateEloRatings(tc.one, tc.two, tc.score, tc.bot)
			if got.P1RatingChange != tc.wantOne || got.P2RatingChange != tc.wantTwo ||
				got.P1NewRating != tc.one+tc.wantOne || got.P2NewRating != tc.two+tc.wantTwo {
				t.Fatalf("unexpected rating settlement: %+v", got)
			}
		})
	}
}

func TestBotProfileNearPlayerRating(t *testing.T) {
	for _, rating := range []int{100, 1200, 2400} {
		for range 20 {
			bot := newBotOpponent(rating)
			if bot.Name == "" || bot.Name == "ClashIQ Bot" ||
				bot.Rating < max(MinRating, rating-150) || bot.Rating > rating+150 {
				t.Fatalf("invalid opponent for rating %d: %+v", rating, bot)
			}
		}
	}
}

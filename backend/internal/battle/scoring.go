package battle

import (
	"math"
)

const (
	BaseCorrectScore = 100.0
	MaxSpeedBonus    = 50.0
	MinRating        = 100
)

// CalculateSpeedBonus awards up to 50 extra points for fast, accurate answers.
func CalculateSpeedBonus(isCorrect bool, responseTimeMS int, durationSeconds int) float64 {
	if !isCorrect || responseTimeMS < 0 || durationSeconds <= 0 {
		return 0.0
	}

	totalDurationMS := float64(durationSeconds * 1000)
	timeFraction := float64(responseTimeMS) / totalDurationMS
	if timeFraction >= 1.0 {
		return 0.0
	}

	bonus := MaxSpeedBonus * (1.0 - timeFraction)
	return math.Round(bonus*100) / 100 // Round to 2 decimal places
}

// CalculateEloRatings uses 1 for a win, 0.5 for a draw and 0 for a loss.
// Simulated opponents carry half the weight of a head-to-head result.
func CalculateEloRatings(ratingA, ratingB int, scoreA float64, botMatch bool) BattleRatings {
	k := 32.0
	if botMatch {
		k = 16
	}
	expectedA := 1.0 / (1.0 + math.Pow(10, float64(ratingB-ratingA)/400.0))
	change := int(math.Round(k * (scoreA - expectedA)))
	newA := max(MinRating, ratingA+change)
	newB := max(MinRating, ratingB-change)
	return BattleRatings{
		P1RatingChange: newA - ratingA, P1NewRating: newA,
		P2RatingChange: newB - ratingB, P2NewRating: newB,
	}
}

// DetermineWinner applies the 4-tier tie-breaking rules.
// Returns: winner (1 = P1, 2 = P2, 0 = Draw).
func DetermineWinner(p1Score, p2Score float64, p1Correct, p2Correct int, p1TotalTimeMS, p2TotalTimeMS int) int {
	// Rule 1: Highest total score
	if p1Score > p2Score {
		return 1
	}
	if p2Score > p1Score {
		return 2
	}

	// Rule 2: Most correct answers
	if p1Correct > p2Correct {
		return 1
	}
	if p2Correct > p1Correct {
		return 2
	}

	// Rule 3: Lowest total response time
	if p1TotalTimeMS < p2TotalTimeMS {
		return 1
	}
	if p2TotalTimeMS < p1TotalTimeMS {
		return 2
	}

	// Rule 4: Absolute Draw
	return 0
}

package battle

import (
	"math/rand"

	"github.com/google/uuid"
)

// BotUserID backs simulated participants without creating a user for each match.
var BotUserID = uuid.MustParse("00000000-0000-0000-0000-000000000001")

type BotOpponent struct {
	Name   string `json:"name"`
	Rating int    `json:"rating"`
}

// BattleConfig is a snapshot used by matchmaking, rematches and battle history.
type BattleConfig struct {
	P1Rating int            `json:"p1_rating"`
	P2Rating int            `json:"p2_rating"`
	Bot      *BotOpponent   `json:"bot,omitempty"`
	Ratings  *BattleRatings `json:"ratings,omitempty"`
}

func newBotOpponent(playerRating int) *BotOpponent {
	first := [...]string{"Aditi", "Arjun", "Diya", "Ishan", "Kavya", "Meera", "Nikhil", "Riya", "Tanvi", "Vihaan", "Zara", "Dev"}
	last := [...]string{"Bose", "Kapoor", "Khan", "Mehta", "Nair", "Patel", "Rao", "Roy", "Sen", "Shah", "Singh", "Verma"}
	low := max(MinRating, playerRating-150)
	high := max(low, playerRating+150)
	return &BotOpponent{
		Name:   first[rand.Intn(len(first))] + " " + last[rand.Intn(len(last))],
		Rating: low + rand.Intn(high-low+1),
	}
}

func botAccuracy(rating int) float64 {
	return max(0.35, min(0.85, 0.60+float64(rating-1200)/2000))
}

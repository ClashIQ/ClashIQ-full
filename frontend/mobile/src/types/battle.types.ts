export type BattleMode = 'quick' | 'classic';

export type BattleType = 'matchmaking' | 'friend';

export interface BattlePlayer {
  id: string;
  name: string;
  avatarInitials: string;
  rating: number;
  isHost?: boolean;
  isReady?: boolean;
}

export interface BattleQuestionOption {
  id: string;
  label: string; // 'A' | 'B' | 'C' | 'D'
  text: string;
  isCorrect: boolean;
}

export interface BattleQuestion {
  id: string;
  questionNumber: number;
  text: string;
  subject: string;
  topic: string;
  timeLimitSeconds: number;
  options: BattleQuestionOption[];
  explanation: string;
}

export interface RoundAnswer {
  questionId: string;
  selectedOptionId: string | null;
  isCorrect: boolean;
  timeSpentSeconds: number;
}

export interface BattleSessionResult {
  winner: 'player' | 'opponent' | 'draw';
  playerScore: number;
  opponentScore: number;
  playerCorrectAnswers: number;
  opponentCorrectAnswers: number;
  playerAvgSpeedSeconds: number;
  opponentAvgSpeedSeconds: number;
  xpEarned: number;
  ratingChange: number;
  newRating: number;
  rewardsSaved?: boolean;
}

export interface FriendChallengeData {
  code: string;
  mode: BattleMode;
  examId: string;
  examName: string;
  host: BattlePlayer;
  opponent?: BattlePlayer;
  status: 'waiting' | 'ready' | 'expired';
}


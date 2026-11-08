/**
 * ExamArena — Authoritative API Contract Types
 * Matches Go backend endpoints at `/api/v1`
 */

// 1. Auth Types
export interface RegisterRequest {
  name: string;
  email: string;
  password: string;
  preferred_language?: string;
  preferredLanguage?: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RefreshRequest {
  refreshToken?: string;
  refresh_token?: string;
}

export interface RefreshResponse {
  accessToken: string;
  refreshToken: string;
  access_token?: string;
  refresh_token?: string;
}

export interface AuthResponse {
  user: UserProfile;
  accessToken: string;
  refreshToken: string;
  access_token?: string;
  refresh_token?: string;
  token?: string;
}

// 2. User Types
export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: 'student' | 'admin' | string;
  xp: number;
  level: number;
  rating: number; // Elo rating for the active exam
  activeExamId: string | null;
  active_exam_id?: string | null;
  activeExamName?: string;
  active_exam_name?: string;
  isActive: boolean;
  is_active?: boolean;
  avatarUrl: string | null;
  avatar_url?: string | null;
  language?: string;
  preferred_language?: string;
  createdAt: string;
  created_at?: string;
}

export interface UpdateProfileRequest {
  name?: string;
  avatarUrl?: string;
  avatar_url?: string;
  language?: string;
  preferred_language?: string;
}

export interface SwitchActiveExamRequest {
  examId?: string;
  exam_id?: string;
}

export interface SwitchActiveExamResponse {
  success: boolean;
  user: UserProfile;
  activeExamId: string;
  newEloRating: number;
}

// 3. Exam Types
export interface ExamCategoryDto {
  id: string;
  name: string;
  slug: string;
  iconUrl?: string | null;
}

export interface ExamDto {
  id: string;
  categoryId: string;
  name: string;
  slug: string;
  code?: string;
  description: string;
  languages: string[];
  isActive: boolean;
  subjects?: ExamSubjectDto[];
  createdAt: string;
}

export interface ExamSubjectDto {
  id: string;
  examId: string;
  name: string;
  slug: string;
  questionCount?: number;
}

export interface ExamSectionDto {
  id: string;
  examId: string;
  name: string;
  orderIndex: number;
}

// 4. Solo Practice Types
export interface PracticeStartRequest {
  examId?: string;
  exam_id?: string;
  questionCount?: number;
  question_count?: number;
  subjectId?: string;
  subject_id?: string;
  topicId?: string;
  topic_id?: string;
  difficulty?: 'EASY' | 'MEDIUM' | 'HARD' | 'easy' | 'medium' | 'hard';
}

export interface PracticeSessionDto {
  sessionId: string;
  session_id?: string;
  examId: string;
  exam_id?: string;
  totalQuestions: number;
  total_questions?: number;
  currentQuestionIndex: number;
  current_question_index?: number;
}

export interface PracticeQuestionDto {
  id: string;
  question_id?: string;
  questionNumber: number;
  question_number?: number;
  text: string;
  question_text?: string;
  subject: string;
  topic: string;
  difficulty: 'EASY' | 'MEDIUM' | 'HARD' | 'easy' | 'medium' | 'hard' | string;
  options: {
    id: string;
    label: string; // 'A' | 'B' | 'C' | 'D'
    option_label?: string;
    text: string;
    option_text?: string;
  }[];
}

export interface PracticeAnswerRequest {
  questionId?: string;
  question_id?: string;
  optionId?: string;
  selected_option_id?: string;
  timeSpentMs?: number;
  response_time_ms?: number;
}

export interface PracticeAnswerResponse {
  isCorrect: boolean;
  is_correct?: boolean;
  correctOptionId: string;
  correct_option_id?: string;
  explanation: string;
  currentAccuracyPercentage?: number;
}

export interface PracticeCompleteResponse {
  sessionId: string;
  totalQuestions: number;
  correctCount: number;
  incorrectCount: number;
  accuracyPercentage: number;
  xpEarned: number;
}

// 5. Matchmaking & Friend Challenge Types
export interface MatchmakingJoinRequest {
  game_mode?: 'QUICK_DUEL' | 'CLASSIC_DUEL' | string;
  mode?: 'quick' | 'classic' | string;
  examId?: string;
  exam_id?: string;
}

export interface MatchmakingJoinResponse {
  ticketId: string;
  status: 'queued' | 'matched' | string;
  battleId?: string;
  battle_id?: string;
  wsUrl?: string;
  ws_url?: string;
}

export interface MatchmakingStatusResponse {
  status: 'queued' | 'matched' | 'expired' | string;
  battleId?: string;
  battle_id?: string;
  wsUrl?: string;
  ws_url?: string;
}

export interface CreateChallengeRequest {
  game_mode?: 'QUICK_DUEL' | 'CLASSIC_DUEL' | string;
  mode?: 'quick' | 'classic' | string;
  examId?: string;
  exam_id?: string;
}

export interface CreateChallengeResponse {
  code?: string;
  invite_code?: string;
  examId?: string;
  exam_id?: string;
  mode?: 'quick' | 'classic' | string;
  hostId?: string;
}

export interface JoinChallengeRequest {
  invite_code?: string;
  code?: string;
}

export interface JoinChallengeResponse {
  battleId: string;
  battle_id?: string;
  wsUrl: string;
  ws_url?: string;
  examId: string;
  exam_id?: string;
  mode: 'quick' | 'classic' | string;
  host: UserProfile;
}

// 6. Battles & History Types
export interface BattleDto {
  id: string;
  examId: string;
  mode: 'quick' | 'classic';
  player1: UserProfile;
  player2: UserProfile;
  status: 'pending' | 'active' | 'completed';
  winnerId?: string | null;
  createdAt: string;
}

export interface BattleHistoryItemDto {
  id: string;
  examId: string;
  mode: 'quick' | 'classic';
  opponent: {
    id: string;
    name: string;
    avatarUrl?: string | null;
    rating: number;
  };
  userScore: number;
  opponentScore: number;
  isWinner: boolean;
  isDraw: boolean;
  ratingChange: number;
  xpEarned: number;
  playedAt: string;
}

// 7. WebSocket Frames
export type WSClientAction = 'join_battle' | 'player_ready' | 'submit_answer';
export type WSServerEvent =
  | 'battle_started'
  | 'question_received'
  | 'opponent_progress'
  | 'question_result'
  | 'battle_completed'
  | 'opponent_disconnected';

export interface WSFrame<T = any> {
  type: string;
  payload: T;
}

export interface WSQuestionPayload {
  questionId: string;
  questionIndex: number;
  totalQuestions: number;
  text: string;
  subject: string;
  topic: string;
  serverDeadlineEpochMs: number; // Monotonic authoritative server deadline
  options: {
    id: string;
    label: string;
    text: string;
  }[];
}

export interface WSOpponentProgressPayload {
  opponentId: string;
  answered: boolean;
  timeSpentMs?: number;
}

export interface WSQuestionResultPayload {
  questionId: string;
  isCorrect: boolean;
  correctOptionId: string;
  explanation: string;
  speedBonus: number; // +0 ... +50
  userScore: number;
  opponentScore: number;
  opponentWasCorrect: boolean;
}

export interface WSBattleCompletedPayload {
  battleId: string;
  winnerId: string | null; // null if draw
  userScore: number;
  opponentScore: number;
  ratingChange: number;
  newRating: number;
  xpEarned: number;
}

// 8. Leaderboard & Analytics Types
export interface LeaderboardEntryDto {
  rank: number;
  userId: string;
  user: {
    id: string;
    name: string;
    avatarUrl?: string | null;
  };
  xp: number;
  rating: number;
  battlesPlayed: number;
  winRate: number;
}

export interface UserAnalyticsDto {
  totalBattles: number;
  winRate: number;
  overallAccuracy: number;
  averageResponseTimeSeconds: number;
}

export interface TopicAnalyticsDto {
  topicId: string;
  topicName: string;
  subjectName: string;
  totalQuestions: number;
  correctCount: number;
  accuracyPercentage: number;
  is_weak_topic: boolean; // true if accuracy < 50%
}


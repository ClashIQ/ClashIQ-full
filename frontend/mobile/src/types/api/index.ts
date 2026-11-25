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

export interface SendOtpRequest {
  email: string;
}

export interface SendOtpResponse {
  message: string;
  email: string;
  dev_otp?: string;
}

export interface VerifyOtpRequest {
  email: string;
  otp: string;
}

export interface VerifyOtpResponse {
  message: string;
  is_email_verified: boolean;
  isEmailVerified?: boolean;
}

export interface GoogleAuthRequest {
  id_token: string;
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
  expires_in?: number;
}

export interface AuthResponse {
  user: UserProfile;
  accessToken: string;
  refreshToken: string;
  access_token?: string;
  refresh_token?: string;
  expires_in?: number;
  message?: string;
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
  isEmailVerified: boolean;
  is_email_verified: boolean;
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
  topics?: { id: string; name: string }[];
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
  game_mode: 'QUICK_DUEL' | 'CLASSIC_DUEL' | string;
  mode?: string;
  examId?: string;
  exam_id?: string;
}

export interface MatchmakingJoinResponse extends Pick<MatchmakingStatusResponse, 'opponent_id' | 'opponent_name' | 'opponent_rating'> {
  ticket_id: string;
  exam_id?: string;
  game_mode?: string;
  current_rating?: number;
  status: string;
  estimated_wait_seconds?: number;
  ticketId?: string;
  battle_id?: string;
  battleId?: string;
  wsUrl?: string;
  ws_url?: string;
}

export interface MatchmakingStatusResponse {
  status: 'QUEUED' | 'MATCHED' | 'EXPIRED' | string;
  battle_id?: string;
  battleId?: string;
  opponent_id?: string;
  opponentId?: string;
  opponent_name?: string;
  opponentName?: string;
  opponent_rating?: number;
  opponentRating?: number;
  wsUrl?: string;
  ws_url?: string;
}

export interface CreateChallengeRequest {
  game_mode: 'QUICK_DUEL' | 'CLASSIC_DUEL' | string;
  mode?: 'quick' | 'classic' | string;
  examId?: string;
  exam_id?: string;
}

export interface CreateChallengeResponse {
  challenge_id: string;
  invite_code: string;
  exam_id?: string;
  game_mode?: string;
  expires_at?: string;
  code?: string;
  examId?: string;
  mode?: 'quick' | 'classic' | string;
  hostId?: string;
}

export interface ChallengeStatusResponse {
  id: string;
  status: 'PENDING' | 'ACCEPTED' | 'EXPIRED' | string;
  invite_code: string;
  battle_id?: string;
  challenged_id?: string;
}

export interface JoinChallengeRequest {
  invite_code: string;
  code?: string;
}

export interface JoinChallengeResponse {
  status: 'MATCHED' | string;
  battle_id: string;
  battleId?: string;
  wsUrl?: string;
  ws_url?: string;
  examId?: string;
  exam_id?: string;
  mode?: 'quick' | 'classic' | string;
  host?: UserProfile;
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
export type WSClientAction = 'join_battle' | 'player_ready' | 'submit_answer' | 'sync_battle';
export type WSServerEvent =
  | 'joined_battle'
  | 'battle_state'
  | 'answer_acknowledged'
  | 'answer_rejected'
  | 'battle_starting'
  | 'battle_started'
  | 'question_received'
  | 'opponent_progress'
  | 'question_result'
  | 'battle_completed'
  | 'opponent_disconnected'
  | 'rematch_requested'
  | 'rematch_accepted'
  | 'rematch_declined';

export interface WSRematchRequestedPayload {
  event_type?: string;
  battle_id: string;
  requester_id: string;
}

export interface WSRematchAcceptedPayload {
  event_type?: string;
  old_battle_id?: string;
  new_battle_id: string;
  battle_id?: string;
  exam_id?: string;
  game_mode?: string;
}

export interface WSRematchDeclinedPayload {
  event_type?: string;
  battle_id: string;
  declined_by: string;
}

export interface WSFrame<T = any> {
  type?: string;
  event_type?: string;
  payload?: T;
  [key: string]: any;
}

export interface WSBattleStartingPayload {
  event_type?: string;
  battle_id: string;
  countdown_seconds: number;
  total_questions: number;
}

export interface WSQuestionPayload {
  event_type?: string;
  battle_id?: string;
  id: string;
  question_id?: string;
  questionId?: string;
  question_text: string;
  text?: string;
  question_type?: string;
  sequence_number: number;
  questionIndex?: number;
  duration_seconds: number;
  marks?: number;
  options: {
    id: string;
    option_label?: string;
    label?: string;
    option_text?: string;
    text?: string;
  }[];
  deadline: string;
  serverDeadlineEpochMs?: number;
}

export interface WSOpponentProgressPayload {
  event_type?: string;
  battle_id: string;
  opponent_answered: boolean;
  question_id?: string;
  opponent_id: string;
  answered?: boolean;
  opponentId?: string;
  timeSpentMs?: number;
}

export interface PlayerRoundResult {
  user_id: string;
  selected_option: string;
  is_correct: boolean;
  response_time_ms: number;
  score_awarded: number;
  speed_bonus: number;
  total_score: number;
}

export interface WSQuestionResultPayload {
  event_type?: string;
  battle_id?: string;
  sequence_number: number;
  question_id: string;
  correct_option_id: string;
  explanation: string;
  p1_result: PlayerRoundResult;
  p2_result: PlayerRoundResult;
  // Normalized fallbacks
  questionId?: string;
  isCorrect?: boolean;
  correctOptionId?: string;
  speedBonus?: number;
  userScore?: number;
  opponentScore?: number;
  opponentWasCorrect?: boolean;
}

export interface WSPlayerBattleState {
  battle_id: string;
  question?: WSQuestionPayload;
  selected_option_id?: string;
  opponent_answered: boolean;
  result?: WSQuestionResultPayload;
  completed?: WSBattleCompletedPayload;
}

export interface WSBattleCompletedPayload {
  p1_user_id: string;
  p2_user_id: string;
  p1_correct_count: number;
  p2_correct_count: number;
  p1_avg_seconds: number;
  p2_avg_seconds: number;
  event_type?: string;
  battle_id: string;
  winner_id: string | null;
  is_draw: boolean;
  p1_final_score: number;
  p2_final_score: number;
  p1_rating_change: number;
  p2_rating_change: number;
  p1_new_rating: number;
  p2_new_rating: number;
  rewards_saved?: boolean;
  p1_xp_earned?: number;
  p2_xp_earned?: number;
  xp_earned: number;
  // Normalized fallbacks
  battleId?: string;
  winnerId?: string | null;
  userScore?: number;
  opponentScore?: number;
  ratingChange?: number;
  newRating?: number;
  xpEarned?: number;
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
  wins?: number;
  losses?: number;
  draws?: number;
  totalXpEarned?: number;
  currentLevel?: number;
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


/**
 * Student Dashboard Domain Types
 * Based on docs/PROJECT_ARCHITECTURE.md & docs/DESIGN_SYSTEM.md
 */

export interface StudentProfile {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  initials: string;
  title: string;
  level: number;
  currentXp: number;
  nextLevelXp: number;
  activeExamId: string;
  activeExamName: string;
  activeExamCategory: string;
  targetDaysRemaining: number;
}

export interface StudentStats {
  rating: number;
  tier: string;
  totalBattles: number;
  wins: number;
  losses: number;
  winRate: number; // e.g. 68.2 (%)
  accuracy: number; // e.g. 78.4 (%)
  streak: number;
  weeklyXp: number;
}

export type BattleMode = 'quick' | 'classic';

export interface BattleModeOption {
  id: BattleMode;
  title: string;
  subtitle: string;
  questionCount: number;
  timePerQuestionSeconds: number;
  xpReward: number;
  ratingImpact: string;
  badge: string;
  accentColor: string;
  description: string;
}

export interface PracticeSubject {
  id: string;
  name: string;
  questionCount: number;
  masteryPercentage: number;
  icon: string;
}

export interface LeaderboardRankItem {
  rank: number;
  userId: string;
  name: string;
  initials: string;
  avatarUrl?: string;
  rating: number;
  xp: number;
  winRate: number;
  isCurrentUser: boolean;
}

export interface ExamOption {
  id: string;
  name: string;
  category: string;
  subjectsCount: number;
  estimatedAspirants: string;
}


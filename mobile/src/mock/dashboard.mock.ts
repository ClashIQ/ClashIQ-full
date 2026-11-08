import type {
  StudentProfile,
  StudentStats,
  BattleModeOption,
  PracticeSubject,
  LeaderboardRankItem,
  ExamOption,
} from '@/types/dashboard.types';
import { Colors } from '@/constants/theme';

export const mockStudentProfile: StudentProfile = {
  id: 'u-101',
  name: 'Ravi Kumar',
  email: 'ravi.kumar@example.com',
  avatarUrl: null,
  initials: 'RK',
  title: 'Tier-1 Aspirant',
  level: 14,
  currentXp: 3450,
  nextLevelXp: 5000,
  activeExamId: 'exam-cgl',
  activeExamName: 'SSC CGL (Tier 1 & Tier 2)',
  activeExamCategory: 'Staff Selection Commission',
  targetDaysRemaining: 48,
};

export const mockStudentStats: StudentStats = {
  rating: 1420,
  tier: 'Gold II',
  totalBattles: 86,
  wins: 59,
  losses: 27,
  winRate: 68.6,
  accuracy: 78.4,
  streak: 4,
  weeklyXp: 980,
};

export const mockBattleModes: BattleModeOption[] = [
  {
    id: 'quick',
    title: 'Quick Duel',
    subtitle: 'Lightning Battle',
    questionCount: 5,
    timePerQuestionSeconds: 20,
    xpReward: 50,
    ratingImpact: '±15 Rating',
    badge: 'POPULAR',
    accentColor: Colors.accent.blue,
    description: '5 rapid-fire questions across active exam syllabus. Perfect for a quick warm-up.',
  },
  {
    id: 'classic',
    title: 'Classic Duel',
    subtitle: 'Full Competitive',
    questionCount: 10,
    timePerQuestionSeconds: 25,
    xpReward: 120,
    ratingImpact: '±30 Rating',
    badge: 'RANKED',
    accentColor: Colors.accent.purple,
    description: '10 rigorous questions testing depth and endurance with higher rating stakes.',
  },
];

export const mockPracticeSubjects: PracticeSubject[] = [
  {
    id: 'sub-quant',
    name: 'Quantitative Aptitude',
    questionCount: 420,
    masteryPercentage: 74,
    icon: 'calculator-outline',
  },
  {
    id: 'sub-reasoning',
    name: 'General Intelligence & Reasoning',
    questionCount: 380,
    masteryPercentage: 82,
    icon: 'bulb-outline',
  },
  {
    id: 'sub-english',
    name: 'English Comprehension',
    questionCount: 310,
    masteryPercentage: 65,
    icon: 'book-outline',
  },
  {
    id: 'sub-ga',
    name: 'General Awareness & Current Affairs',
    questionCount: 500,
    masteryPercentage: 58,
    icon: 'globe-outline',
  },
];

export const mockLeaderboardPreview: LeaderboardRankItem[] = [
  {
    rank: 1,
    userId: 'u-501',
    name: 'Priya Sharma',
    initials: 'PS',
    rating: 2140,
    xp: 14200,
    winRate: 84.2,
    isCurrentUser: false,
  },
  {
    rank: 2,
    userId: 'u-502',
    name: 'Amit Verma',
    initials: 'AV',
    rating: 1980,
    xp: 11800,
    winRate: 79.5,
    isCurrentUser: false,
  },
  {
    rank: 3,
    userId: 'u-503',
    name: 'Sneha Patil',
    initials: 'SP',
    rating: 1920,
    xp: 10950,
    winRate: 76.0,
    isCurrentUser: false,
  },
  {
    rank: 42,
    userId: 'u-101',
    name: 'Ravi Kumar (You)',
    initials: 'RK',
    rating: 1420,
    xp: 3450,
    winRate: 68.6,
    isCurrentUser: true,
  },
];

export const mockAvailableExams: ExamOption[] = [
  {
    id: 'exam-cgl',
    name: 'SSC CGL (Combined Graduate Level)',
    category: 'SSC',
    subjectsCount: 4,
    estimatedAspirants: '2.8M Aspirants',
  },
  {
    id: 'exam-chsl',
    name: 'SSC CHSL (10+2 Level)',
    category: 'SSC',
    subjectsCount: 4,
    estimatedAspirants: '1.9M Aspirants',
  },
  {
    id: 'exam-ntpc',
    name: 'RRB NTPC (Non-Technical Popular Categories)',
    category: 'Railway',
    subjectsCount: 3,
    estimatedAspirants: '3.4M Aspirants',
  },
  {
    id: 'exam-rrb-gd',
    name: 'RRB Group D',
    category: 'Railway',
    subjectsCount: 4,
    estimatedAspirants: '2.1M Aspirants',
  },
  {
    id: 'exam-ibps-po',
    name: 'IBPS PO (Probationary Officers)',
    category: 'Banking',
    subjectsCount: 5,
    estimatedAspirants: '1.1M Aspirants',
  },
  {
    id: 'exam-sbi-clerk',
    name: 'SBI Clerk (Junior Associates)',
    category: 'Banking',
    subjectsCount: 4,
    estimatedAspirants: '1.5M Aspirants',
  },
  {
    id: 'exam-karnataka-psc',
    name: 'Karnataka State PSC (KPSC KAS)',
    category: 'State PSC',
    subjectsCount: 4,
    estimatedAspirants: '450K Aspirants',
  },
];


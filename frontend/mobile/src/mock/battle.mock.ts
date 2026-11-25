import type {
  BattlePlayer,
  BattleQuestion,
  BattleMode,
  FriendChallengeData,
} from '@/types/battle.types';

export const MOCK_CURRENT_USER: BattlePlayer = {
  id: 'u-current',
  name: 'Ravi Kumar',
  avatarInitials: 'RK',
  rating: 1420,
};

export const MOCK_OPPONENTS_POOL: BattlePlayer[] = [
  {
    id: 'u-opp-1',
    name: 'Amit Verma',
    avatarInitials: 'AV',
    rating: 1410,
  },
  {
    id: 'u-opp-2',
    name: 'Priya Sharma',
    avatarInitials: 'PS',
    rating: 1435,
  },
  {
    id: 'u-opp-3',
    name: 'Rahul Singh',
    avatarInitials: 'RS',
    rating: 1395,
  },
  {
    id: 'u-opp-4',
    name: 'Sneha Patel',
    avatarInitials: 'SP',
    rating: 1440,
  },
];

export function getRandomOpponent(playerRating: number): BattlePlayer {
  const index = Math.floor(Math.random() * MOCK_OPPONENTS_POOL.length);
  const low = Math.max(100, playerRating - 150);
  const rating = low + Math.floor(Math.random() * (playerRating + 150 - low + 1));
  return { ...MOCK_OPPONENTS_POOL[index], rating };
}

export const MOCK_BATTLE_QUESTIONS: BattleQuestion[] = [
  {
    id: 'bq1',
    questionNumber: 1,
    text: 'Select the number that can replace the question mark (?) in the analogy: 7 : 50 :: 9 : ?',
    subject: 'Reasoning',
    topic: 'Number Analogy',
    timeLimitSeconds: 15,
    options: [
      { id: 'opt-1', label: 'A', text: '72', isCorrect: false },
      { id: 'opt-2', label: 'B', text: '80', isCorrect: false },
      { id: 'opt-3', label: 'C', text: '82', isCorrect: true },
      { id: 'opt-4', label: 'D', text: '90', isCorrect: false },
    ],
    explanation: 'Rule is n² + 1: 7² + 1 = 50. Therefore, 9² + 1 = 81 + 1 = 82.',
  },
  {
    id: 'bq2',
    questionNumber: 2,
    text: 'If A : B = 3 : 5 and B : C = 4 : 7, what is the ratio A : C?',
    subject: 'Quantitative Aptitude',
    topic: 'Ratio and Proportion',
    timeLimitSeconds: 15,
    options: [
      { id: 'opt-1', label: 'A', text: '12 : 35', isCorrect: true },
      { id: 'opt-2', label: 'B', text: '3 : 7', isCorrect: false },
      { id: 'opt-3', label: 'C', text: '15 : 28', isCorrect: false },
      { id: 'opt-4', label: 'D', text: '21 : 20', isCorrect: false },
    ],
    explanation: 'Multiply to equalize B: A:B = 12:20, B:C = 20:35, so A:C = 12:35.',
  },
  {
    id: 'bq3',
    questionNumber: 3,
    text: 'In a code language, MANGO is written as NBOHP. How is GRAPE written?',
    subject: 'Reasoning',
    topic: 'Coding-Decoding',
    timeLimitSeconds: 15,
    options: [
      { id: 'opt-1', label: 'A', text: 'HSBQF', isCorrect: true },
      { id: 'opt-2', label: 'B', text: 'HTBQF', isCorrect: false },
      { id: 'opt-3', label: 'C', text: 'FSBQF', isCorrect: false },
      { id: 'opt-4', label: 'D', text: 'HSCQF', isCorrect: false },
    ],
    explanation: 'Each letter is shifted forward by +1. G->H, R->S, A->B, P->Q, E->F.',
  },
  {
    id: 'bq4',
    questionNumber: 4,
    text: 'A train 240 m long passes a pole in 12 seconds. How long to pass a platform 360 m long at the same speed?',
    subject: 'Quantitative Aptitude',
    topic: 'Speed & Distance',
    timeLimitSeconds: 15,
    options: [
      { id: 'opt-1', label: 'A', text: '18 seconds', isCorrect: false },
      { id: 'opt-2', label: 'B', text: '24 seconds', isCorrect: false },
      { id: 'opt-3', label: 'C', text: '30 seconds', isCorrect: true },
      { id: 'opt-4', label: 'D', text: '36 seconds', isCorrect: false },
    ],
    explanation: 'Speed = 240/12 = 20 m/s. Total distance = 240 + 360 = 600m. Time = 600/20 = 30s.',
  },
  {
    id: 'bq5',
    questionNumber: 5,
    text: 'Which Article of the Indian Constitution provides for the adjudication of inter-state water disputes?',
    subject: 'General Awareness',
    topic: 'Indian Polity',
    timeLimitSeconds: 15,
    options: [
      { id: 'opt-1', label: 'A', text: 'Article 260', isCorrect: false },
      { id: 'opt-2', label: 'B', text: 'Article 262', isCorrect: true },
      { id: 'opt-3', label: 'C', text: 'Article 263', isCorrect: false },
      { id: 'opt-4', label: 'D', text: 'Article 280', isCorrect: false },
    ],
    explanation: 'Article 262 empowers Parliament to adjudicate disputes relating to waters of inter-state rivers.',
  },
  {
    id: 'bq6',
    questionNumber: 6,
    text: 'What will come in place of the question mark (?) in the series: 3, 8, 18, 38, 78, ?',
    subject: 'Reasoning',
    topic: 'Number Series',
    timeLimitSeconds: 20,
    options: [
      { id: 'opt-1', label: 'A', text: '156', isCorrect: false },
      { id: 'opt-2', label: 'B', text: '158', isCorrect: true },
      { id: 'opt-3', label: 'C', text: '160', isCorrect: false },
      { id: 'opt-4', label: 'D', text: '154', isCorrect: false },
    ],
    explanation: 'Formula: (n × 2) + 2. 78 × 2 + 2 = 158.',
  },
  {
    id: 'bq7',
    questionNumber: 7,
    text: 'Select the antonym for the word: CANDID',
    subject: 'English Comprehension',
    topic: 'Vocabulary',
    timeLimitSeconds: 20,
    options: [
      { id: 'opt-1', label: 'A', text: 'Honest', isCorrect: false },
      { id: 'opt-2', label: 'B', text: 'Devious', isCorrect: true },
      { id: 'opt-3', label: 'C', text: 'Frank', isCorrect: false },
      { id: 'opt-4', label: 'D', text: 'Blunt', isCorrect: false },
    ],
    explanation: 'Candid means truthful and straightforward; devious means deceitful or underhanded.',
  },
  {
    id: 'bq8',
    questionNumber: 8,
    text: 'If 15 men can complete a project in 20 days, in how many days can 25 men complete the same project?',
    subject: 'Quantitative Aptitude',
    topic: 'Time and Work',
    timeLimitSeconds: 20,
    options: [
      { id: 'opt-1', label: 'A', text: '10 days', isCorrect: false },
      { id: 'opt-2', label: 'B', text: '12 days', isCorrect: true },
      { id: 'opt-3', label: 'C', text: '14 days', isCorrect: false },
      { id: 'opt-4', label: 'D', text: '16 days', isCorrect: false },
    ],
    explanation: 'Total man-days = 15 × 20 = 300. Days required for 25 men = 300 / 25 = 12 days.',
  },
  {
    id: 'bq9',
    questionNumber: 9,
    text: 'Who was the Viceroy of India when the Indian National Congress was founded in 1885?',
    subject: 'General Awareness',
    topic: 'Modern History',
    timeLimitSeconds: 20,
    options: [
      { id: 'opt-1', label: 'A', text: 'Lord Curzon', isCorrect: false },
      { id: 'opt-2', label: 'B', text: 'Lord Ripon', isCorrect: false },
      { id: 'opt-3', label: 'C', text: 'Lord Dufferin', isCorrect: true },
      { id: 'opt-4', label: 'D', text: 'Lord Lytton', isCorrect: false },
    ],
    explanation: 'Lord Dufferin was the Viceroy of India from 1884 to 1888 when INC was founded in Bombay.',
  },
  {
    id: 'bq10',
    questionNumber: 10,
    text: 'Choose the correctly spelled word:',
    subject: 'English Comprehension',
    topic: 'Spelling',
    timeLimitSeconds: 20,
    options: [
      { id: 'opt-1', label: 'A', text: 'Accomodate', isCorrect: false },
      { id: 'opt-2', label: 'B', text: 'Accommodate', isCorrect: true },
      { id: 'opt-3', label: 'C', text: 'Acommodate', isCorrect: false },
      { id: 'opt-4', label: 'D', text: 'Accomodait', isCorrect: false },
    ],
    explanation: 'The correct spelling is "Accommodate" with double c and double m.',
  },
];

export function getBattleQuestions(mode: BattleMode): BattleQuestion[] {
  if (mode === 'quick') {
    return MOCK_BATTLE_QUESTIONS.slice(0, 5);
  }
  return MOCK_BATTLE_QUESTIONS; // 10 questions for classic
}

export function generateChallengeCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let result = '';
  for (let i = 0; i < 6; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

// Registry of known mock challenge codes for testing join validation
export const MOCK_CHALLENGE_REGISTRY: Record<string, FriendChallengeData> = {
  ARENA8: {
    code: 'ARENA8',
    mode: 'quick',
    examId: 'ssc_cgl',
    examName: 'SSC CGL',
    host: {
      id: 'u-friend-1',
      name: 'Vikas Sharma',
      avatarInitials: 'VS',
      rating: 1425,
      isHost: true,
      isReady: false,
    },
    status: 'waiting',
  },
  DUEL55: {
    code: 'DUEL55',
    mode: 'classic',
    examId: 'ssc_cgl',
    examName: 'SSC CGL',
    host: {
      id: 'u-friend-2',
      name: 'Neha Gupta',
      avatarInitials: 'NG',
      rating: 1405,
      isHost: true,
      isReady: false,
    },
    status: 'waiting',
  },
  OLD123: {
    code: 'OLD123',
    mode: 'quick',
    examId: 'ssc_cgl',
    examName: 'SSC CGL',
    host: {
      id: 'u-friend-3',
      name: 'Karan Mehra',
      avatarInitials: 'KM',
      rating: 1380,
      isHost: true,
      isReady: false,
    },
    status: 'expired',
  },
  BANK99: {
    code: 'BANK99',
    mode: 'quick',
    examId: 'ibps_po',
    examName: 'IBPS PO',
    host: {
      id: 'u-friend-4',
      name: 'Suresh Menon',
      avatarInitials: 'SM',
      rating: 1415,
      isHost: true,
      isReady: false,
    },
    status: 'waiting',
  },
};


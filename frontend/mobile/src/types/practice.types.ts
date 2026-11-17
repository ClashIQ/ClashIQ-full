export type DifficultyLevel = 'EASY' | 'MEDIUM' | 'HARD';

export interface QuestionOption {
  id?: string;
  label: string; // 'A' | 'B' | 'C' | 'D'
  text: string;
  is_correct: boolean;
}

export interface Question {
  id: string;
  exam_code: string;
  subject: string;
  topic: string;
  section?: string;
  source_year?: string;
  question_type?: string;
  difficulty: DifficultyLevel;
  question_text: string;
  marks?: number;
  negative_marks?: number;
  options: QuestionOption[];
  explanation: string;
}

export interface PracticeConfig {
  examName: string;
  subject: string;
  topic: string;
  difficulty: DifficultyLevel;
}

export interface UserAnswerRecord {
  questionId: string;
  selectedOptionLabel: string;
  isCorrect: boolean;
}

export interface PracticeSessionResult {
  totalQuestions: number;
  correctAnswers: number;
  incorrectAnswers: number;
  accuracyPercentage: number;
  xpEarned: number;
}


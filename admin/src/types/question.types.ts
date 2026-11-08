export interface QuestionOption {
  id?: string;
  label: string;
  text: string;
  is_correct: boolean;
}

export interface UploadQuestionDTO {
  id?: string;
  exam_code: string;
  subject: string;
  topic: string;
  section: string;
  source_year: string;
  question_type: string;
  difficulty: 'EASY' | 'MEDIUM' | 'HARD' | string;
  question_text: string;
  marks: number;
  negative_marks: number;
  status?: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED' | string;
  options: QuestionOption[];
  explanation: string;
}

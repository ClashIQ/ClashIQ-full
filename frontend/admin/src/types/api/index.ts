/**
 * ExamArena Admin — API Types
 * Matches Go backend endpoints at `/api/v1`
 */

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: 'admin';
}

export interface AdminLoginRequest {
  email: string;
  password: string;
}

export interface AdminAuthResponse {
  user: AdminUser;
  accessToken: string;
  refreshToken: string;
}

export interface QuestionFilterParams {
  exam_id?: string;
  difficulty?: 'EASY' | 'MEDIUM' | 'HARD';
  status?: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
  page?: number;
  per_page?: number;
  search?: string;
}

export interface QuestionOptionItem {
  id?: string;
  label: string; // 'A' | 'B' | 'C' | 'D'
  text: string;
  is_correct: boolean;
}

export interface QuestionDto {
  id: string;
  exam_code: string;
  exam_ids?: string[];
  subject: string;
  topic: string;
  section?: string;
  source_year?: string;
  question_type: string;
  difficulty: 'EASY' | 'MEDIUM' | 'HARD';
  question_text: string;
  marks: number;
  negative_marks: number;
  status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
  options: QuestionOptionItem[];
  explanation: string;
  created_at: string;
  updated_at?: string;
}

export interface CreateQuestionPayload {
  exam_code: string;
  exam_ids?: string[];
  subject: string;
  topic: string;
  section?: string;
  source_year?: string;
  question_type: string;
  difficulty: 'EASY' | 'MEDIUM' | 'HARD';
  question_text: string;
  marks: number;
  negative_marks: number;
  options: QuestionOptionItem[];
  explanation: string;
}

export interface BulkImportResponse {
  total_imported: number;
  total_processed: number;
  errors?: string[];
}

export interface AdminExamCategory {
  id: string;
  name: string;
  slug: string;
}

export interface AdminExam {
  id: string;
  category_id: string;
  name: string;
  slug: string;
  description: string;
  languages: string[];
  is_active: boolean;
  created_at: string;
}


import { adminApiClient } from './client';
import type {
  QuestionDto,
  QuestionFilterParams,
  CreateQuestionPayload,
  BulkImportResponse,
} from '@/types/api';

export const adminQuestionApi = {
  async getQuestions(filters: QuestionFilterParams = {}): Promise<{ questions: QuestionDto[]; total: number }> {
    const res = await adminApiClient<any>('/questions', {
      method: 'GET',
      params: filters as any,
      requiresAuth: false,
    });

    if (Array.isArray(res)) {
      return { questions: res, total: res.length };
    }
    if (res && Array.isArray(res.questions)) {
      return { questions: res.questions, total: res.total ?? res.questions.length };
    }
    if (res && Array.isArray(res.data)) {
      return { questions: res.data, total: res.meta?.total ?? res.data.length };
    }
    return { questions: [], total: 0 };
  },

  async getQuestionById(id: string): Promise<QuestionDto> {
    return adminApiClient<QuestionDto>(`/questions/${id}`, {
      method: 'GET',
      requiresAuth: true,
    });
  },

  async createQuestion(payload: CreateQuestionPayload): Promise<QuestionDto> {
    return adminApiClient<QuestionDto>('/questions', {
      method: 'POST',
      body: JSON.stringify(payload),
      requiresAuth: true,
    });
  },

  async bulkImport(questions: any[]): Promise<BulkImportResponse> {
    const payload = Array.isArray(questions) ? questions : [questions];
    return adminApiClient<BulkImportResponse>('/questions/bulk-import', {
      method: 'POST',
      body: JSON.stringify(payload),
      requiresAuth: false,
    });
  },

  async publishQuestion(id: string): Promise<{ success: boolean; status: string }> {
    return adminApiClient<{ success: boolean; status: string }>(`/questions/${id}/publish`, {
      method: 'PATCH',
      requiresAuth: true,
    });
  },

  async archiveQuestion(id: string): Promise<{ success: boolean; status: string }> {
    return adminApiClient<{ success: boolean; status: string }>(`/questions/${id}/archive`, {
      method: 'PATCH',
      requiresAuth: true,
    });
  },
};


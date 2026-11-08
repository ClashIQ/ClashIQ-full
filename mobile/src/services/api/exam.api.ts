import { apiClient } from './client';
import type {
  ExamDto,
  ExamSubjectDto,
  ExamSectionDto,
} from '@/types/api';

function normalizeExam(e: any, defaultCategory = 'SSC'): ExamDto {
  const cat = e.category || e.categoryId || e.category_id || defaultCategory;
  const name = e.name || '';
  return {
    id: e.id || e.ID || '',
    categoryId: cat,
    name,
    code: e.code || e.slug || name,
    slug: e.slug || (typeof name === 'string' ? name.toLowerCase().replace(/\s+/g, '-') : '') || '',
    description: e.description || '',
    languages: Array.isArray(e.languages) ? e.languages : ['English', 'Hindi'],
    isActive: e.status === 'ACTIVE' || e.isActive === true || e.is_active === true,
    subjects: e.subjects || [],
    createdAt: e.createdAt || e.created_at || new Date().toISOString(),
  };
}

export const examApi = {
  async getAllExams(): Promise<ExamDto[]> {
    const res = await apiClient<any>('/exams', {
      method: 'GET',
      requiresAuth: false,
    });

    const envelope = (res && typeof res === 'object' && 'data' in res) ? res.data : res;

    if (Array.isArray(envelope)) {
      const all: ExamDto[] = [];
      envelope.forEach((item) => {
        if (item && Array.isArray(item.exams)) {
          item.exams.forEach((ex: any) => {
            all.push(normalizeExam(ex, item.category || 'SSC'));
          });
        } else if (item && (item.id || item.name)) {
          all.push(normalizeExam(item, item.category || 'SSC'));
        }
      });
      return all;
    }

    if (envelope && typeof envelope === 'object') {
      const all: ExamDto[] = [];
      Object.entries(envelope).forEach(([categoryKey, val]) => {
        if (Array.isArray(val)) {
          val.forEach((item) => {
            if (item && Array.isArray((item as any).exams)) {
              (item as any).exams.forEach((ex: any) => all.push(normalizeExam(ex, categoryKey)));
            } else {
              all.push(normalizeExam(item, categoryKey));
            }
          });
        } else if (itemIsExam(val)) {
          all.push(normalizeExam(val, categoryKey));
        }
      });
      return all;
    }

    return [];
  },

  async getExamById(id: string): Promise<ExamDto> {
    const res = await apiClient<any>(`/exams/${id}`, {
      method: 'GET',
      requiresAuth: false,
    });
    const envelope = (res && typeof res === 'object' && 'data' in res) ? res.data : res;
    return normalizeExam(envelope);
  },

  async getExamSubjects(examId: string): Promise<ExamSubjectDto[]> {
    const res = await apiClient<any>(`/exams/${examId}/subjects`, {
      method: 'GET',
      requiresAuth: false,
    });
    const envelope = (res && typeof res === 'object' && 'data' in res) ? res.data : res;
    return Array.isArray(envelope) ? envelope : [];
  },

  async getExamSections(examId: string): Promise<ExamSectionDto[]> {
    const res = await apiClient<any>(`/exams/${examId}/sections`, {
      method: 'GET',
      requiresAuth: false,
    });
    const envelope = (res && typeof res === 'object' && 'data' in res) ? res.data : res;
    return Array.isArray(envelope) ? envelope : [];
  },
};

function itemIsExam(val: any): boolean {
  return val && typeof val === 'object' && (val.id || val.name);
}



import { apiClient } from './client';
import type {
  ExamDto,
  ExamCategoryDto,
  ExamSubjectDto,
  ExamSectionDto,
} from '@/types/api';

export function normalizeCategoryName(cat: any): string {
  if (!cat) return 'SSC';
  const val = typeof cat === 'object' ? (cat.name || cat.slug || cat.id || '') : String(cat);
  const lower = val.toLowerCase();
  if (lower.includes('railway') || lower.includes('rrb')) return 'Railway';
  if (lower.includes('bank') || lower.includes('ibps') || lower.includes('sbi')) return 'Banking';
  if (lower.includes('state') || lower.includes('govt')) return 'StateGovt';
  if (lower.includes('ssc')) return 'SSC';
  return val;
}

function normalizeExam(e: any, defaultCategory = 'SSC'): ExamDto {
  const rawCat = e.category || e.categoryId || e.category_id || defaultCategory;
  const normalizedCat = normalizeCategoryName(rawCat);
  const name = e.name || '';

  return {
    id: e.id || e.ID || '',
    categoryId: normalizedCat,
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
  async getCategories(): Promise<ExamCategoryDto[]> {
    try {
      const res = await apiClient<any>('/exam-categories', {
        method: 'GET',
        requiresAuth: false,
      });
      const envelope = (res && typeof res === 'object' && 'data' in res) ? res.data : res;
      if (Array.isArray(envelope) && envelope.length > 0) {
        return envelope.map((c: any) => ({
          id: c.id || c.slug || c.name,
          name: c.name || c.label || c.slug,
          slug: c.slug || c.id,
          iconUrl: c.iconUrl || c.icon_url || null,
        }));
      }
    } catch {
      // Fallback
    }

    try {
      const res = await apiClient<any>('/exams/categories', {
        method: 'GET',
        requiresAuth: false,
      });
      const envelope = (res && typeof res === 'object' && 'data' in res) ? res.data : res;
      if (Array.isArray(envelope) && envelope.length > 0) {
        return envelope.map((c: any) => ({
          id: c.id || c.slug || c.name,
          name: c.name || c.label || c.slug,
          slug: c.slug || c.id,
          iconUrl: c.iconUrl || c.icon_url || null,
        }));
      }
    } catch {
      // Fallback
    }

    return [];
  },

  async getAllExams(categoryId?: string): Promise<ExamDto[]> {
    const params = categoryId ? { categoryId, category: categoryId } : undefined;
    const res = await apiClient<any>('/exams', {
      method: 'GET',
      requiresAuth: false,
      params,
    });

    const envelope = (res && typeof res === 'object' && 'data' in res) ? res.data : res;

    if (Array.isArray(envelope)) {
      const all: ExamDto[] = [];
      envelope.forEach((item) => {
        if (item && Array.isArray(item.exams)) {
          item.exams.forEach((ex: any) => {
            all.push(normalizeExam(ex, item.category || item.name || 'SSC'));
          });
        } else if (item && (item.id || item.name)) {
          all.push(normalizeExam(item, item.category || item.categoryId || item.category_id || 'SSC'));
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

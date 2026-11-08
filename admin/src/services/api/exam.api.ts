import { adminApiClient } from './client';
import type { AdminExam } from '@/types/api';

export const adminExamApi = {
  async getAllExams(): Promise<AdminExam[]> {
    const res = await adminApiClient<any>('/exams', {
      method: 'GET',
      requiresAuth: false,
    });
    const envelope = (res && typeof res === 'object' && 'data' in res) ? res.data : res;

    if (Array.isArray(envelope)) {
      const all: AdminExam[] = [];
      envelope.forEach((item) => {
        if (item && Array.isArray(item.exams)) {
          item.exams.forEach((ex: any) => {
            all.push({
              id: ex.id,
              name: ex.name,
              category_id: ex.category || item.category || 'SSC',
              slug: ex.slug || ex.name.toLowerCase().replace(/\s+/g, '-'),
              description: ex.description || '',
              languages: ex.languages || ['en', 'hi'],
              is_active: ex.status === 'ACTIVE' || ex.is_active === true,
              created_at: ex.created_at || new Date().toISOString(),
            });
          });
        } else if (item && item.id) {
          all.push(item);
        }
      });
      return all;
    }
    return [];
  },

  async getExamById(id: string): Promise<AdminExam> {
    return adminApiClient<AdminExam>(`/exams/${id}`, {
      method: 'GET',
      requiresAuth: false,
    });
  },
};



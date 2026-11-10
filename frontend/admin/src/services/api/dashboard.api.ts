
import { adminApiClient } from './client';
import { adminExamApi } from './exam.api';
import { adminQuestionApi } from './question.api';

export interface DashboardMetrics {
  totalRegisteredUsers: number | null;
  activeDuelBattles: number | null;
  questionBankSize: number;
  totalExams: number;
  totalCategories: number;
  serverStatus: {
    status: string;
    database: boolean;
    redis: boolean;
    environment: string;
    timestamp: string;
  } | null;
}

export const adminDashboardApi = {
  async getDashboardMetrics(): Promise<DashboardMetrics> {
    // 1. Health check
    let serverStatus = null;
    try {
      const healthRes = await fetch(
        (import.meta.env.VITE_API_URL || 'https://examarena-api-320793842068.asia-south1.run.app/api/v1').replace('/api/v1', '') + '/health'
      );
      if (healthRes.ok) {
        const json = await healthRes.json();
        serverStatus = json.data || json;
      }
    } catch {
      // Ignored
    }

    // 2. Question Bank total
    let questionBankSize = 0;
    try {
      const qRes = await adminQuestionApi.getQuestions({ per_page: 1 });
      questionBankSize = qRes.total || 0;
    } catch {
      // Ignored
    }

    // 3. Exams total and categories
    let totalExams = 0;
    let totalCategories = 0;
    try {
      const rawExams = await adminApiClient<any>('/exams', { requiresAuth: false });
      const env = rawExams?.data || rawExams;
      if (Array.isArray(env)) {
        if (env.length > 0 && Array.isArray(env[0]?.exams)) {
          totalCategories = env.length;
          totalExams = env.reduce((acc, cat) => acc + (cat.exams?.length || 0), 0);
        } else {
          totalExams = env.length;
        }
      }
    } catch {
      // Fallback
      try {
        const exams = await adminExamApi.getAllExams();
        totalExams = exams.length;
      } catch {
        // Ignored
      }
    }

    // 4. Leaderboard participants count as proxy for active users
    let totalRegisteredUsers: number | null = null;
    try {
      const lb = await adminApiClient<any>('/leaderboards/global?limit=50', { requiresAuth: false });
      const list = Array.isArray(lb) ? lb : (lb?.data || []);
      if (Array.isArray(list)) {
        totalRegisteredUsers = list.length;
      }
    } catch {
      // Ignored
    }

    return {
      totalRegisteredUsers,
      activeDuelBattles: null, // No backend endpoint exists for platform battle count
      questionBankSize,
      totalExams,
      totalCategories,
      serverStatus,
    };
  },
};

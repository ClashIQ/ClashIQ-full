import { apiClient } from './client';
import type { LeaderboardEntryDto } from '@/types/api';

function normalizeLeaderboardEntry(raw: any): LeaderboardEntryDto {
  // Backend global: { rank, user_id, name, avatar_url, xp, level }
  // Backend exam:   { rank, user_id, name, avatar_url, rating, total_battles, wins, win_streak }
  return {
    rank: raw.rank ?? 0,
    userId: raw.user_id || raw.userId || '',
    user: {
      id: raw.user_id || raw.userId || raw.user?.id || '',
      name: raw.name || raw.user?.name || 'Aspirant',
      avatarUrl: raw.avatar_url || raw.user?.avatarUrl || null,
    },
    xp: raw.xp ?? raw.user?.xp ?? 0,
    rating: raw.rating ?? raw.user?.rating ?? 1200,
    battlesPlayed: raw.total_battles ?? raw.battlesPlayed ?? 0,
    winRate: raw.win_rate_percent ?? raw.winRate ?? 0,
  };
}

export const leaderboardApi = {
  async getGlobalLeaderboard(
    period: 'weekly' | 'monthly' | 'allTime' = 'weekly',
    page: number = 1,
    perPage: number = 20
  ): Promise<LeaderboardEntryDto[]> {
    // apiClient unwraps { success, data } envelope
    const res = await apiClient<any>('/leaderboards/global', {
      method: 'GET',
      params: { limit: perPage, period, page },
      requiresAuth: false,
    });
    const list = Array.isArray(res) ? res : [];
    return list.map(normalizeLeaderboardEntry);
  },

  async getExamLeaderboard(
    examId: string,
    period: 'weekly' | 'monthly' | 'allTime' = 'weekly',
    page: number = 1,
    perPage: number = 20
  ): Promise<LeaderboardEntryDto[]> {
    // Note: examId must be a UUID — the backend rejects slugs
    if (!examId || examId.length < 10) return [];

    const res = await apiClient<any>(`/leaderboards/exams/${examId}`, {
      method: 'GET',
      params: { limit: perPage, period, page },
      requiresAuth: false,
    });
    const list = Array.isArray(res) ? res : [];
    return list.map(normalizeLeaderboardEntry);
  },
};



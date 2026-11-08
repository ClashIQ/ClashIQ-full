import { apiClient } from './client';
import type {
  UserAnalyticsDto,
  TopicAnalyticsDto,
} from '@/types/api';

export const analyticsApi = {
  async getMyAnalytics(): Promise<UserAnalyticsDto> {
    // apiClient unwraps { success, data } envelope
    // Backend returns: { total_battles, wins, losses, draws, win_rate_percent,
    //   average_response_ms, overall_accuracy_percent, total_xp_earned, current_level }
    const res = await apiClient<any>('/analytics/me', {
      method: 'GET',
      requiresAuth: true,
    });

    return {
      totalBattles: res?.total_battles ?? res?.totalBattles ?? 0,
      wins: res?.wins ?? 0,
      losses: res?.losses ?? 0,
      draws: res?.draws ?? 0,
      winRate: res?.win_rate_percent ?? res?.win_rate ?? res?.winRate ?? 0,
      overallAccuracy: res?.overall_accuracy_percent ?? res?.overall_accuracy ?? res?.overallAccuracy ?? 0,
      averageResponseTimeSeconds:
        res?.average_response_ms != null
          ? res.average_response_ms / 1000
          : (res?.average_response_time_seconds ?? res?.averageResponseTimeSeconds ?? 0),
      totalXpEarned: res?.total_xp_earned ?? res?.totalXpEarned ?? 0,
      currentLevel: res?.current_level ?? res?.currentLevel ?? 1,
    };
  },

  async getTopicAnalytics(): Promise<TopicAnalyticsDto[]> {
    const res = await apiClient<any>('/analytics/topics', {
      method: 'GET',
      requiresAuth: true,
    });
    return Array.isArray(res) ? res : [];
  },
};


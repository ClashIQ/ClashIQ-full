import { apiClient } from './client';
import type {
  BattleDto,
  BattleHistoryItemDto,
} from '@/types/api';

export const battleApi = {
  async getBattleById(id: string): Promise<BattleDto> {
    const res = await apiClient<any>(`/battles/${id}`, {
      method: 'GET',
      requiresAuth: true,
    });
    return (res && typeof res === 'object' && 'data' in res) ? res.data : res;
  },

  async getHistory(limit: number = 10, page: number = 1): Promise<BattleHistoryItemDto[]> {
    const res = await apiClient<any>('/battles/history', {
      method: 'GET',
      params: { limit, offset: (page - 1) * limit },
      requiresAuth: true,
    });
    const envelope = (res && typeof res === 'object' && 'data' in res) ? res.data : res;
    if (!Array.isArray(envelope)) return [];
    return envelope.map((item): BattleHistoryItemDto => ({
      id: item.id,
      examId: item.examId ?? '',
      mode: item.mode ?? (item.game_mode === 'CLASSIC_DUEL' ? 'classic' : 'quick'),
      opponent: item.opponent ?? {
        id: '',
        name: item.opponent_name ?? 'Opponent',
        avatarUrl: item.opponent_avatar,
        rating: item.opponent_rating ?? 1200,
      },
      userScore: item.userScore ?? item.your_score ?? 0,
      opponentScore: item.opponentScore ?? item.their_score ?? 0,
      isWinner: item.isWinner ?? item.result === 'WIN',
      isDraw: item.isDraw ?? item.result === 'DRAW',
      ratingChange: item.ratingChange ?? item.rating_change ?? 0,
      xpEarned: item.xpEarned ?? 0,
      playedAt: item.playedAt ?? item.created_at,
    }));
  },
};



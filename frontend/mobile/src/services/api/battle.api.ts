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
      params: { limit, page },
      requiresAuth: true,
    });
    const envelope = (res && typeof res === 'object' && 'data' in res) ? res.data : res;
    return Array.isArray(envelope) ? envelope : [];
  },
};



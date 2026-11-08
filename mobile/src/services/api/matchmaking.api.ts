import { apiClient } from './client';
import type {
  MatchmakingJoinRequest,
  MatchmakingJoinResponse,
  MatchmakingStatusResponse,
} from '@/types/api';

export const matchmakingApi = {
  async joinQueue(data: MatchmakingJoinRequest): Promise<MatchmakingJoinResponse> {
    const rawMode = (data.game_mode || data.mode || 'QUICK_DUEL').toUpperCase();
    const gameMode = rawMode.includes('CLASSIC') ? 'CLASSIC_DUEL' : 'QUICK_DUEL';

    const res = await apiClient<any>('/matchmaking/join', {
      method: 'POST',
      body: JSON.stringify({ game_mode: gameMode }),
      requiresAuth: true,
    });

    const envelope = (res && typeof res === 'object' && 'data' in res) ? res.data : res;
    return {
      ticketId: envelope?.ticket_id || envelope?.ticketId || '',
      status: envelope?.status || 'queued',
      battleId: envelope?.battle_id || envelope?.battleId,
      wsUrl: envelope?.ws_url || envelope?.wsUrl,
    };
  },

  async cancelQueue(): Promise<{ success: boolean }> {
    return apiClient<{ success: boolean }>('/matchmaking/cancel', {
      method: 'DELETE',
      requiresAuth: true,
    });
  },

  async getStatus(): Promise<MatchmakingStatusResponse> {
    const res = await apiClient<any>('/matchmaking/status', {
      method: 'GET',
      requiresAuth: true,
    });

    const envelope = (res && typeof res === 'object' && 'data' in res) ? res.data : res;
    return {
      status: envelope?.status || 'queued',
      battleId: envelope?.battle_id || envelope?.battleId,
      wsUrl: envelope?.ws_url || envelope?.wsUrl,
    };
  },
};



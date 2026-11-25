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
    const ticketId = envelope?.ticket_id || envelope?.ticketId || '';
    const battleId = envelope?.battle_id || envelope?.battleId;

    return {
      ticket_id: ticketId,
      ticketId,
      exam_id: envelope?.exam_id || envelope?.examId,
      game_mode: envelope?.game_mode || gameMode,
      current_rating: envelope?.current_rating ?? envelope?.currentRating ?? 1200,
      opponent_id: envelope?.opponent_id ?? envelope?.opponentId,
      opponent_name: envelope?.opponent_name ?? envelope?.opponentName,
      opponent_rating: envelope?.opponent_rating ?? envelope?.opponentRating,
      status: envelope?.status || 'QUEUED',
      estimated_wait_seconds: envelope?.estimated_wait_seconds ?? 10,
      battle_id: battleId,
      battleId,
      wsUrl: envelope?.ws_url || envelope?.wsUrl,
      ws_url: envelope?.ws_url || envelope?.wsUrl,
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
    const battleId = envelope?.battle_id || envelope?.battleId;
    const opponentId = envelope?.opponent_id || envelope?.opponentId;
    const opponentName = envelope?.opponent_name || envelope?.opponentName;
    const opponentRating = envelope?.opponent_rating ?? envelope?.opponentRating;

    return {
      status: envelope?.status || 'QUEUED',
      battle_id: battleId,
      battleId,
      opponent_id: opponentId,
      opponentId,
      opponent_name: opponentName,
      opponentName,
      opponent_rating: opponentRating,
      opponentRating,
      wsUrl: envelope?.ws_url || envelope?.wsUrl,
      ws_url: envelope?.ws_url || envelope?.wsUrl,
    };
  },
};

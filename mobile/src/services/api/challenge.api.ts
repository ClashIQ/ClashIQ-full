import { apiClient } from './client';
import type {
  CreateChallengeRequest,
  CreateChallengeResponse,
  ChallengeStatusResponse,
  JoinChallengeRequest,
  JoinChallengeResponse,
} from '@/types/api';

export const challengeApi = {
  async createChallenge(data: CreateChallengeRequest): Promise<CreateChallengeResponse> {
    const rawMode = (data.game_mode || data.mode || 'QUICK_DUEL').toUpperCase();
    const gameMode = rawMode.includes('CLASSIC') ? 'CLASSIC_DUEL' : 'QUICK_DUEL';

    const res = await apiClient<any>('/challenges/create', {
      method: 'POST',
      body: JSON.stringify({ game_mode: gameMode }),
      requiresAuth: true,
    });

    const envelope = (res && typeof res === 'object' && 'data' in res) ? res.data : res;
    const challengeId = envelope?.challenge_id || envelope?.challengeId || envelope?.id || '';
    const inviteCode = envelope?.invite_code || envelope?.inviteCode || envelope?.code || '';

    return {
      challenge_id: challengeId,
      invite_code: inviteCode,
      code: inviteCode,
      exam_id: envelope?.exam_id || envelope?.examId,
      examId: envelope?.exam_id || envelope?.examId,
      game_mode: envelope?.game_mode || gameMode,
      mode: gameMode === 'CLASSIC_DUEL' ? 'classic' : 'quick',
      expires_at: envelope?.expires_at || envelope?.expiresAt,
      hostId: envelope?.host_id || envelope?.hostId,
    };
  },

  async getChallenge(challengeId: string): Promise<ChallengeStatusResponse> {
    const res = await apiClient<any>(`/challenges/${challengeId}`, {
      method: 'GET',
      requiresAuth: true,
    });

    const envelope = (res && typeof res === 'object' && 'data' in res) ? res.data : res;
    return {
      id: envelope?.id || challengeId,
      status: envelope?.status || 'PENDING',
      invite_code: envelope?.invite_code || envelope?.code || '',
      battle_id: envelope?.battle_id || envelope?.battleId,
      challenged_id: envelope?.challenged_id || envelope?.challengedId,
    };
  },

  async joinChallenge(data: JoinChallengeRequest): Promise<JoinChallengeResponse> {
    const inviteCode = data.invite_code || data.code || '';

    const res = await apiClient<any>('/challenges/join', {
      method: 'POST',
      body: JSON.stringify({ invite_code: inviteCode }),
      requiresAuth: true,
    });

    const envelope = (res && typeof res === 'object' && 'data' in res) ? res.data : res;
    const battleId = envelope?.battle_id || envelope?.battleId || '';

    return {
      status: envelope?.status || 'MATCHED',
      battle_id: battleId,
      battleId,
      wsUrl: envelope?.ws_url || envelope?.wsUrl,
      ws_url: envelope?.ws_url || envelope?.wsUrl,
      examId: envelope?.exam_id || envelope?.examId,
      exam_id: envelope?.exam_id || envelope?.examId,
    };
  },
};

import { apiClient } from './client';
import type {
  CreateChallengeRequest,
  CreateChallengeResponse,
  JoinChallengeRequest,
  JoinChallengeResponse,
  UserProfile,
} from '@/types/api';

function normalizeUserProfile(rawUser: any): UserProfile {
  if (!rawUser) {
    return {
      id: '',
      name: '',
      email: '',
      role: 'student',
      xp: 0,
      level: 1,
      rating: 1200,
      activeExamId: null,
      isActive: true,
      avatarUrl: null,
      createdAt: new Date().toISOString(),
    };
  }

  return {
    id: rawUser.id || rawUser.ID || '',
    name: rawUser.name || '',
    email: rawUser.email || '',
    role: rawUser.role || 'student',
    xp: rawUser.xp ?? rawUser.XP ?? 0,
    level: rawUser.level ?? 1,
    rating: rawUser.rating ?? 1200,
    activeExamId: rawUser.active_exam_id ?? rawUser.activeExamId ?? null,
    activeExamName: rawUser.active_exam_name ?? rawUser.activeExamName,
    isActive: rawUser.is_active ?? rawUser.isActive ?? true,
    avatarUrl: rawUser.avatar_url ?? rawUser.avatarUrl ?? null,
    language: rawUser.preferred_language ?? rawUser.language ?? 'en',
    createdAt: rawUser.created_at ?? rawUser.createdAt ?? new Date().toISOString(),
  };
}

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
    const code = envelope?.invite_code || envelope?.code || '';
    return {
      code,
      invite_code: code,
      examId: envelope?.exam_id || envelope?.examId || '',
      mode: gameMode === 'CLASSIC_DUEL' ? 'classic' : 'quick',
      hostId: envelope?.host_id || envelope?.hostId || '',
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
    return {
      battleId: envelope?.battle_id || envelope?.battleId || '',
      battle_id: envelope?.battle_id || envelope?.battleId || '',
      wsUrl: envelope?.ws_url || envelope?.wsUrl || '',
      ws_url: envelope?.ws_url || envelope?.wsUrl || '',
      examId: envelope?.exam_id || envelope?.examId || '',
      mode: envelope?.game_mode === 'CLASSIC_DUEL' ? 'classic' : 'quick',
      host: normalizeUserProfile(envelope?.host),
    };
  },
};



import { apiClient } from './client';
import type {
  UserProfile,
  UpdateProfileRequest,
  SwitchActiveExamResponse,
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
      isEmailVerified: false,
      is_email_verified: false,
      createdAt: new Date().toISOString(),
    };
  }

  // Backend returns active_exam as an object: { id, name, category, user_rating, win_streak }
  const activeExam = rawUser.active_exam || null;
  const activeExamId =
    activeExam?.id ?? rawUser.active_exam_id ?? rawUser.activeExamId ?? null;
  const activeExamName =
    activeExam?.name ?? rawUser.active_exam_name ?? rawUser.activeExamName;
  const rating =
    activeExam?.user_rating ?? rawUser.rating ?? rawUser.user_rating ?? 1200;

  const isVerified = Boolean(
    rawUser.is_email_verified ?? rawUser.isEmailVerified ?? rawUser.email_verified ?? false
  );

  return {
    id: rawUser.id || rawUser.ID || '',
    name: rawUser.name || '',
    email: rawUser.email || '',
    role: rawUser.role || 'student',
    xp: rawUser.xp ?? rawUser.XP ?? 0,
    level: rawUser.level ?? activeExam?.level ?? 1,
    rating,
    activeExamId,
    activeExamName,
    isActive: rawUser.is_active ?? rawUser.isActive ?? true,
    avatarUrl: rawUser.avatar_url ?? rawUser.avatarUrl ?? null,
    language: rawUser.preferred_language ?? rawUser.preferredLanguage ?? rawUser.language ?? 'en',
    preferred_language: rawUser.preferred_language ?? rawUser.preferredLanguage ?? rawUser.language ?? 'en',
    isEmailVerified: isVerified,
    is_email_verified: isVerified,
    createdAt: rawUser.created_at ?? rawUser.createdAt ?? new Date().toISOString(),
  };
}

export const userApi = {
  async getProfile(): Promise<UserProfile> {
    // apiClient unwraps { success, data } envelope → res IS the data object
    const res = await apiClient<any>('/users/me', {
      method: 'GET',
      requiresAuth: true,
    });
    return normalizeUserProfile(res);
  },

  async updateProfile(data: UpdateProfileRequest): Promise<UserProfile> {
    const payload: any = {};
    if (data.name) payload.name = data.name;
    if (data.preferred_language || data.language) {
      payload.preferred_language = data.preferred_language || data.language;
    }
    if (data.avatar_url || data.avatarUrl) {
      payload.avatar_url = data.avatar_url || data.avatarUrl;
    }

    const res = await apiClient<any>('/users/me', {
      method: 'PATCH',
      body: JSON.stringify(payload),
      requiresAuth: true,
    });
    return normalizeUserProfile(res);
  },

  async switchActiveExam(examId: string): Promise<SwitchActiveExamResponse> {
    const res = await apiClient<any>('/users/me/active-exam', {
      method: 'PATCH',
      body: JSON.stringify({ exam_id: examId }),
      requiresAuth: true,
    });
    // apiClient already unwraps the outer envelope
    // Backend returns: { active_exam_id, exam_name, rating, message }
    const activeExamId = res?.active_exam_id || res?.activeExamId || examId;
    const examName = res?.exam_name || res?.examName || '';
    const newRating = res?.rating || res?.user_rating || 1200;

    // Fetch fresh profile to get the complete user object
    let freshUser: UserProfile;
    try {
      freshUser = await userApi.getProfile();
    } catch {
      freshUser = normalizeUserProfile({
        active_exam_id: activeExamId,
        active_exam_name: examName,
        rating: newRating,
      });
    }

    return {
      success: true,
      user: freshUser,
      activeExamId,
      newEloRating: newRating,
    };
  },
};



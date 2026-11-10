import { apiClient } from './client';
import { TokenStorage } from './storage';
import type {
  RegisterRequest,
  LoginRequest,
  AuthResponse,
  RefreshResponse,
  UserProfile,
  SendOtpResponse,
  VerifyOtpResponse,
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
      isEmailVerified: false,
      is_email_verified: false,
      avatarUrl: null,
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
    rawUser.is_email_verified ?? rawUser.isEmailVerified ?? false
  );

  return {
    id: rawUser.id || rawUser.ID || '',
    name: rawUser.name || '',
    email: rawUser.email || '',
    role: rawUser.role || 'student',
    xp: rawUser.xp ?? rawUser.XP ?? 0,
    level: rawUser.level ?? 1,
    rating,
    activeExamId,
    activeExamName,
    isActive: rawUser.is_active ?? rawUser.isActive ?? true,
    isEmailVerified: isVerified,
    is_email_verified: isVerified,
    avatarUrl: rawUser.avatar_url ?? rawUser.avatarUrl ?? null,
    language: rawUser.preferred_language ?? rawUser.preferredLanguage ?? rawUser.language ?? 'en',
    preferred_language: rawUser.preferred_language ?? rawUser.preferredLanguage ?? rawUser.language ?? 'en',
    createdAt: rawUser.created_at ?? rawUser.createdAt ?? new Date().toISOString(),
  };
}

export const authApi = {
  async register(data: RegisterRequest): Promise<AuthResponse> {
    const payload = {
      name: data.name.trim(),
      email: data.email.trim().toLowerCase(),
      password: data.password,
      preferred_language: data.preferred_language || data.preferredLanguage || 'en',
    };

    // apiClient already unwraps the outer { success, data } envelope
    // Backend returns: data.user + data.tokens.access_token + data.tokens.refresh_token
    const res = await apiClient<any>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
      requiresAuth: false,
    });

    // res is already data from the envelope (apiClient unwraps)
    const tokens = res?.tokens || res?.data?.tokens || {};
    const accessToken =
      tokens.access_token || tokens.accessToken ||
      res?.access_token || res?.accessToken || res?.token;
    const refreshToken =
      tokens.refresh_token || tokens.refreshToken ||
      res?.refresh_token || res?.refreshToken;

    if (accessToken && refreshToken) {
      await TokenStorage.saveAuthTokens(accessToken, refreshToken);
    }

    const user = normalizeUserProfile(res?.user || res?.profile);

    return {
      user,
      accessToken: accessToken || '',
      refreshToken: refreshToken || '',
      access_token: accessToken,
      refresh_token: refreshToken,
      expires_in: tokens.expires_in || res?.expires_in,
      message: res?.message,
    };
  },

  async login(data: LoginRequest): Promise<AuthResponse> {
    const payload = {
      email: data.email.trim().toLowerCase(),
      password: data.password,
    };

    // apiClient already unwraps the outer { success, data } envelope
    // Backend returns: data.user + data.tokens.access_token + data.tokens.refresh_token
    const res = await apiClient<any>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
      requiresAuth: false,
    });

    // res is already data from the envelope (apiClient unwraps)
    const tokens = res?.tokens || res?.data?.tokens || {};
    const accessToken =
      tokens.access_token || tokens.accessToken ||
      res?.access_token || res?.accessToken || res?.token;
    const refreshToken =
      tokens.refresh_token || tokens.refreshToken ||
      res?.refresh_token || res?.refreshToken;

    if (accessToken && refreshToken) {
      await TokenStorage.saveAuthTokens(accessToken, refreshToken);
    }

    const user = normalizeUserProfile(res?.user || res?.profile);

    return {
      user,
      accessToken: accessToken || '',
      refreshToken: refreshToken || '',
      access_token: accessToken,
      refresh_token: refreshToken,
      expires_in: tokens.expires_in || res?.expires_in,
      message: res?.message,
    };
  },

  async sendEmailOtp(email: string): Promise<SendOtpResponse> {
    const payload = {
      email: email.trim().toLowerCase(),
    };

    const res = await apiClient<any>('/auth/email/send-otp', {
      method: 'POST',
      body: JSON.stringify(payload),
      requiresAuth: false,
    });

    return {
      message: res?.message || 'Verification code sent to your email',
      email: res?.email || email,
      dev_otp: res?.dev_otp || res?.devOtp,
    };
  },

  async verifyEmailOtp(email: string, otp: string): Promise<VerifyOtpResponse> {
    const payload = {
      email: email.trim().toLowerCase(),
      otp: otp.trim(),
    };

    const res = await apiClient<any>('/auth/email/verify-otp', {
      method: 'POST',
      body: JSON.stringify(payload),
      requiresAuth: false,
    });

    const isVerified = Boolean(
      res?.is_email_verified ?? res?.isEmailVerified ?? true
    );

    return {
      message: res?.message || 'Email verified successfully',
      is_email_verified: isVerified,
      isEmailVerified: isVerified,
    };
  },

  async googleSignIn(idToken: string): Promise<AuthResponse> {
    if (!idToken.trim()) throw new Error('Google did not return a sign-in credential.');
    const payload = {
      id_token: idToken.trim(),
    };

    const res = await apiClient<any>('/auth/google', {
      method: 'POST',
      body: JSON.stringify(payload),
      requiresAuth: false,
    });

    const tokens = res?.tokens || res?.data?.tokens || {};
    const accessToken =
      tokens.access_token || tokens.accessToken ||
      res?.access_token || res?.accessToken || res?.token;
    const refreshToken =
      tokens.refresh_token || tokens.refreshToken ||
      res?.refresh_token || res?.refreshToken;

    const user = normalizeUserProfile(res?.user || res?.profile);

    if (!accessToken || !refreshToken || !user.id) {
      throw new Error('Google sign-in returned an incomplete session. Please try again.');
    }
    await TokenStorage.saveAuthTokens(accessToken, refreshToken);

    return {
      user,
      accessToken: accessToken || '',
      refreshToken: refreshToken || '',
      access_token: accessToken,
      refresh_token: refreshToken,
      expires_in: tokens.expires_in || res?.expires_in,
      message: res?.message || 'Google sign-in successful',
    };
  },

  async refreshToken(refreshToken: string): Promise<RefreshResponse> {
    const res = await apiClient<any>('/auth/refresh', {
      method: 'POST',
      body: JSON.stringify({ refresh_token: refreshToken, refreshToken }),
      requiresAuth: false,
    });

    const envelope = (res && typeof res === 'object' && 'data' in res) ? res.data : res;
    const newAccess = envelope?.access_token || envelope?.accessToken || envelope?.token;
    const newRefresh = envelope?.refresh_token || envelope?.refreshToken || refreshToken;

    if (newAccess && newRefresh) {
      await TokenStorage.saveAuthTokens(newAccess, newRefresh);
    }

    return {
      accessToken: newAccess || '',
      refreshToken: newRefresh || '',
      access_token: newAccess,
      refresh_token: newRefresh,
    };
  },

  async logout(): Promise<void> {
    try {
      const refreshToken = await TokenStorage.getRefreshToken();
      await apiClient('/auth/logout', {
        method: 'POST',
        body: JSON.stringify({ refresh_token: refreshToken, refreshToken }),
        requiresAuth: true,
      });
    } catch {
      // Clear client state even if server logout fails
    } finally {
      await TokenStorage.clearAuth();
    }
  },
};



import { API_CONFIG } from '@/constants/config';
import { TokenStorage } from './storage';
import type { RefreshResponse } from '@/types/api';

export class ApiError extends Error {
  code: string;
  status: number;
  details?: any;

  constructor(message: string, status: number = 500, code: string = 'API_ERROR', details?: any) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

// In-flight refresh promise mutex to prevent concurrent refresh storms
let refreshPromise: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  if (refreshPromise) {
    return refreshPromise;
  }

  refreshPromise = (async () => {
    try {
      const refreshToken = await TokenStorage.getRefreshToken();
      if (!refreshToken) {
        await TokenStorage.clearAuth();
        return null;
      }

      const res = await fetch(`${API_CONFIG.BASE_URL}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh_token: refreshToken, refreshToken }),
      });

      if (!res.ok) {
        await TokenStorage.clearAuth();
        return null;
      }

      const rawData = await res.json();
      const envelopeData = (rawData && typeof rawData === 'object' && 'data' in rawData) ? rawData.data : rawData;
      // Backend nests tokens under envelopeData.tokens
      const tokens = envelopeData?.tokens || {};
      const newAccess = tokens.access_token || tokens.accessToken || envelopeData?.access_token || envelopeData?.accessToken || envelopeData?.token;
      const newRefresh = tokens.refresh_token || tokens.refreshToken || envelopeData?.refresh_token || envelopeData?.refreshToken || refreshToken;

      if (newAccess) {
        await TokenStorage.saveAuthTokens(newAccess, newRefresh);
        return newAccess;
      }

      await TokenStorage.clearAuth();
      return null;
    } catch {
      await TokenStorage.clearAuth();
      return null;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

interface RequestOptions extends RequestInit {
  requiresAuth?: boolean;
  params?: Record<string, string | number | boolean | undefined>;
}

export async function apiClient<T>(
  endpoint: string,
  options: RequestOptions = {}
): Promise<T> {
  const { requiresAuth = true, params, headers: customHeaders, ...fetchOptions } = options;

  let url = `${API_CONFIG.BASE_URL}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;

  if (params) {
    const searchParams = new URLSearchParams();
    Object.entries(params).forEach(([key, val]) => {
      if (val !== undefined) {
        searchParams.append(key, String(val));
      }
    });
    const qs = searchParams.toString();
    if (qs) {
      url += (url.includes('?') ? '&' : '?') + qs;
    }
  }

  const headers = new Headers(customHeaders);
  if (!headers.has('Content-Type') && !(fetchOptions.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }

  if (requiresAuth) {
    const token = await TokenStorage.getAccessToken();
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), API_CONFIG.TIMEOUT_MS);

  try {
    let res = await fetch(url, {
      ...fetchOptions,
      headers,
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    // 401 Unauthorized -> Attempt single refresh & retry
    if (res.status === 401 && requiresAuth) {
      const newAccessToken = await refreshAccessToken();
      if (newAccessToken) {
        headers.set('Authorization', `Bearer ${newAccessToken}`);
        res = await fetch(url, {
          ...fetchOptions,
          headers,
        });
      } else {
        throw new ApiError('Session expired. Please log in again.', 401, 'UNAUTHORIZED');
      }
    }

    // Parse JSON
    let responseData: any = null;
    const contentType = res.headers.get('content-type');
    if (contentType && contentType.includes('application/json')) {
      responseData = await res.json();
    } else {
      responseData = await res.text();
    }

    if (!res.ok) {
      let message = `Request failed with status ${res.status}`;
      if (typeof responseData?.error === 'string') {
        message = responseData.error;
      } else if (typeof responseData?.error?.message === 'string') {
        message = responseData.error.message;
      } else if (typeof responseData?.message === 'string') {
        message = responseData.message;
      } else if (typeof responseData?.detail === 'string') {
        message = responseData.detail;
      } else if (Array.isArray(responseData?.errors)) {
        message = responseData.errors.join(', ');
      } else if (typeof responseData?.errors === 'string') {
        message = responseData.errors;
      } else if (typeof responseData === 'string' && responseData.trim().length > 0 && responseData.length < 300) {
        message = responseData.trim();
      }

      const code = responseData?.error?.code || responseData?.code || 'HTTP_ERROR';
      throw new ApiError(message, res.status, code, responseData?.error?.details || responseData?.details);
    }

    // Backend envelope unwrapping if envelope present
    if (responseData && typeof responseData === 'object' && 'data' in responseData) {
      return responseData.data as T;
    }

    return responseData as T;
  } catch (error: any) {
    clearTimeout(timeoutId);

    if (error instanceof ApiError) {
      throw error;
    }

    if (error.name === 'AbortError') {
      throw new ApiError('Request timed out. Please check your network connection.', 408, 'TIMEOUT');
    }

    const isNetworkDown =
      error?.message === 'Failed to fetch' ||
      error?.message === 'Network request failed' ||
      error?.name === 'TypeError';

    const readableMessage = isNetworkDown
      ? `Cannot connect to backend server at ${API_CONFIG.BASE_URL}. Please ensure your Go backend is running on port 8080.`
      : (error?.message || 'Unable to connect to ExamArena servers.');

    throw new ApiError(
      readableMessage,
      0,
      'NETWORK_ERROR'
    );
  }
}


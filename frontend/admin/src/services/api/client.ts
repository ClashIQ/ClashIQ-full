import { API_CONFIG } from '@/constants/config';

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

const ADMIN_TOKEN_KEY = 'examarena_admin_token';
const ADMIN_REFRESH_KEY = 'examarena_admin_refresh';

export const AdminTokenStorage = {
  getAccessToken(): string | null {
    try {
      return sessionStorage.getItem(ADMIN_TOKEN_KEY);
    } catch {
      return null;
    }
  },
  getRefreshToken(): string | null {
    try {
      return localStorage.getItem(ADMIN_REFRESH_KEY) || sessionStorage.getItem(ADMIN_REFRESH_KEY);
    } catch {
      return null;
    }
  },
  setTokens(accessToken: string, refreshToken: string) {
    try {
      sessionStorage.setItem(ADMIN_TOKEN_KEY, accessToken);
      localStorage.setItem(ADMIN_REFRESH_KEY, refreshToken);
      sessionStorage.setItem(ADMIN_REFRESH_KEY, refreshToken);
    } catch {
      // Ignored
    }
  },
  clear() {
    try {
      sessionStorage.removeItem(ADMIN_TOKEN_KEY);
      sessionStorage.removeItem(ADMIN_REFRESH_KEY);
      localStorage.removeItem(ADMIN_REFRESH_KEY);
    } catch {
      // Ignored
    }
  },
};

// In-flight refresh promise mutex to prevent concurrent refresh storms
let refreshPromise: Promise<string | null> | null = null;

async function refreshAdminToken(): Promise<string | null> {
  if (refreshPromise) {
    return refreshPromise;
  }

  refreshPromise = (async () => {
    try {
      const refreshToken = AdminTokenStorage.getRefreshToken();
      if (!refreshToken) {
        AdminTokenStorage.clear();
        return null;
      }

      const res = await fetch(`${API_CONFIG.BASE_URL}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh_token: refreshToken }),
      });

      if (!res.ok) {
        AdminTokenStorage.clear();
        return null;
      }

      const raw = await res.json();
      const data = (raw && typeof raw === 'object' && 'data' in raw) ? raw.data : raw;
      const tokens = data?.tokens || {};
      const newAccess = tokens.access_token || data?.access_token || data?.accessToken;
      const newRefresh = tokens.refresh_token || data?.refresh_token || data?.refreshToken || refreshToken;

      if (newAccess) {
        AdminTokenStorage.setTokens(newAccess, newRefresh);
        return newAccess;
      }

      AdminTokenStorage.clear();
      return null;
    } catch {
      AdminTokenStorage.clear();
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

export async function adminApiClient<T>(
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
    const token = AdminTokenStorage.getAccessToken();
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

    // 401 Unauthorized -> Attempt token rotation via /auth/refresh (PRD 5.2)
    if (res.status === 401 && requiresAuth) {
      const newAccess = await refreshAdminToken();
      if (newAccess) {
        headers.set('Authorization', `Bearer ${newAccess}`);
        res = await fetch(url, {
          ...fetchOptions,
          headers,
        });
      } else {
        throw new ApiError('Admin session expired. Please log in again.', 401, 'UNAUTHORIZED');
      }
    }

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
      } else if (typeof responseData === 'string' && responseData.trim().length > 0 && responseData.length < 300) {
        message = responseData.trim();
      }

      const code = responseData?.error?.code || responseData?.code || 'ADMIN_API_ERROR';
      throw new ApiError(message, res.status, code, responseData?.error?.details || responseData?.details);
    }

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
      throw new ApiError('Admin request timed out.', 408, 'TIMEOUT');
    }

    throw new ApiError(error?.message || 'Unable to connect to Admin backend.', 0, 'NETWORK_ERROR');
  }
}

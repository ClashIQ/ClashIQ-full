import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { TokenStorage } from '@/services/api/storage';
import { authApi } from '@/services/api/auth.api';
import { userApi } from '@/services/api/user.api';
import { API_CONFIG } from '@/constants/config';
import { mockStudentProfile } from '@/mock/dashboard.mock';
import type { UserProfile, LoginRequest, RegisterRequest } from '@/types/api';

interface AuthContextType {
  user: UserProfile | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (data: LoginRequest) => Promise<void>;
  register: (data: RegisterRequest) => Promise<void>;
  registerMock: (data: RegisterRequest) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  updateUserExam: (examId: string, examName: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Initialize auth state on mount
  useEffect(() => {
    async function initAuth() {
      try {
        const token = await TokenStorage.getAccessToken();

        if (token && !API_CONFIG.USE_MOCK) {
          const profile = await userApi.getProfile();
          setUser(profile);
        } else if (API_CONFIG.USE_MOCK) {
          // Mock mode: provide initial profile
          setUser({
            id: mockStudentProfile.id,
            name: mockStudentProfile.name,
            email: 'ravi@example.com',
            role: 'student',
            xp: mockStudentProfile.currentXp,
            level: mockStudentProfile.level,
            rating: 1420,
            activeExamId: mockStudentProfile.activeExamId,
            activeExamName: mockStudentProfile.activeExamName,
            isActive: true,
            avatarUrl: null,
            createdAt: '2026-01-01T00:00:00Z',
          });
        }
      } catch {
        // Fallback or unauthenticated
        await TokenStorage.clearAuth();
        setUser(null);
      } finally {
        setIsLoading(false);
      }
    }

    initAuth();
  }, []);

  const login = async (data: LoginRequest) => {
    setIsLoading(true);
    try {
      if (API_CONFIG.USE_MOCK) {
        setUser({
          id: mockStudentProfile.id,
          name: mockStudentProfile.name,
          email: data.email,
          role: 'student',
          xp: mockStudentProfile.currentXp,
          level: mockStudentProfile.level,
          rating: 1420,
          activeExamId: mockStudentProfile.activeExamId,
          activeExamName: mockStudentProfile.activeExamName,
          isActive: true,
          avatarUrl: null,
          language: 'en',
          createdAt: '2026-01-01T00:00:00Z',
        });
        return;
      }

      await authApi.login(data);
      // Always fetch fresh profile after login — it has the full active_exam object
      try {
        const profile = await userApi.getProfile();
        setUser(profile);
      } catch {
        // If profile fetch fails, we still have auth tokens saved — user logged in
        setUser(null);
      }
    } catch (err) {
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (data: RegisterRequest) => {
    setIsLoading(true);
    try {
      if (API_CONFIG.USE_MOCK) {
        const mockUser: UserProfile = {
          id: `usr_${Date.now()}`,
          name: data.name,
          email: data.email,
          role: 'student',
          xp: 0,
          level: 1,
          rating: 1200,
          activeExamId: null,
          isActive: true,
          avatarUrl: null,
          language: data.preferred_language || 'en',
          createdAt: new Date().toISOString(),
        };
        setUser(mockUser);
        return;
      }

      await authApi.register(data);
      // Always fetch fresh profile after registration
      try {
        const profile = await userApi.getProfile();
        setUser(profile);
      } catch {
        setUser(null);
      }
    } catch (err) {
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const registerMock = async (data: RegisterRequest) => {
    const mockUser: UserProfile = {
      id: `usr_offline_${Date.now()}`,
      name: data.name,
      email: data.email,
      role: 'student',
      xp: 0,
      level: 1,
      rating: 1200,
      activeExamId: null,
      isActive: true,
      avatarUrl: null,
      language: data.preferred_language || 'en',
      createdAt: new Date().toISOString(),
    };
    setUser(mockUser);
  };

  const logout = async () => {
    setIsLoading(true);
    try {
      await authApi.logout();
    } finally {
      setUser(null);
      setIsLoading(false);
    }
  };

  const refreshUser = useCallback(async () => {
    try {
      const profile = await userApi.getProfile();
      setUser(profile);
    } catch {
      // Ignored
    }
  }, []);

  const updateUserExam = async (examId: string, examName: string) => {
    if (!API_CONFIG.USE_MOCK) {
      const res = await userApi.switchActiveExam(examId);
      setUser(res.user);
    } else {
      setUser((prev) =>
        prev
          ? {
              ...prev,
              activeExamId: examId,
              activeExamName: examName,
            }
          : null
      );
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: !!user,
        login,
        register,
        registerMock,
        logout,
        refreshUser,
        updateUserExam,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

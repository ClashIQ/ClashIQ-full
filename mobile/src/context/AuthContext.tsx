import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { TokenStorage } from '@/services/api/storage';
import { authApi } from '@/services/api/auth.api';
import { userApi } from '@/services/api/user.api';
import { API_CONFIG } from '@/constants/config';
import { mockStudentProfile } from '@/mock/dashboard.mock';
import type {
  UserProfile,
  LoginRequest,
  RegisterRequest,
  AuthResponse,
  SendOtpResponse,
  VerifyOtpResponse,
} from '@/types/api';

interface AuthContextType {
  user: UserProfile | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  isEmailVerified: boolean;
  isVerificationModalVisible: boolean;
  verificationEmail: string;
  login: (data: LoginRequest) => Promise<AuthResponse | void>;
  register: (data: RegisterRequest) => Promise<AuthResponse | void>;
  registerMock: (data: RegisterRequest) => Promise<void>;
  googleLogin: (idToken: string) => Promise<AuthResponse>;
  sendOtp: (email?: string) => Promise<SendOtpResponse>;
  verifyOtp: (otp: string, email?: string) => Promise<VerifyOtpResponse>;
  openVerificationModal: (email?: string) => void;
  closeVerificationModal: () => void;
  setEmailVerified: (verified: boolean) => void;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  updateUserExam: (examId: string, examName: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isVerificationModalVisible, setIsVerificationModalVisible] = useState<boolean>(false);
  const [verificationEmail, setVerificationEmail] = useState<string>('');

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
            isEmailVerified: true,
            is_email_verified: true,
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
        const mockUser: UserProfile = {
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
          isEmailVerified: true,
          is_email_verified: true,
          avatarUrl: null,
          language: 'en',
          createdAt: '2026-01-01T00:00:00Z',
        };
        setUser(mockUser);
        return;
      }

      const res = await authApi.login(data);
      // Always fetch fresh profile after login — it has the full active_exam object
      try {
        const profile = await userApi.getProfile();
        setUser(profile);
      } catch {
        // If profile fetch fails, fallback to user returned from login
        setUser(res.user);
      }
      return res;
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
          isEmailVerified: false,
          is_email_verified: false,
          avatarUrl: null,
          language: data.preferred_language || 'en',
          createdAt: new Date().toISOString(),
        };
        setUser(mockUser);
        setVerificationEmail(data.email);
        return;
      }

      const res = await authApi.register(data);
      setVerificationEmail(data.email);
      try {
        const profile = await userApi.getProfile();
        setUser(profile);
      } catch {
        setUser(res.user);
      }
      return res;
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
      isEmailVerified: false,
      is_email_verified: false,
      avatarUrl: null,
      language: data.preferred_language || 'en',
      createdAt: new Date().toISOString(),
    };
    setUser(mockUser);
    setVerificationEmail(data.email);
  };

  const googleLogin = async (idToken: string): Promise<AuthResponse> => {
    setIsLoading(true);
    try {
      if (API_CONFIG.USE_MOCK) {
        const mockUser: UserProfile = {
          id: `usr_google_${Date.now()}`,
          name: 'Google User',
          email: 'google.aspirant@example.com',
          role: 'student',
          xp: 0,
          level: 1,
          rating: 1200,
          activeExamId: null,
          isActive: true,
          isEmailVerified: true,
          is_email_verified: true,
          avatarUrl: null,
          language: 'en',
          createdAt: new Date().toISOString(),
        };
        setUser(mockUser);
        return {
          user: mockUser,
          accessToken: 'mock_access_token',
          refreshToken: 'mock_refresh_token',
          message: 'Google sign-in successful',
        };
      }

      const res = await authApi.googleSignIn(idToken);
      try {
        const profile = await userApi.getProfile();
        setUser(profile);
      } catch {
        setUser(res.user);
      }
      return res;
    } finally {
      setIsLoading(false);
    }
  };

  const sendOtp = async (targetEmail?: string): Promise<SendOtpResponse> => {
    const emailToSend = targetEmail || verificationEmail || user?.email;
    if (!emailToSend) {
      throw new Error('Email address is required to send verification code.');
    }

    if (API_CONFIG.USE_MOCK) {
      return {
        message: 'Verification code sent to your email',
        email: emailToSend,
        dev_otp: '123456',
      };
    }

    return await authApi.sendEmailOtp(emailToSend);
  };

  const verifyOtp = async (otp: string, targetEmail?: string): Promise<VerifyOtpResponse> => {
    const emailToVerify = targetEmail || verificationEmail || user?.email;
    if (!emailToVerify) {
      throw new Error('Email address is required to verify code.');
    }

    if (API_CONFIG.USE_MOCK) {
      if (otp === '123456' || otp.length === 6) {
        setEmailVerified(true);
        return {
          message: 'Email verified successfully',
          is_email_verified: true,
        };
      }
      throw new Error('Invalid verification code.');
    }

    const res = await authApi.verifyEmailOtp(emailToVerify, otp);
    if (res.is_email_verified || res.isEmailVerified) {
      setEmailVerified(true);
    }
    return res;
  };

  const openVerificationModal = (email?: string) => {
    if (email) {
      setVerificationEmail(email);
    } else if (user?.email) {
      setVerificationEmail(user.email);
    }
    setIsVerificationModalVisible(true);
  };

  const closeVerificationModal = () => {
    setIsVerificationModalVisible(false);
  };

  const setEmailVerified = (verified: boolean) => {
    setUser((prev) => {
      if (!prev) return null;
      return {
        ...prev,
        isEmailVerified: verified,
        is_email_verified: verified,
      };
    });
  };

  const logout = async () => {
    setIsLoading(true);
    try {
      await authApi.logout();
    } finally {
      setUser(null);
      setIsVerificationModalVisible(false);
      setVerificationEmail('');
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

  const isEmailVerified = Boolean(
    user?.isEmailVerified || user?.is_email_verified
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: !!user,
        isEmailVerified,
        isVerificationModalVisible,
        verificationEmail,
        login,
        register,
        registerMock,
        googleLogin,
        sendOtp,
        verifyOtp,
        openVerificationModal,
        closeVerificationModal,
        setEmailVerified,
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

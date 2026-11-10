import React, { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '@/context/AuthContext';
import { Colors, Spacing, Typography } from '@/constants/theme';
import type { AuthResponse } from '@/types/api';

export interface GoogleSignInButtonProps {
  mode?: 'signin' | 'continue';
  theme?: 'dark' | 'light';
  onSuccess?: (response: AuthResponse) => void;
  onError?: (message: string) => void;
}

export function useGoogleSession({ onSuccess, onError }: GoogleSignInButtonProps) {
  const { googleLogin } = useAuth();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const submitting = useRef(false);
  const mounted = useRef(true);
  const callbacks = useRef({ googleLogin, onSuccess, onError });

  useEffect(() => {
    callbacks.current = { googleLogin, onSuccess, onError };
  }, [googleLogin, onSuccess, onError]);

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  const reportError = useCallback((cause: unknown) => {
    if (!mounted.current) return;
    const message = cause instanceof Error ? cause.message : 'Google sign-in failed. Please try again.';
    setError(message);
    callbacks.current.onError?.(message);
  }, []);

  const finish = useCallback(async (idToken: string) => {
    if (submitting.current) return;
    if (!idToken.trim()) throw new Error('Google did not return a sign-in credential. Please try again.');
    submitting.current = true;
    setBusy(true);
    setError(null);
    try {
      const response = await callbacks.current.googleLogin(idToken);
      if (!mounted.current) return;
      if (callbacks.current.onSuccess) callbacks.current.onSuccess(response);
      else router.replace(response.user.activeExamId ? '/(tabs)' : '/select-exam');
    } finally {
      submitting.current = false;
      if (mounted.current) setBusy(false);
    }
  }, [router]);

  return { busy, setBusy, finish, reportError, error, clearError: () => setError(null) };
}

export function GoogleSignInFrame({ children, error }: { children: React.ReactNode; error: string | null }) {
  return (
    <View style={styles.wrapper}>
      <View style={styles.divider}>
        <View style={styles.line} /><Text style={styles.or}>OR</Text><View style={styles.line} />
      </View>
      {children}
      {error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { width: '100%', marginVertical: Spacing[2] },
  divider: { flexDirection: 'row', alignItems: 'center', marginVertical: Spacing[3], gap: Spacing[3] },
  line: { flex: 1, height: 1, backgroundColor: Colors.border.default },
  or: { ...Typography.caption, color: Colors.text.muted, fontWeight: '700', letterSpacing: 1 },
  error: { ...Typography.caption, color: Colors.text.secondary, marginTop: Spacing[2] },
});

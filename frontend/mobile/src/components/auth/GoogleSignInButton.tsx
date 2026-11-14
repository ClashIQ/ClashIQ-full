import React, { useRef } from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Radius, Spacing, Typography } from '@/constants/theme';
import { signInWithGoogle } from '@/services/auth/google';
import { GoogleSignInFrame, useGoogleSession, type GoogleSignInButtonProps } from './GoogleSignIn.shared';

export function GoogleSignInButton(props: GoogleSignInButtonProps) {
  const { mode = 'continue', theme = 'light' } = props;
  const { busy, setBusy, finish, reportError, error, clearError } = useGoogleSession(props);
  const pending = useRef(false);
  const isDark = theme === 'dark';

  const handlePress = async () => {
    if (pending.current) return;
    pending.current = true;
    clearError();
    setBusy(true);
    try {
      const idToken = await signInWithGoogle();
      if (idToken) await finish(idToken);
    } catch (cause) {
      reportError(cause);
    } finally {
      pending.current = false;
      setBusy(false);
    }
  };

  return (
    <GoogleSignInFrame error={props.onError ? null : error}>
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel={mode === 'signin' ? 'Sign in with Google' : 'Continue with Google'}
        accessibilityState={{ disabled: busy, busy }}
        style={[styles.button, isDark && styles.dark, busy && styles.disabled]}
        onPress={handlePress}
        disabled={busy}
        activeOpacity={0.85}
      >
        {busy ? <ActivityIndicator color={isDark ? '#FFFFFF' : '#342017'} /> : (
          <>
            <Ionicons name="logo-google" size={18} color={isDark ? Colors.text.primary : '#4285F4'} />
            <Text style={[styles.label, isDark && styles.darkLabel]}>
              {mode === 'signin' ? 'Sign in with Google' : 'Continue with Google'}
            </Text>
          </>
        )}
      </TouchableOpacity>
    </GoogleSignInFrame>
  );
}

const styles = StyleSheet.create({
  button: {
    height: 50, borderRadius: Radius.full, flexDirection: 'row', gap: Spacing[2],
    alignItems: 'center', justifyContent: 'center',
    paddingHorizontal: Spacing[4], borderWidth: 1, backgroundColor: '#FFFFFF', borderColor: '#E5E7EB',
  },
  dark: { backgroundColor: Colors.background.secondary, borderColor: Colors.border.default },
  disabled: { opacity: 0.7 },
  label: { ...Typography.button, fontSize: 15, color: '#342017' },
  darkLabel: { color: Colors.text.primary },
});

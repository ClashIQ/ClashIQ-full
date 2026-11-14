import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { loadGoogleIdentity } from '@/services/auth/google.web';
import { Colors, Radius, Spacing, Typography } from '@/constants/theme';
import { GoogleSignInFrame, useGoogleSession, type GoogleSignInButtonProps } from './GoogleSignIn.shared';

export function GoogleSignInButton(props: GoogleSignInButtonProps) {
  const { mode = 'continue', theme = 'light' } = props;
  const { busy, finish, reportError, error } = useGoogleSession(props);
  const container = useRef<HTMLDivElement>(null);
  const [loading, setLoading] = useState(true);
  const [retry, setRetry] = useState(0);
  const clientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID?.trim();
  const isDark = theme === 'dark';

  useEffect(() => {
    if (!clientId) return;
    let active = true;
    loadGoogleIdentity().then((google) => {
      if (!active || !container.current) return;
      google.initialize({
        client_id: clientId, auto_select: false, ux_mode: 'popup',
        callback: (response) => {
          if (active) void finish(response.credential ?? '').catch(reportError);
        },
      });
      container.current.replaceChildren();
      google.renderButton(container.current, {
        type: 'standard', theme: theme === 'dark' ? 'filled_black' : 'outline', size: 'large',
        text: mode === 'signin' ? 'signin_with' : 'continue_with',
        width: Math.min(container.current.clientWidth || 320, 400),
      });
      setLoading(false);
    }).catch((cause: unknown) => {
      if (active) { setLoading(false); reportError(cause); }
    });
    return () => { active = false; };
  }, [clientId, mode, theme, retry, finish, reportError]);

  return (
    <GoogleSignInFrame error={props.onError ? null : error}>
      {!clientId ? (
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={mode === 'signin' ? 'Sign in with Google' : 'Continue with Google'}
          style={[styles.button, isDark && styles.darkButton]}
          onPress={() => reportError(new Error('Google sign-in is not configured yet. Please use email and password.'))}
        >
          <Ionicons name="logo-google" size={18} color={isDark ? Colors.text.primary : '#4285F4'} />
          <Text style={[styles.label, isDark && styles.darkLabel]}>
            {mode === 'signin' ? 'Sign in with Google' : 'Continue with Google'}
          </Text>
        </TouchableOpacity>
      ) : (
        <View style={{ alignItems: 'center', minHeight: 44 }}>
          <div ref={container} aria-busy={busy} style={{ width: '100%', pointerEvents: busy ? 'none' : 'auto' }} />
          {(busy || loading) && <ActivityIndicator color={Colors.accent.blue} />}
          {!loading && error && (
            <TouchableOpacity accessibilityRole="button" onPress={() => { setLoading(true); setRetry(value => value + 1); }}>
              <Text style={{ color: Colors.accent.blue }}>Try Google sign-in again</Text>
            </TouchableOpacity>
          )}
        </View>
      )}
    </GoogleSignInFrame>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 50,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing[2],
    paddingHorizontal: Spacing[4],
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
  },
  darkButton: {
    borderColor: Colors.border.default,
    backgroundColor: Colors.background.secondary,
  },
  label: {
    ...Typography.button,
    fontSize: 15,
    color: '#342017',
  },
  darkLabel: {
    color: Colors.text.primary,
  },
});

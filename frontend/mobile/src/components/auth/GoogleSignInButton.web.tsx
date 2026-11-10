import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Text, TouchableOpacity, View } from 'react-native';
import { loadGoogleIdentity } from '@/services/auth/google.web';
import { Colors } from '@/constants/theme';
import { GoogleSignInFrame, useGoogleSession, type GoogleSignInButtonProps } from './GoogleSignIn.shared';

export function GoogleSignInButton(props: GoogleSignInButtonProps) {
  const { mode = 'continue', theme = 'light' } = props;
  const { busy, finish, reportError, error } = useGoogleSession(props);
  const container = useRef<HTMLDivElement>(null);
  const [loading, setLoading] = useState(true);
  const [retry, setRetry] = useState(0);
  const clientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID?.trim();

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
        <Text style={{ color: Colors.text.secondary }}>Google sign-in is not available yet. Please use email and password.</Text>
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

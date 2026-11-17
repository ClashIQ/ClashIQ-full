import React, { useCallback, useEffect, useState } from 'react';
import { AppState, Platform, View } from 'react-native';
import { DarkTheme, ThemeProvider, Stack } from 'expo-router';
import { Head } from 'expo-router/head';
import { StatusBar } from 'expo-status-bar';
import { Colors } from '@/constants/theme';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { UnverifiedEmailBanner } from '@/components/auth/UnverifiedEmailBanner';
import { EmailVerificationModal } from '@/components/auth/EmailVerificationModal';
import { BrainClashSplash, holdNativeSplash } from '@/components/common/BrainClashSplash';

holdNativeSplash();

const ExamArenaTheme = {
  ...DarkTheme,
  dark: true,
  colors: {
    ...DarkTheme.colors,
    primary: Colors.accent.blue,
    background: Colors.background.primary,
    card: Colors.background.secondary,
    text: Colors.text.primary,
    border: Colors.border.default,
    notification: Colors.accent.purple,
  },
};

function RootNavigationLayout() {
  const [splash, setSplash] = useState({ run: 0, visible: Platform.OS !== 'web' });
  const finishSplash = useCallback(() => {
    setSplash((current) => current.run === splash.run ? { ...current, visible: false } : current);
  }, [splash.run]);

  useEffect(() => {
    if (Platform.OS === 'web') return;

    let wasBackgrounded = AppState.currentState === 'background';
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'background') wasBackgrounded = true;
      if (state === 'active' && wasBackgrounded) {
        wasBackgrounded = false;
        setSplash((current) => ({ run: current.run + 1, visible: true }));
      }
    });

    return () => subscription.remove();
  }, []);
  const {
    isVerificationModalVisible,
    verificationEmail,
    closeVerificationModal,
    user,
  } = useAuth();

  return (
    <View style={{ flex: 1, backgroundColor: Colors.background.primary }}>
      <StatusBar style="light" />
      {/* Persistent non-blocking banner (PRD 3.5 & Checklist) */}
      <UnverifiedEmailBanner />

      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: {
            backgroundColor: Colors.background.primary,
          },
        }}
      >
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      </Stack>

      {/* Global Email Verification Modal */}
      <EmailVerificationModal
        visible={isVerificationModalVisible}
        email={verificationEmail || user?.email || ''}
        onClose={closeVerificationModal}
        onSuccess={closeVerificationModal}
      />
      {splash.visible && <BrainClashSplash key={splash.run} onFinish={finishSplash} />}
    </View>
  );
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <ThemeProvider value={ExamArenaTheme}>
        <>
          <Head>
            <title>ClashIQ</title>
            <link rel="icon" href="/favicon.ico" />
          </Head>
          <RootNavigationLayout />
        </>
      </ThemeProvider>
    </AuthProvider>
  );
}


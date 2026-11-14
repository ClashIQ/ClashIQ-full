import React from 'react';
import { View } from 'react-native';
import { DarkTheme, ThemeProvider, Stack } from 'expo-router';
import { Head } from 'expo-router/head';
import { StatusBar } from 'expo-status-bar';
import { Colors } from '@/constants/theme';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { UnverifiedEmailBanner } from '@/components/auth/UnverifiedEmailBanner';
import { EmailVerificationModal } from '@/components/auth/EmailVerificationModal';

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

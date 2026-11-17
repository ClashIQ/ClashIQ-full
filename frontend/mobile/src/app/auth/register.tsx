import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Radius, Spacing, Typography } from '@/constants/theme';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import { useAuth } from '@/context/AuthContext';
import { EmailVerificationModal } from '@/components/auth/EmailVerificationModal';
import { GoogleSignInButton } from '@/components/auth/GoogleSignInButton';

export default function RegisterScreen() {
  const router = useRouter();
  const { register, registerMock } = useAuth();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [language, setLanguage] = useState<'en' | 'hi'>('en');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isNetworkError, setIsNetworkError] = useState(false);
  const [showOtpModal, setShowOtpModal] = useState(false);
  const [devOtp, setDevOtp] = useState<string | undefined>(undefined);

  const handleRegister = async () => {
    setErrorMessage(null);
    setIsNetworkError(false);

    const trimmedName = name.trim();
    const trimmedEmail = email.trim().toLowerCase();

    if (!trimmedName) {
      setErrorMessage('Please enter your full name.');
      return;
    }
    if (!trimmedEmail) {
      setErrorMessage('Please enter your email address.');
      return;
    }
    if (!/\S+@\S+\.\S+/.test(trimmedEmail)) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }
    if (!password || password.length < 8) {
      setErrorMessage('Password must be at least 8 characters long.');
      return;
    }

    setIsLoading(true);
    try {
      const res: any = await register({
        name: trimmedName,
        email: trimmedEmail,
        password,
        preferred_language: language,
      });

      // HTTP 201 Success -> Open OTP Verification Modal (PRD Journey 1)
      if (res?.dev_otp || res?.devOtp) {
        setDevOtp(res.dev_otp || res.devOtp);
      }
      setShowOtpModal(true);
    } catch (err: any) {
      if (__DEV__) {
        console.error('[Registration failed]', err);
      }
      const isNet = err.code === 'NETWORK_ERROR' || err.message?.includes('Cannot connect');
      setIsNetworkError(Boolean(isNet));
      setErrorMessage(err.message || 'Registration failed. Please check your network and details.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleOfflineRegister = async () => {
    await registerMock({
      name: name.trim() || 'Aspirant',
      email: email.trim().toLowerCase() || 'aspirant@example.com',
      password: password || 'SecurePass123!',
      preferred_language: language,
    });
    setDevOtp('123456');
    setShowOtpModal(true);
  };

  const handleOtpVerified = () => {
    setShowOtpModal(false);
    // SuccessState -> OnboardingExamSelection (PRD Journey 1)
    router.replace('/select-exam' as any);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="light" />
      <KeyboardAvoidingView
        behavior={
          Platform.OS === 'ios'
            ? 'padding'
            : Platform.OS === 'android'
            ? 'height'
            : undefined
        }
        style={styles.container}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.iconCircle}>
              <Ionicons name="person-add" size={28} color={Colors.accent.purple} />
            </View>
            <Badge label="START YOUR JOURNEY" variant="blue" />
            <Text style={styles.title}>Join ClashIQ</Text>
            <Text style={styles.subtitle}>
              Compete with lakhs of aspirants, track accuracy, and boost your exam scores
            </Text>
          </View>

          {/* Form Card */}
          <View style={styles.formCard}>
            {errorMessage && (
              <View style={styles.errorBox}>
                <Ionicons name="alert-circle" size={18} color={Colors.status.error} style={{ marginTop: 2 }} />
                <View style={{ flex: 1, gap: 6 }}>
                  <Text style={styles.errorText}>{errorMessage}</Text>
                  {isNetworkError && (
                    <TouchableOpacity
                      onPress={handleOfflineRegister}
                      style={styles.offlineBtn}
                      activeOpacity={0.8}
                    >
                      <Text style={styles.offlineBtnText}>⚡ Continue in Offline Demo Mode</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            )}

            {/* Name Field */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Full Name</Text>
              <View style={styles.inputWrapper}>
                <Ionicons name="person-outline" size={18} color={Colors.text.muted} />
                <TextInput
                  style={styles.textInput}
                  placeholder="Ravi Kumar"
                  placeholderTextColor={Colors.text.muted}
                  value={name}
                  onChangeText={(val) => {
                    setName(val);
                    setErrorMessage(null);
                  }}
                  autoCapitalize="words"
                />
              </View>
            </View>

            {/* Email Field */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Email Address</Text>
              <View style={styles.inputWrapper}>
                <Ionicons name="mail-outline" size={18} color={Colors.text.muted} />
                <TextInput
                  style={styles.textInput}
                  placeholder="aspirant@example.com"
                  placeholderTextColor={Colors.text.muted}
                  value={email}
                  onChangeText={(val) => {
                    setEmail(val);
                    setErrorMessage(null);
                  }}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                />
              </View>
            </View>

            {/* Password Field */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Password (Min. 8 characters)</Text>
              <View style={styles.inputWrapper}>
                <Ionicons name="lock-closed-outline" size={18} color={Colors.text.muted} />
                <TextInput
                  style={styles.textInput}
                  placeholder="••••••••"
                  placeholderTextColor={Colors.text.muted}
                  value={password}
                  onChangeText={(val) => {
                    setPassword(val);
                    setErrorMessage(null);
                  }}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                />
                <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                  <Ionicons
                    name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                    size={18}
                    color={Colors.text.muted}
                  />
                </TouchableOpacity>
              </View>
            </View>

            {/* Submit Button */}
            <Button
              title={isLoading ? 'Creating Account...' : 'Create Account'}
              onPress={handleRegister}
              disabled={isLoading}
              variant="purple"
              size="lg"
              icon={
                isLoading ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />
                )
              }
              iconPosition="right"
            />

            {/* Google Sign-In Flow (PRD Checklist) */}
            <GoogleSignInButton
              mode="continue"
              theme="dark"
              onError={(err) => setErrorMessage(err)}
            />
          </View>

          {/* Footer: Login Link */}
          <View style={styles.footer}>
            <Text style={styles.footerText}>Already have an account?</Text>
            <TouchableOpacity onPress={() => router.push('/auth/login' as any)}>
              <Text style={styles.footerLink}>Sign In</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* OTP Verification Modal (PRD Journey 1) */}
      <EmailVerificationModal
        visible={showOtpModal}
        email={email.trim().toLowerCase()}
        initialDevOtp={devOtp}
        onSuccess={handleOtpVerified}
        onClose={() => {
          setShowOtpModal(false);
          // If modal is closed without verification, user can still proceed to select-exam or dashboard,
          // and the UnverifiedEmailBanner will persist at the top of the app.
          router.replace('/select-exam' as any);
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background.primary,
  },
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: Spacing[4],
    paddingTop: Spacing[6],
    paddingBottom: Spacing[6],
    gap: Spacing[5],
  },
  header: {
    alignItems: 'center',
    gap: Spacing[2],
  },
  iconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: Colors.background.secondary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: Colors.accent.purple,
    marginBottom: Spacing[1],
  },
  title: {
    ...Typography.display,
    fontSize: 28,
    fontWeight: '900',
    color: Colors.text.primary,
  },
  subtitle: {
    ...Typography.body,
    color: Colors.text.secondary,
    textAlign: 'center',
    lineHeight: 20,
    paddingHorizontal: Spacing[4],
  },
  formCard: {
    backgroundColor: Colors.background.secondary,
    borderRadius: Radius.xl,
    padding: Spacing[5],
    borderWidth: 1.5,
    borderColor: Colors.border.default,
    gap: Spacing[4],
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[2],
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    padding: Spacing[3],
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.status.error,
  },
  errorText: {
    ...Typography.caption,
    color: Colors.status.error,
    flex: 1,
  },
  offlineBtn: {
    marginTop: 4,
    paddingVertical: 6,
    paddingHorizontal: 12,
    backgroundColor: 'rgba(242, 170, 96, 0.2)',
    borderRadius: Radius.sm,
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderColor: Colors.accent.blue,
  },
  offlineBtnText: {
    color: '#FFC88C',
    fontSize: 12,
    fontWeight: '700',
  },
  inputGroup: {
    gap: 6,
  },
  inputLabel: {
    ...Typography.label,
    color: Colors.text.secondary,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[2],
    backgroundColor: Colors.background.primary,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border.default,
    paddingHorizontal: Spacing[3],
    minHeight: 48,
    paddingVertical: Spacing[2],
  },
  textInput: {
    flex: 1,
    color: Colors.text.primary,
    fontSize: Typography.body.fontSize,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: Spacing[2],
    marginTop: Spacing[2],
  },
  footerText: {
    ...Typography.body,
    color: Colors.text.secondary,
  },
  footerLink: {
    ...Typography.body,
    fontWeight: '700',
    color: Colors.accent.purple,
  },
});



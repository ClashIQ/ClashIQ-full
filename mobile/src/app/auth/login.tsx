import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  SafeAreaView,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Radius, Spacing, Typography } from '@/constants/theme';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import { useAuth } from '@/context/AuthContext';
import { API_CONFIG } from '@/constants/config';
import { GoogleSignInButton } from '@/components/auth/GoogleSignInButton';

export default function LoginScreen() {
  const router = useRouter();
  const { login } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleLogin = async () => {
    setErrorMessage(null);

    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail) {
      setErrorMessage('Please enter your email address.');
      return;
    }
    if (!/\S+@\S+\.\S+/.test(trimmedEmail)) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }
    if (!password) {
      setErrorMessage('Please enter your password.');
      return;
    }

    setIsLoading(true);
    try {
      await login({ email: trimmedEmail, password });
      router.replace('/(tabs)' as any);
    } catch (err: any) {
      setErrorMessage(err.message || 'Login failed. Please check your credentials.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleForgotPassword = () => {
    const trimmed = email.trim();
    const promptMsg = trimmed
      ? `Password reset instructions will be sent to ${trimmed}.`
      : 'Please enter your email address to receive password reset instructions.';

    if (Platform.OS === 'web') {
      window.alert(promptMsg);
    } else {
      Alert.alert('Reset Password', promptMsg, [{ text: 'OK' }]);
    }
  };

  const handleSkipToDemo = () => {
    router.replace('/(tabs)' as any);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="light" />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.container}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          {/* Logo & Branding Header */}
          <View style={styles.header}>
            <View style={styles.iconCircle}>
              <Ionicons name="flash" size={32} color={Colors.accent.blue} />
            </View>
            <View style={styles.badgeRow}>
              <Badge label="COMPETITIVE PREP" variant="purple" />
            </View>
            <Text style={styles.title}>ExamArena</Text>
            <Text style={styles.subtitle}>
              Sign in to battle, climb Elo rankings, and conquer your exams
            </Text>
          </View>

          {/* Form Card */}
          <View style={styles.formCard}>
            {/* Error Banner */}
            {errorMessage && (
              <View style={styles.errorBox}>
                <Ionicons name="alert-circle" size={16} color={Colors.status.error} />
                <Text style={styles.errorText}>{errorMessage}</Text>
              </View>
            )}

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
              <View style={styles.labelRow}>
                <Text style={styles.inputLabel}>Password</Text>
                <TouchableOpacity onPress={handleForgotPassword}>
                  <Text style={styles.forgotPasswordText}>Forgot Password?</Text>
                </TouchableOpacity>
              </View>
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

            {/* Submit CTA */}
            <Button
              title={isLoading ? 'Signing In...' : 'Sign In'}
              onPress={handleLogin}
              disabled={isLoading}
              variant="primary"
              size="lg"
              icon={
                isLoading ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Ionicons name="log-in-outline" size={18} color="#FFFFFF" />
                )
              }
            />

            {/* Google Sign-In Flow (PRD 4.3 & Journey 2) */}
            <GoogleSignInButton
              mode="continue"
              theme="dark"
              onSuccess={() => router.replace('/(tabs)' as any)}
              onError={(err) => setErrorMessage(err)}
            />

            {/* Demo / Offline Bypass (Only visible in Dev / Mock mode) */}
            {(API_CONFIG.USE_MOCK || __DEV__) && (
              <TouchableOpacity onPress={handleSkipToDemo} style={styles.demoBtn}>
                <Text style={styles.demoText}>Continue in Demo / Offline Mode →</Text>
              </TouchableOpacity>
            )}
          </View>

          {/* Footer: Register link */}
          <View style={styles.footer}>
            <Text style={styles.footerText}>New to ExamArena?</Text>
            <TouchableOpacity onPress={() => router.push('/auth/register' as any)}>
              <Text style={styles.footerLink}>Create an Account</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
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
    paddingTop: Spacing[8],
    paddingBottom: Spacing[6],
    gap: Spacing[5],
  },
  header: {
    alignItems: 'center',
    gap: Spacing[2],
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: Colors.background.secondary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: Colors.accent.blue,
    marginBottom: Spacing[1],
  },
  badgeRow: {
    marginBottom: 2,
  },
  title: {
    ...Typography.display,
    fontSize: 30,
    fontWeight: '900',
    color: Colors.text.primary,
    letterSpacing: 0.5,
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
  inputGroup: {
    gap: 6,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  forgotPasswordText: {
    ...Typography.caption,
    color: Colors.accent.blueLight,
    fontWeight: '600',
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
    height: 48,
  },
  textInput: {
    flex: 1,
    color: Colors.text.primary,
    fontSize: Typography.body.fontSize,
  },
  demoBtn: {
    alignSelf: 'center',
    paddingVertical: Spacing[2],
  },
  demoText: {
    ...Typography.caption,
    color: Colors.text.muted,
    textDecorationLine: 'underline',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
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
    color: Colors.accent.blue,
  },
});


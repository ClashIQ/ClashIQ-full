import React, { useState } from 'react';
import {
  Image,
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Radius, Spacing, Typography } from '@/constants/theme';
import { Button } from '@/components/common/Button';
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
      <View pointerEvents="none" style={styles.decorationLayer}>
        <View style={[styles.rings, styles.topRings]} />
        <View style={[styles.rings, styles.bottomRings]} />
      </View>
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
          <View style={styles.header}>
            <Image
              source={require('../../../assets/images/bolt-brain-mascot.png')}
              style={styles.mascot}
              resizeMode="contain"
            />
            <Image
              source={require('../../../assets/images/wordmark.png')}
              style={styles.brandWordmark}
              resizeMode="contain"
              accessibilityLabel="ClashIQ. Think. Compete. Conquer."
            />
            <Text style={styles.welcome}>Welcome Back</Text>
            <Text style={styles.subtitle}>Continue your competitive journey</Text>
          </View>

          <View style={styles.divider}>
            <View style={styles.line} />
            <Ionicons name="flash" size={20} color={Colors.accent.blue} />
            <View style={styles.line} />
          </View>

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
              <View style={styles.inputWrapper}>
                <Ionicons name="mail-outline" size={18} color={Colors.accent.blue} />
                <View style={styles.inputDivider} />
                <TextInput
                  style={styles.textInput}
                  placeholder="Email Address"
                  accessibilityLabel="Email Address"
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
              <View style={styles.inputWrapper}>
                <Ionicons name="lock-closed-outline" size={18} color={Colors.accent.blue} />
                <View style={styles.inputDivider} />
                <TextInput
                  style={styles.textInput}
                  placeholder="Password"
                  accessibilityLabel="Password"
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

            <TouchableOpacity onPress={handleForgotPassword} style={styles.forgotPassword}>
              <Text style={styles.forgotPasswordText}>Forgot Password?</Text>
            </TouchableOpacity>

            {/* Submit CTA */}
            <Button
              title={isLoading ? 'Signing In...' : 'Sign In'}
              onPress={handleLogin}
              disabled={isLoading}
              variant="primary"
              size="lg"
              iconPosition="right"
              icon={
                isLoading ? (
                  <ActivityIndicator size="small" color={Colors.background.primary} />
                ) : (
                  <Ionicons name="arrow-forward" size={18} color={Colors.background.primary} />
                )
              }
            />

            {/* Google Sign-In Flow (PRD 4.3 & Journey 2) */}
            <GoogleSignInButton
              mode="continue"
              theme="dark"
              onError={(err) => setErrorMessage(err)}
            />

            {/* Demo / Offline Bypass (Only visible in Dev / Mock mode) */}
            {(API_CONFIG.USE_MOCK || __DEV__) && (
              <TouchableOpacity onPress={handleSkipToDemo} style={styles.demoBtn}>
                <Text style={styles.demoText}>Continue in Demo / Offline Mode â†’</Text>
              </TouchableOpacity>
            )}
          </View>

          {/* Footer: Register link */}
          <View style={styles.footer}>
            <Text style={styles.footerText}>Donâ€™t have an account?</Text>
            <TouchableOpacity onPress={() => router.push('/auth/register' as any)}>
              <Text style={styles.footerLink}>Create Account</Text>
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
  decorationLayer: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    overflow: 'hidden',
  },
  scrollContent: {
    width: '100%',
    maxWidth: 600,
    alignSelf: 'center',
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: Spacing[4],
    paddingVertical: Spacing[6],
    gap: Spacing[3],
  },
  rings: {
    position: 'absolute',
    width: 260,
    height: 260,
    borderRadius: 130,
    borderWidth: 24,
    borderColor: '#342017',
    backgroundColor: '#492818',
  },
  topRings: { top: -174, left: -125 },
  bottomRings: { bottom: -178, right: -122 },
  header: { alignItems: 'center' },
  mascot: { width: 132, height: 132 },
  brandWordmark: { width: 240, height: 101 },
  welcome: { ...Typography.h1, color: Colors.text.primary, marginTop: Spacing[4], textAlign: 'center' },
  subtitle: { ...Typography.bodyLg, color: Colors.text.secondary, textAlign: 'center' },
  divider: { flexDirection: 'row', alignItems: 'center', gap: Spacing[3] },
  line: { flex: 1, height: 1, backgroundColor: Colors.border.default },
  formCard: { gap: Spacing[3] },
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
  forgotPassword: { alignSelf: 'flex-end', paddingVertical: Spacing[1] },
  forgotPasswordText: {
    ...Typography.caption,
    color: Colors.accent.blueLight,
    fontWeight: '600',
  },
  inputDivider: { width: 1, height: 22, backgroundColor: Colors.border.default },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[2],
    backgroundColor: Colors.background.secondary,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: Colors.border.default,
    paddingHorizontal: Spacing[3],
    minHeight: 50,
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
    color: Colors.accent.blue,
  },
});



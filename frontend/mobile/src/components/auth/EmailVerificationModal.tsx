import React, { useState, useEffect, useRef } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Radius, Spacing, Typography } from '@/constants/theme';
import { OtpInput } from './OtpInput';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/common/Button';

interface EmailVerificationModalProps {
  visible: boolean;
  email: string;
  initialDevOtp?: string;
  onSuccess?: () => void;
  onClose?: () => void;
}

export const EmailVerificationModal: React.FC<EmailVerificationModalProps> = ({
  visible,
  email,
  initialDevOtp,
  onSuccess,
  onClose,
}) => {
  const { verifyOtp, sendOtp } = useAuth();

  const [digits, setDigits] = useState<string[]>(Array(6).fill(''));
  const [cooldown, setCooldown] = useState<number>(60);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [isResending, setIsResending] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [devOtp, setDevOtp] = useState<string | undefined>(initialDevOtp);

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Initialize countdown on modal open
  useEffect(() => {
    if (visible) {
      setDigits(Array(6).fill(''));
      setErrorMessage(null);
      setInfoMessage(null);
      setCooldown(60);
      if (initialDevOtp) {
        setDevOtp(initialDevOtp);
      }
    }
  }, [visible, initialDevOtp]);

  // Handle 60s cooldown countdown
  useEffect(() => {
    if (!visible) return;

    if (cooldown > 0) {
      timerRef.current = setTimeout(() => {
        setCooldown((prev) => prev - 1);
      }, 1000);
    }

    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, [cooldown, visible]);

  const handleVerify = async (otpToVerify?: string) => {
    const code = otpToVerify || digits.join('');
    setErrorMessage(null);
    setInfoMessage(null);

    if (code.length !== 6) {
      setErrorMessage('Please enter all 6 digits of the verification code.');
      return;
    }

    setIsSubmitting(true);
    try {
      await verifyOtp(code, email);
      setInfoMessage('Email verified successfully!');
      setTimeout(() => {
        if (onSuccess) {
          onSuccess();
        } else if (onClose) {
          onClose();
        }
      }, 600);
    } catch (err: any) {
      const codeType = err?.code;
      if (codeType === 'VALIDATION_ERROR') {
        setErrorMessage('Code must be 6 digits.');
      } else if (codeType === 'INVALID_OTP') {
        setErrorMessage('Invalid verification code. Please check and try again.');
      } else if (codeType === 'OTP_EXPIRED') {
        setErrorMessage('Verification code has expired. Please request a new code.');
      } else if (codeType === 'MAX_ATTEMPTS') {
        setErrorMessage('Exceeded 5 failed attempts. This code has been invalidated. Please resend.');
      } else {
        setErrorMessage(err?.message || 'Verification failed. Please check the code.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResendOtp = async () => {
    if (cooldown > 0 || isResending) return;

    setIsResending(true);
    setErrorMessage(null);
    setInfoMessage(null);

    try {
      const res = await sendOtp(email);
      setCooldown(60);
      setDigits(Array(6).fill(''));
      setInfoMessage(res.message || 'New verification code sent to your email.');
      if (res.dev_otp) {
        setDevOtp(res.dev_otp);
      }
    } catch (err: any) {
      if (err?.code === 'OTP_COOLDOWN') {
        setErrorMessage('Please wait before requesting another verification code.');
      } else {
        setErrorMessage(err?.message || 'Failed to resend code. Please try again.');
      }
    } finally {
      setIsResending(false);
    }
  };

  const handleQuickFillDevOtp = () => {
    if (!devOtp || devOtp.length !== 6) return;
    const splitDigits = devOtp.split('');
    setDigits(splitDigits);
    handleVerify(devOtp);
  };

  // Format seconds to mm:ss format (e.g. 00:45)
  const formatTimer = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.overlay}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
        <View style={styles.modalCard}>
          {/* Close button */}
          {onClose && (
            <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
              <Ionicons name="close" size={20} color={Colors.text.secondary} />
            </TouchableOpacity>
          )}

          {/* Icon Header */}
          <View style={styles.iconCircle}>
            <Ionicons name="mail-unread-outline" size={30} color={Colors.accent.blue} />
          </View>

          {/* Modal Header */}
          <Text style={styles.title}>Verify Your Email</Text>
          <Text style={styles.subtitle}>
            We've sent a 6-digit verification code to
          </Text>
          <Text style={styles.emailHighlight}>{email || 'your email'}</Text>

          {/* Dev OTP Helper Banner (For rapid dev & testing) */}
          {devOtp && (
            <View style={styles.devOtpContainer}>
              <View style={styles.devOtpBadge}>
                <Ionicons name="code-slash" size={14} color={Colors.status.warning} />
                <Text style={styles.devOtpLabel}>Dev OTP: </Text>
                <Text style={styles.devOtpValue}>{devOtp}</Text>
              </View>
              <TouchableOpacity
                onPress={handleQuickFillDevOtp}
                style={styles.quickFillBtn}
              >
                <Text style={styles.quickFillText}>Auto-Fill & Verify</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Error Message */}
          {errorMessage && (
            <View style={styles.errorBox}>
              <Ionicons name="alert-circle" size={16} color={Colors.status.error} />
              <Text style={styles.errorText}>{errorMessage}</Text>
            </View>
          )}

          {/* Success / Info Message */}
          {infoMessage && (
            <View style={styles.infoBox}>
              <Ionicons name="checkmark-circle" size={16} color={Colors.status.success} />
              <Text style={styles.infoText}>{infoMessage}</Text>
            </View>
          )}

          {/* 6-Digit OTP Box (PRD 4.1) */}
          <OtpInput
            value={digits}
            onChange={(newDigits) => {
              setDigits(newDigits);
              setErrorMessage(null);
            }}
            onComplete={(code) => handleVerify(code)}
            disabled={isSubmitting}
            hasError={Boolean(errorMessage)}
          />

          {/* Resend OTP Countdown Timer (PRD 4.2) */}
          <View style={styles.resendSection}>
            {cooldown > 0 ? (
              <Text style={styles.timerMutedText}>
                Resend code in {formatTimer(cooldown)}
              </Text>
            ) : (
              <TouchableOpacity
                onPress={handleResendOtp}
                disabled={isResending}
                style={styles.resendBtn}
              >
                {isResending ? (
                  <ActivityIndicator size="small" color={Colors.accent.blue} />
                ) : (
                  <Text style={styles.resendActiveText}>Resend Code</Text>
                )}
              </TouchableOpacity>
            )}
          </View>

          {/* Action Button */}
          <View style={styles.actions}>
            <Button
              title={isSubmitting ? 'Verifying...' : 'Verify Code'}
              onPress={() => handleVerify()}
              disabled={isSubmitting || digits.join('').length !== 6}
              variant="primary"
              size="lg"
              icon={
                isSubmitting ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Ionicons name="shield-checkmark-outline" size={18} color="#FFFFFF" />
                )
              }
            />
          </View>
        </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(5, 8, 18, 0.82)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing[4],
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalCard: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: Colors.background.secondary,
    borderRadius: Radius.xl,
    padding: Spacing[6],
    borderWidth: 1.5,
    borderColor: Colors.border.default,
    alignItems: 'center',
    position: 'relative',
  },
  closeBtn: {
    position: 'absolute',
    top: Spacing[4],
    right: Spacing[4],
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.background.tertiary,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  iconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: Colors.background.tertiary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: Colors.accent.blue,
    marginBottom: Spacing[3],
  },
  title: {
    ...Typography.h2,
    color: Colors.text.primary,
    marginBottom: Spacing[1],
    textAlign: 'center',
  },
  subtitle: {
    ...Typography.body,
    color: Colors.text.secondary,
    textAlign: 'center',
  },
  emailHighlight: {
    ...Typography.body,
    fontWeight: '700',
    color: Colors.accent.blueLight,
    textAlign: 'center',
    marginBottom: Spacing[3],
  },
  devOtpContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(245, 158, 11, 0.1)',
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.status.warning,
    paddingVertical: 6,
    paddingHorizontal: 10,
    marginBottom: Spacing[3],
    width: '100%',
  },
  devOtpBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  devOtpLabel: {
    ...Typography.caption,
    color: Colors.status.warning,
    fontWeight: '600',
  },
  devOtpValue: {
    ...Typography.caption,
    color: Colors.text.primary,
    fontWeight: '800',
    letterSpacing: 1.5,
  },
  quickFillBtn: {
    backgroundColor: 'rgba(245, 158, 11, 0.25)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radius.sm,
  },
  quickFillText: {
    ...Typography.caption,
    color: Colors.status.warning,
    fontWeight: '700',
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
    marginBottom: Spacing[3],
    width: '100%',
  },
  errorText: {
    ...Typography.caption,
    color: Colors.status.error,
    flex: 1,
  },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[2],
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
    padding: Spacing[3],
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.status.success,
    marginBottom: Spacing[3],
    width: '100%',
  },
  infoText: {
    ...Typography.caption,
    color: Colors.status.success,
    flex: 1,
  },
  resendSection: {
    marginVertical: Spacing[3],
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 28,
  },
  timerMutedText: {
    ...Typography.caption,
    color: Colors.text.muted,
    fontWeight: '500',
  },
  resendBtn: {
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  resendActiveText: {
    ...Typography.body,
    fontWeight: '600',
    color: Colors.accent.blue,
    textDecorationLine: 'underline',
  },
  actions: {
    width: '100%',
    marginTop: Spacing[2],
  },
});


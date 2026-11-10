import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Radius, Spacing, Typography } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';

interface UnverifiedEmailBannerProps {
  onVerifyPress?: () => void;
}

export const UnverifiedEmailBanner: React.FC<UnverifiedEmailBannerProps> = ({
  onVerifyPress,
}) => {
  const { user, isEmailVerified, openVerificationModal, sendOtp } = useAuth();
  const [isDismissed, setIsDismissed] = useState<boolean>(false);
  const [isSending, setIsSending] = useState<boolean>(false);

  // If user is not authenticated or email is already verified or user dismissed it
  if (!user || isEmailVerified || isDismissed) {
    return null;
  }

  const handleVerify = async () => {
    setIsSending(true);
    try {
      // Send OTP then open verification modal
      await sendOtp(user.email);
    } catch {
      // Open modal anyway so user can enter OTP or see cooldown
    } finally {
      setIsSending(false);
      if (onVerifyPress) {
        onVerifyPress();
      } else {
        openVerificationModal(user.email);
      }
    }
  };

  return (
    <View style={styles.bannerContainer}>
      <View style={styles.contentRow}>
        <Ionicons name="warning-outline" size={18} color="#F59E0B" style={styles.icon} />
        <View style={styles.textContainer}>
          <Text style={styles.bannerText}>
            Your email is not verified.{' '}
            <Text
              style={[styles.verifyLink, isSending && styles.verifyLinkDisabled]}
              onPress={handleVerify}
            >
              Click here to verify
            </Text>
          </Text>
        </View>

        {isSending && (
          <ActivityIndicator size="small" color="#F59E0B" style={styles.spinner} />
        )}

        <TouchableOpacity
          style={styles.dismissBtn}
          onPress={() => setIsDismissed(true)}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Ionicons name="close" size={16} color={Colors.text.muted} />
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  bannerContainer: {
    backgroundColor: 'rgba(245, 158, 11, 0.12)',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(245, 158, 11, 0.35)',
    paddingVertical: Spacing[2],
    paddingHorizontal: Spacing[3],
    zIndex: 999,
  },
  contentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[2],
  },
  icon: {
    flexShrink: 0,
  },
  textContainer: {
    flex: 1,
  },
  bannerText: {
    ...Typography.caption,
    color: Colors.text.primary,
    fontWeight: '500',
  },
  verifyLink: {
    color: '#FBBF24',
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
  verifyLinkDisabled: {
    opacity: 0.6,
  },
  spinner: {
    marginRight: 4,
  },
  dismissBtn: {
    padding: 2,
    marginLeft: 4,
  },
});


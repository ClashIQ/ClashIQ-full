import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Radius, Spacing, Typography } from '@/constants/theme';
import { ProgressBar } from '@/components/common/ProgressBar';
import { Badge } from '@/components/common/Badge';
import type { StudentProfile } from '@/types/dashboard.types';

interface ProfileHeaderProps {
  profile: StudentProfile;
}

export const ProfileHeader: React.FC<ProfileHeaderProps> = ({ profile }) => {
  const xpPercentage = Math.round((profile.currentXp / profile.nextLevelXp) * 100);

  return (
    <View style={styles.container}>
      {/* Top Identity Row */}
      <View style={styles.identityRow}>
        {/* Avatar with Glow Border */}
        <View style={styles.avatarContainer}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{profile.initials}</Text>
          </View>
          <View style={styles.onlineDot} />
        </View>

        {/* Name and Rank Details */}
        <View style={styles.detailsCol}>
          <View style={styles.nameRow}>
            <Text style={styles.studentName} numberOfLines={1}>
              {profile.name}
            </Text>
            <Badge
              label={`LVL ${profile.level}`}
              variant="purple"
              icon={<Ionicons name="flash" size={11} color={Colors.accent.purpleLight} />}
            />
          </View>
          <Text style={styles.subtitle}>{profile.title}</Text>
        </View>
      </View>

      {/* XP Track Card */}
      <View style={styles.xpBox}>
        <View style={styles.xpLabelRow}>
          <View style={styles.xpInfoLeft}>
            <Ionicons name="sparkles" size={13} color={Colors.accent.blueLight} />
            <Text style={styles.xpTitle}>Battle Experience</Text>
          </View>
          <Text style={styles.xpNumbers}>
            <Text style={styles.currentXp}>{profile.currentXp.toLocaleString()} </Text>
            / {profile.nextLevelXp.toLocaleString()} XP ({xpPercentage}%)
          </Text>
        </View>

        <ProgressBar
          progress={profile.currentXp / profile.nextLevelXp}
          height={6}
          fillColor={Colors.accent.blue}
          trackColor={Colors.background.tertiary}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: Colors.background.secondary,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border.default,
    padding: Spacing[4],
    gap: Spacing[3],
  },
  identityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[3],
  },
  avatarContainer: {
    position: 'relative',
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: 'rgba(242, 170, 96, 0.2)',
    borderWidth: 2,
    borderColor: Colors.accent.blue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  onlineDot: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: Colors.status.success,
    borderWidth: 2,
    borderColor: Colors.background.secondary,
  },
  detailsCol: {
    flex: 1,
    gap: 2,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing[2],
  },
  studentName: {
    color: Colors.text.primary,
    fontSize: Typography.h3.fontSize,
    fontWeight: Typography.h3.fontWeight,
    flexShrink: 1,
  },
  subtitle: {
    color: Colors.text.secondary,
    fontSize: Typography.caption.fontSize,
  },
  xpBox: {
    backgroundColor: Colors.background.primary,
    borderRadius: Radius.md,
    padding: Spacing[3],
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
    gap: Spacing[2],
  },
  xpLabelRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: Spacing[2],
  },
  xpInfoLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  xpTitle: {
    color: Colors.text.secondary,
    fontSize: Typography.caption.fontSize,
    fontWeight: '500',
  },
  xpNumbers: {
    color: Colors.text.muted,
    fontSize: Typography.caption.fontSize,
    flexShrink: 1,
    textAlign: 'right',
  },
  currentXp: {
    color: Colors.accent.blueLight,
    fontWeight: '700',
  },
});


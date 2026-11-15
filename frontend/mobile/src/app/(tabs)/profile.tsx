import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Radius, Spacing, Typography } from '@/constants/theme';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { useAuth } from '@/context/AuthContext';
import { analyticsApi } from '@/services/api/analytics.api';
import { battleApi } from '@/services/api/battle.api';
import { API_CONFIG } from '@/constants/config';
import { mockStudentProfile, mockStudentStats } from '@/mock/dashboard.mock';
import type { UserAnalyticsDto, BattleHistoryItemDto } from '@/types/api';

export default function ProfileScreen() {
  const router = useRouter();
  const { user, logout, isEmailVerified, openVerificationModal } = useAuth();

  const [stats, setStats] = useState<UserAnalyticsDto>({
    totalBattles: mockStudentStats.totalBattles,
    winRate: mockStudentStats.winRate,
    overallAccuracy: mockStudentStats.accuracy,
    averageResponseTimeSeconds: 4.8,
  });

  const [battleHistory, setBattleHistory] = useState<BattleHistoryItemDto[]>([]);

  useEffect(() => {
    async function loadStatsAndHistory() {
      if (API_CONFIG.USE_MOCK) return;
      try {
        const [liveStats, liveHistory] = await Promise.allSettled([
          analyticsApi.getMyAnalytics(),
          battleApi.getHistory(1, 5),
        ]);

        if (liveStats.status === 'fulfilled' && liveStats.value) {
          setStats(liveStats.value);
        }
        if (liveHistory.status === 'fulfilled' && liveHistory.value) {
          setBattleHistory(liveHistory.value);
        }
      } catch {
        // Fallback to mock values if endpoints are not reachable
      }
    }
    loadStatsAndHistory();
  }, []);

  const handleSignOut = () => {
    Alert.alert('Sign Out', 'Are you sure you want to log out of ClashIQ?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: async () => {
          await logout();
          router.replace('/auth/login' as any);
        },
      },
    ]);
  };

  const displayName = user?.name || mockStudentProfile.name;
  const displayEmail = user?.email || mockStudentProfile.email;
  const displayElo = user?.rating || mockStudentStats.rating;
  const displayLevel = user?.level || mockStudentProfile.level;
  const displayExamName = user?.activeExamName || mockStudentProfile.activeExamName;

  const initials = displayName
    .split(' ')
    .map((n) => n[0])
    .join('')
    .substring(0, 2)
    .toUpperCase();

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Student Profile</Text>
          <Text style={styles.subtitle}>
            Aspirant career record, combat medals, and study preferences
          </Text>
        </View>

        {/* Profile Identity Card */}
        <View style={styles.profileCard}>
          <View style={styles.avatarLarge}>
            <Text style={styles.avatarLargeText}>{initials}</Text>
          </View>
          <View style={styles.profileDetails}>
            <Text style={styles.userName}>{displayName}</Text>
            <View style={styles.emailRow}>
              <Text style={styles.userEmail}>{displayEmail}</Text>
              {isEmailVerified ? (
                <View style={styles.verifiedPill}>
                  <Ionicons name="checkmark-circle" size={13} color={Colors.status.success} />
                  <Text style={styles.verifiedPillText}>Verified</Text>
                </View>
              ) : (
                <TouchableOpacity
                  onPress={() => openVerificationModal(user?.email || displayEmail)}
                  style={styles.unverifiedPill}
                >
                  <Ionicons name="alert-circle" size={13} color={Colors.status.warning} />
                  <Text style={styles.unverifiedPillText}>Verify Now</Text>
                </TouchableOpacity>
              )}
            </View>
            <View style={styles.badgeRow}>
              <Badge label={`LEVEL ${displayLevel}`} variant="purple" />
              <Badge label={mockStudentStats.tier} variant="warning" />
            </View>
          </View>
        </View>

        {/* Active Target Exam Card */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionCardHeader}>
            <View style={styles.sectionTitleRow}>
              <Ionicons name="school" size={16} color={Colors.accent.blue} />
              <Text style={styles.sectionCardTitle}>Target Examination</Text>
            </View>
            <Badge label="ACTIVE" variant="success" />
          </View>
          <Text style={styles.examName}>{displayExamName}</Text>
          <TouchableOpacity
            onPress={() => router.push('/select-exam' as any)}
            style={styles.changeExamBtn}
          >
            <Text style={styles.changeExamText}>Change Target Exam →</Text>
          </TouchableOpacity>
        </View>

        {/* Career Lifetime Record */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionCardHeader}>
            <View style={styles.sectionTitleRow}>
              <Ionicons name="shield-checkmark" size={16} color={Colors.accent.purple} />
              <Text style={styles.sectionCardTitle}>Career Highlights</Text>
            </View>
          </View>

          <View style={styles.statsRow}>
            <View style={styles.statMiniCol}>
              <Text style={styles.statMiniVal}>{displayElo}</Text>
              <Text style={styles.statMiniLabel}>Elo Rating</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statMiniCol}>
              <Text style={styles.statMiniVal}>{stats.totalBattles}</Text>
              <Text style={styles.statMiniLabel}>Battles</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statMiniCol}>
              <Text style={[styles.statMiniVal, { color: Colors.status.success }]}>
                {stats.winRate}%
              </Text>
              <Text style={styles.statMiniLabel}>Win Rate</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statMiniCol}>
              <Text style={styles.statMiniVal}>{stats.overallAccuracy}%</Text>
              <Text style={styles.statMiniLabel}>Accuracy</Text>
            </View>
          </View>
        </View>

        {/* Medals & Achievements */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionCardHeader}>
            <View style={styles.sectionTitleRow}>
              <Ionicons name="medal" size={16} color={Colors.status.warning} />
              <Text style={styles.sectionCardTitle}>Aspirant Medals</Text>
            </View>
          </View>

          <View style={styles.medalsList}>
            {[
              { title: 'First Blood', desc: 'Won your first 1v1 battle duel', icon: 'flash', unlocked: true },
              { title: 'Speed Demon', desc: 'Average answer speed below 5 seconds', icon: 'stopwatch', unlocked: stats.averageResponseTimeSeconds < 5 },
              { title: 'Sharp Shooter', desc: 'Maintained >70% accuracy across duels', icon: 'locate', unlocked: stats.overallAccuracy >= 70 },
              { title: 'Centurion', desc: 'Reach 100 total battle duels', icon: 'trophy', unlocked: stats.totalBattles >= 100 },
            ].map((m, idx) => (
              <View key={idx} style={[styles.medalItem, !m.unlocked && styles.medalLocked]}>
                <View
                  style={[
                    styles.medalIconCircle,
                    m.unlocked ? { backgroundColor: 'rgba(245, 158, 11, 0.2)' } : { backgroundColor: Colors.background.primary },
                  ]}
                >
                  <Ionicons
                    name={m.icon as any}
                    size={16}
                    color={m.unlocked ? Colors.status.warning : Colors.text.muted}
                  />
                </View>
                <View style={styles.medalInfo}>
                  <Text style={[styles.medalTitle, !m.unlocked && { color: Colors.text.muted }]}>
                    {m.title}
                  </Text>
                  <Text style={styles.medalDesc}>{m.desc}</Text>
                </View>
                {m.unlocked ? (
                  <Ionicons name="checkmark-circle" size={16} color={Colors.status.success} />
                ) : (
                  <Ionicons name="lock-closed" size={14} color={Colors.text.muted} />
                )}
              </View>
            ))}
          </View>
        </View>

        {/* Recent Battle History */}
        {battleHistory.length > 0 && (
          <View style={styles.sectionCard}>
            <View style={styles.sectionCardHeader}>
              <View style={styles.sectionTitleRow}>
                <Ionicons name="time" size={16} color={Colors.accent.blue} />
                <Text style={styles.sectionCardTitle}>Recent Battle Duels</Text>
              </View>
              <Badge label="LIVE HISTORY" variant="blue" />
            </View>

            <View style={styles.medalsList}>
              {battleHistory.map((item) => (
                <View key={item.id} style={styles.historyRow}>
                  <View style={styles.historyLeft}>
                    <Text style={styles.historyOppName}>vs {item.opponent.name}</Text>
                    <Text style={styles.historyMeta}>
                      {item.mode.toUpperCase()} DUEL • {item.userScore.toFixed(2)}-{item.opponentScore.toFixed(2)}
                    </Text>
                  </View>
                  <View style={styles.historyRight}>
                    <Badge
                      label={item.isWinner ? 'VICTORY' : item.isDraw ? 'DRAW' : 'DEFEAT'}
                      variant={item.isWinner ? 'success' : item.isDraw ? 'warning' : 'purple'}
                    />
                    <Text
                      style={[
                        styles.ratingChangeText,
                        {
                          color:
                            item.ratingChange >= 0
                              ? Colors.status.success
                              : Colors.status.error,
                        },
                      ]}
                    >
                      {item.ratingChange >= 0 ? `+${item.ratingChange}` : item.ratingChange} ELO
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Sign Out CTA */}
        <Button
          title="Sign Out"
          onPress={handleSignOut}
          variant="secondary"
          size="md"
          icon={<Ionicons name="log-out-outline" size={16} color={Colors.status.error} />}
        />

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background.primary,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: Spacing[4],
    paddingTop: Spacing[3],
    gap: Spacing[4],
  },
  header: {
    gap: 4,
  },
  title: {
    color: Colors.text.primary,
    fontSize: Typography.h1.fontSize,
    fontWeight: '800',
  },
  subtitle: {
    color: Colors.text.secondary,
    fontSize: Typography.body.fontSize,
    lineHeight: 20,
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[4],
    backgroundColor: Colors.background.secondary,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border.default,
    padding: Spacing[4],
  },
  avatarLarge: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(242, 170, 96, 0.2)',
    borderWidth: 2,
    borderColor: Colors.accent.blue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarLargeText: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '800',
  },
  profileDetails: {
    flex: 1,
    minWidth: 0,
    gap: 3,
  },
  userName: {
    color: Colors.text.primary,
    fontSize: Typography.h3.fontSize,
    fontWeight: '700',
    flexShrink: 1,
  },
  emailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  userEmail: {
    color: Colors.text.secondary,
    fontSize: Typography.caption.fontSize,
    flexShrink: 1,
  },
  verifiedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radius.sm,
  },
  verifiedPillText: {
    ...Typography.caption,
    fontSize: 10,
    color: Colors.status.success,
    fontWeight: '700',
  },
  unverifiedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: 'rgba(245, 158, 11, 0.2)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.4)',
  },
  unverifiedPillText: {
    ...Typography.caption,
    fontSize: 10,
    color: '#FBBF24',
    fontWeight: '700',
  },
  badgeRow: {
    flexDirection: 'row',
    gap: Spacing[2],
    marginTop: 4,
  },
  sectionCard: {
    backgroundColor: Colors.background.secondary,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border.default,
    padding: Spacing[4],
    gap: Spacing[3],
  },
  sectionCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sectionCardTitle: {
    color: Colors.text.primary,
    fontSize: Typography.bodyLg.fontSize,
    fontWeight: '700',
  },
  examName: {
    color: Colors.text.primary,
    fontSize: Typography.body.fontSize,
    fontWeight: '600',
  },
  changeExamBtn: {
    alignSelf: 'flex-start',
    marginTop: 2,
  },
  changeExamText: {
    ...Typography.caption,
    color: Colors.accent.blue,
    fontWeight: '700',
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: Spacing[2],
  },
  statMiniCol: {
    alignItems: 'center',
    flex: 1,
    gap: 2,
  },
  statMiniVal: {
    color: Colors.text.primary,
    fontSize: 16,
    fontWeight: '800',
  },
  statMiniLabel: {
    color: Colors.text.muted,
    fontSize: 10,
    fontWeight: '500',
  },
  statDivider: {
    width: 1,
    height: 24,
    backgroundColor: Colors.border.default,
  },
  medalsList: {
    gap: Spacing[2],
  },
  medalItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[3],
    padding: Spacing[3],
    borderRadius: Radius.md,
    backgroundColor: Colors.background.primary,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
  },
  medalLocked: {
    opacity: 0.5,
  },
  medalIconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  medalInfo: {
    flex: 1,
    gap: 2,
  },
  medalTitle: {
    color: Colors.text.primary,
    fontSize: 12,
    fontWeight: '700',
  },
  medalDesc: {
    color: Colors.text.muted,
    fontSize: 10,
  },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: Spacing[3],
    borderRadius: Radius.md,
    backgroundColor: Colors.background.primary,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
  },
  historyLeft: {
    flex: 1,
    gap: 2,
  },
  historyRight: {
    alignItems: 'flex-end',
    gap: 4,
  },
  historyOppName: {
    color: Colors.text.primary,
    fontSize: 13,
    fontWeight: '700',
  },
  historyMeta: {
    color: Colors.text.muted,
    fontSize: 11,
    fontWeight: '500',
  },
  ratingChangeText: {
    fontSize: 11,
    fontWeight: '700',
  },
});

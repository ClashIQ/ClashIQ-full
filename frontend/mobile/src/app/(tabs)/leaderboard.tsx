import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  Pressable,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Radius, Spacing, Typography } from '@/constants/theme';
import { Badge } from '@/components/common/Badge';
import { useAuth } from '@/context/AuthContext';
import { leaderboardApi } from '@/services/api/leaderboard.api';
import { API_CONFIG } from '@/constants/config';
import { mockLeaderboardPreview } from '@/mock/dashboard.mock';
import type { LeaderboardEntryDto } from '@/types/api';

export default function LeaderboardScreen() {
  const { user } = useAuth();
  const [scope, setScope] = useState<'exam' | 'global'>('exam');
  const [period, setPeriod] = useState<'weekly' | 'allTime'>('weekly');

  const [rankings, setRankings] = useState<LeaderboardEntryDto[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const activeExamName = user?.activeExamName || 'SSC CGL';
  const activeExamId = user?.activeExamId || 'ssc_cgl';

  useEffect(() => {
    async function fetchRankings() {
      if (API_CONFIG.USE_MOCK) {
        setMockRankings();
        return;
      }

      setIsLoading(true);
      setErrorMessage(null);
      try {
        let data: LeaderboardEntryDto[] = [];
        if (scope === 'global') {
          data = await leaderboardApi.getGlobalLeaderboard(period);
        } else {
          // Backend requires a UUID — skip if only a slug is available
          if (activeExamId && activeExamId.includes('-')) {
            data = await leaderboardApi.getExamLeaderboard(activeExamId, period);
          } else {
            data = await leaderboardApi.getGlobalLeaderboard(period);
          }
        }

        if (data && data.length > 0) {
          setRankings(data);
        } else {
          setMockRankings();
        }
      } catch (err: any) {
        setErrorMessage('Unable to connect to live rankings. Showing cached league.');
        setMockRankings();
      } finally {
        setIsLoading(false);
      }
    }

    function setMockRankings() {
      setRankings(
        mockLeaderboardPreview.map((item) => ({
          rank: item.rank,
          userId: item.userId,
          user: {
            id: item.userId,
            name: item.name,
            avatarUrl: null,
          },
          xp: item.rating * 3,
          rating: item.rating,
          battlesPlayed: 50,
          winRate: item.winRate,
        }))
      );
    }

    fetchRankings();
  }, [scope, period, activeExamId]);

  const top3 = [
    rankings.find((r) => r.rank === 2) || rankings[1],
    rankings.find((r) => r.rank === 1) || rankings[0],
    rankings.find((r) => r.rank === 3) || rankings[2],
  ];

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <Badge label="COMPETITIVE RANKINGS" variant="warning" />
          <Text style={styles.title}>Arena Leaderboard</Text>
          <Text style={styles.subtitle}>
            Compete in 1v1 battles to climb the ladder and claim Tier-1 glory.
          </Text>
        </View>

        {/* Scope Tabs (Exam vs Global) */}
        <View style={styles.scopeTabs}>
          <Pressable
            onPress={() => setScope('exam')}
            style={[styles.scopeBtn, scope === 'exam' && styles.scopeBtnActive]}
          >
            <Text style={[styles.scopeText, scope === 'exam' && styles.scopeTextActive]}>
              {activeExamName} League
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setScope('global')}
            style={[styles.scopeBtn, scope === 'global' && styles.scopeBtnActive]}
          >
            <Text style={[styles.scopeText, scope === 'global' && styles.scopeTextActive]}>
              All-India Global
            </Text>
          </Pressable>
        </View>

        {/* Period Chips */}
        <View style={styles.periodRow}>
          <Pressable
            onPress={() => setPeriod('weekly')}
            style={[styles.periodChip, period === 'weekly' && styles.periodChipActive]}
          >
            <Text style={[styles.periodText, period === 'weekly' && styles.periodTextActive]}>
              This Week
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setPeriod('allTime')}
            style={[styles.periodChip, period === 'allTime' && styles.periodChipActive]}
          >
            <Text style={[styles.periodText, period === 'allTime' && styles.periodTextActive]}>
              All-Time Legends
            </Text>
          </Pressable>
        </View>

        {/* Notice Bar */}
        {errorMessage && (
          <View style={styles.noticeBar}>
            <Ionicons name="information-circle" size={14} color={Colors.status.warning} />
            <Text style={styles.noticeText}>{errorMessage}</Text>
          </View>
        )}

        {/* Loading state */}
        {isLoading ? (
          <View style={styles.loaderBox}>
            <ActivityIndicator size="large" color={Colors.accent.blue} />
            <Text style={styles.loadingText}>Fetching Leaderboard...</Text>
          </View>
        ) : (
          <>
            {/* Podium Display (Rank 2, 1, 3) */}
            {top3[1] && (
              <View style={styles.podiumContainer}>
                {/* Rank 2 */}
                {top3[0] && (
                  <View style={[styles.podiumCol, { paddingTop: 24 }]}>
                    <View style={[styles.podiumAvatar, { borderColor: '#D8BBAC' }]}>
                      <Text style={styles.podiumInitials}>
                        {top3[0].user?.name?.substring(0, 2).toUpperCase() || 'P2'}
                      </Text>
                    </View>
                    <Text style={styles.podiumRankText}>#2</Text>
                    <Text style={styles.podiumName} numberOfLines={1}>
                      {top3[0].user?.name?.split(' ')[0]}
                    </Text>
                    <Text style={styles.podiumScore}>
                      {scope === 'global' ? `${top3[0].xp} XP` : `${top3[0].rating} ELO`}
                    </Text>
                  </View>
                )}

                {/* Rank 1 */}
                <View style={styles.podiumCol}>
                  <View style={styles.crownBox}>
                    <Ionicons name="trophy" size={20} color={Colors.status.warning} />
                  </View>
                  <View style={[styles.podiumAvatar, { borderColor: Colors.status.warning, width: 62, height: 62, borderRadius: 31 }]}>
                    <Text style={[styles.podiumInitials, { fontSize: 20 }]}>
                      {top3[1].user?.name?.substring(0, 2).toUpperCase() || 'P1'}
                    </Text>
                  </View>
                  <Text style={[styles.podiumRankText, { color: Colors.status.warning }]}>#1</Text>
                  <Text style={[styles.podiumName, { fontWeight: '800' }]} numberOfLines={1}>
                    {top3[1].user?.name?.split(' ')[0]}
                  </Text>
                  <Text style={[styles.podiumScore, { color: Colors.status.warning }]}>
                    {scope === 'global' ? `${top3[1].xp} XP` : `${top3[1].rating} ELO`}
                  </Text>
                </View>

                {/* Rank 3 */}
                {top3[2] && (
                  <View style={[styles.podiumCol, { paddingTop: 32 }]}>
                    <View style={[styles.podiumAvatar, { borderColor: '#D97706' }]}>
                      <Text style={styles.podiumInitials}>
                        {top3[2].user?.name?.substring(0, 2).toUpperCase() || 'P3'}
                      </Text>
                    </View>
                    <Text style={styles.podiumRankText}>#3</Text>
                    <Text style={styles.podiumName} numberOfLines={1}>
                      {top3[2].user?.name?.split(' ')[0]}
                    </Text>
                    <Text style={styles.podiumScore}>
                      {scope === 'global' ? `${top3[2].xp} XP` : `${top3[2].rating} ELO`}
                    </Text>
                  </View>
                )}
              </View>
            )}

            {/* User's Current Position Banner */}
            <View style={styles.currentUserCard}>
              <View style={styles.currentLeft}>
                <View style={styles.myRankCircle}>
                  <Text style={styles.myRankNum}>#42</Text>
                </View>
                <View style={styles.currentUserInfo}>
                  <Text style={styles.myName}>{user?.name || 'Ravi Kumar'} (You)</Text>
                  <Text style={styles.myStats}>
                    {user?.activeExamName || 'SSC CGL'} • Top 15%
                  </Text>
                </View>
              </View>
              <View style={styles.currentRight}>
                <Text style={styles.myElo}>{user?.rating || 1420}</Text>
                <Text style={styles.myEloLabel}>ELO PTS</Text>
              </View>
            </View>

            {/* Full Rankings List */}
            <View style={styles.rankingsList}>
              {rankings.map((item) => (
                <View
                  key={item.userId}
                  style={[
                    styles.rankItem,
                    item.userId === user?.id && styles.rankItemHighlight,
                  ]}
                >
                  <Text style={styles.rankIndex}>#{item.rank}</Text>
                  <View style={styles.userInitialsBox}>
                    <Text style={styles.initialsText}>
                      {item.user?.name?.substring(0, 2).toUpperCase() || 'AS'}
                    </Text>
                  </View>
                  <View style={styles.userInfoCol}>
                    <Text style={styles.userItemName}>{item.user?.name}</Text>
                    <Text style={styles.userWinRate}>{item.winRate}% win rate</Text>
                  </View>
                  <View style={styles.userPointsCol}>
                    <Text style={styles.userPointsVal}>
                      {scope === 'global' ? item.xp : item.rating}
                    </Text>
                    <Text style={styles.userPointsLabel}>
                      {scope === 'global' ? 'XP' : 'ELO'}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          </>
        )}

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
    gap: Spacing[2],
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
  scopeTabs: {
    flexDirection: 'row',
    backgroundColor: Colors.background.secondary,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border.default,
    padding: 3,
  },
  scopeBtn: {
    flex: 1,
    minWidth: 0,
    paddingVertical: Spacing[2] + 2,
    alignItems: 'center',
    borderRadius: Radius.sm,
  },
  scopeBtnActive: {
    backgroundColor: Colors.accent.blue,
  },
  scopeText: {
    color: Colors.text.secondary,
    fontSize: Typography.caption.fontSize,
    fontWeight: '600',
    textAlign: 'center',
    flexShrink: 1,
  },
  scopeTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  periodRow: {
    flexDirection: 'row',
    gap: Spacing[2],
  },
  periodChip: {
    paddingVertical: 5,
    paddingHorizontal: Spacing[3],
    borderRadius: Radius.full,
    backgroundColor: Colors.background.secondary,
    borderWidth: 1,
    borderColor: Colors.border.default,
  },
  periodChipActive: {
    borderColor: Colors.accent.blue,
    backgroundColor: 'rgba(242, 170, 96, 0.15)',
  },
  periodText: {
    color: Colors.text.muted,
    fontSize: 11,
    fontWeight: '600',
  },
  periodTextActive: {
    color: Colors.accent.blueLight,
  },
  noticeBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(245, 158, 11, 0.1)',
    padding: Spacing[2],
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.3)',
  },
  noticeText: {
    ...Typography.caption,
    color: Colors.status.warning,
    fontSize: 11,
  },
  loaderBox: {
    paddingVertical: Spacing[8],
    alignItems: 'center',
    gap: Spacing[2],
  },
  loadingText: {
    ...Typography.caption,
    color: Colors.text.secondary,
  },
  podiumContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'flex-end',
    paddingVertical: Spacing[4],
    backgroundColor: Colors.background.secondary,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border.default,
  },
  podiumCol: {
    alignItems: 'center',
    gap: 4,
    width: 90,
  },
  crownBox: {
    marginBottom: -4,
  },
  podiumAvatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: Colors.background.tertiary,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  podiumInitials: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  podiumRankText: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.text.secondary,
  },
  podiumName: {
    color: Colors.text.primary,
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
  },
  podiumScore: {
    color: Colors.text.secondary,
    fontSize: 13,
    fontWeight: '700',
  },
  currentUserCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(242, 170, 96, 0.12)',
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    borderColor: Colors.accent.blue,
    padding: Spacing[3] + 2,
  },
  currentLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[3],
    flex: 1,
    minWidth: 0,
  },
  currentUserInfo: {
    flex: 1,
    minWidth: 0,
  },
  myRankCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: Colors.accent.blue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  myRankNum: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  myName: {
    color: Colors.text.primary,
    fontSize: Typography.body.fontSize,
    fontWeight: '700',
    flexShrink: 1,
  },
  myStats: {
    color: Colors.accent.blueLight,
    fontSize: 11,
  },
  currentRight: {
    alignItems: 'flex-end',
  },
  myElo: {
    color: Colors.accent.blueLight,
    fontSize: 18,
    fontWeight: '800',
  },
  myEloLabel: {
    color: Colors.text.muted,
    fontSize: 9,
    fontWeight: '700',
  },
  rankingsList: {
    backgroundColor: Colors.background.secondary,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border.default,
    padding: Spacing[2],
    gap: Spacing[2],
  },
  rankItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing[3],
    borderRadius: Radius.md,
    backgroundColor: Colors.background.primary,
    gap: Spacing[3],
  },
  rankItemHighlight: {
    backgroundColor: 'rgba(242, 170, 96, 0.08)',
    borderColor: 'rgba(242, 170, 96, 0.3)',
    borderWidth: 1,
  },
  rankIndex: {
    color: Colors.text.muted,
    fontSize: 12,
    fontWeight: '800',
    width: 28,
  },
  userInitialsBox: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.background.tertiary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initialsText: {
    color: Colors.text.primary,
    fontSize: 11,
    fontWeight: '700',
  },
  userInfoCol: {
    flex: 1,
    gap: 2,
  },
  userItemName: {
    color: Colors.text.primary,
    fontSize: 13,
    fontWeight: '600',
  },
  userWinRate: {
    color: Colors.text.muted,
    fontSize: 11,
  },
  userPointsCol: {
    alignItems: 'flex-end',
  },
  userPointsVal: {
    color: Colors.text.primary,
    fontSize: 13,
    fontWeight: '700',
  },
  userPointsLabel: {
    color: Colors.text.muted,
    fontSize: 9,
  },
});

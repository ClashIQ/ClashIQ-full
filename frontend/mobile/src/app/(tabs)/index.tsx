import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  ScrollView,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Colors, Spacing } from '@/constants/theme';
import { ProfileHeader } from '@/components/home/ProfileHeader';
import { ActiveExamCard } from '@/components/home/ActiveExamCard';
import { BattleModesSection } from '@/components/home/BattleModesSection';
import { PracticeSection } from '@/components/home/PracticeSection';
import { StatsGrid } from '@/components/home/StatsGrid';
import { LeaderboardPreview } from '@/components/home/LeaderboardPreview';
import { FriendChallengeModal } from '@/components/battle/FriendChallengeModal';
import { useAuth } from '@/context/AuthContext';
import { analyticsApi } from '@/services/api/analytics.api';
import { leaderboardApi } from '@/services/api/leaderboard.api';
import { API_CONFIG } from '@/constants/config';
import {
  mockStudentProfile,
  mockStudentStats,
  mockBattleModes,
  mockPracticeSubjects,
  mockLeaderboardPreview,
} from '@/mock/dashboard.mock';
import type { BattleMode, StudentProfile, StudentStats, LeaderboardRankItem } from '@/types/dashboard.types';
import type { BattlePlayer } from '@/types/battle.types';

export default function HomeDashboardScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const params = useLocalSearchParams<{
    newExamId?: string;
    newExamName?: string;
    newExamCategory?: string;
  }>();

  // State
  const [profile, setProfile] = useState<StudentProfile>(mockStudentProfile);
  const [stats, setStats] = useState<StudentStats>(mockStudentStats);
  const [leaderboard, setLeaderboard] = useState<LeaderboardRankItem[]>(mockLeaderboardPreview);
  const [isFriendChallengeVisible, setIsFriendChallengeVisible] = useState(false);

  // Sync with Auth user profile
  useEffect(() => {
    if (user) {
      setProfile((prev) => ({
        ...prev,
        id: user.id,
        name: user.name,
        email: user.email,
        level: user.level,
        currentXp: user.xp,
        eloRating: user.rating,
        activeExamId: user.activeExamId || prev.activeExamId,
        activeExamName: user.activeExamName || prev.activeExamName,
      }));
    }
  }, [user]);

  // Fetch live stats & leaderboard
  useEffect(() => {
    async function loadLiveData() {
      if (API_CONFIG.USE_MOCK) return;

      try {
        const [liveStats, liveRanks] = await Promise.allSettled([
          analyticsApi.getMyAnalytics(),
          // Use UUID from auth user; skip if no active exam UUID set
          user?.activeExamId && user.activeExamId.includes('-')
            ? leaderboardApi.getExamLeaderboard(user.activeExamId)
            : leaderboardApi.getGlobalLeaderboard(),
        ]);

        if (liveStats.status === 'fulfilled' && liveStats.value) {
          const s = liveStats.value as any;
          setStats((prev) => ({
            ...prev,
            rating: user?.rating || prev.rating,
            totalBattles: s.totalBattles ?? s.total_battles ?? prev.totalBattles,
            winRate: s.winRate ?? s.win_rate_percent ?? prev.winRate,
            accuracy: s.overallAccuracy ?? s.overall_accuracy_percent ?? prev.accuracy,
          }));
        }

        if (liveRanks.status === 'fulfilled' && liveRanks.value && liveRanks.value.length > 0) {
          const mapped: LeaderboardRankItem[] = liveRanks.value.slice(0, 5).map((r) => ({
            rank: r.rank,
            userId: r.userId || (r as any).user_id,
            name: r.user?.name || (r as any).name || 'Aspirant',
            initials: (r.user?.name || (r as any).name || 'AS').substring(0, 2).toUpperCase(),
            rating: r.rating ?? (r as any).user_rating ?? 1200,
            xp: r.xp ?? 0,
            winRate: r.winRate ?? (r as any).win_rate_percent ?? 0,
            isCurrentUser: (r.userId || (r as any).user_id) === user?.id,
          }));
          setLeaderboard(mapped);
        }
      } catch {
        // Fallback to initial mock values
      }
    }

    loadLiveData();
  }, [user]);

  // Apply exam change coming back from select-exam screen
  useEffect(() => {
    if (params.newExamId && params.newExamName) {
      setProfile((prev) => ({
        ...prev,
        activeExamId: params.newExamId!,
        activeExamName: params.newExamName!,
        activeExamCategory: params.newExamCategory ?? prev.activeExamCategory,
      }));
    }
  }, [params.newExamId, params.newExamName, params.newExamCategory]);

  // Navigation handlers
  const handleStartBattle = (mode: BattleMode) => {
    router.push({
      pathname: '/battle' as any,
      params: {
        mode,
        type: 'matchmaking',
        examName: profile.activeExamName,
      },
    });
  };

  const handleStartFriendBattle = (
    mode: BattleMode,
    opponent: BattlePlayer,
    isHost: boolean,
    battleId?: string
  ) => {
    router.push({
      pathname: '/battle' as any,
      params: {
        mode,
        type: 'friend',
        opponentName: opponent.name,
        opponentElo: opponent.rating.toString(),
        opponentInitials: opponent.avatarInitials,
        examName: profile.activeExamName,
        battleId: battleId || '',
      },
    });
  };

  const handleNavigateToPractice = () => {
    router.push('/practice' as any);
  };

  const handleNavigateToLeaderboard = () => {
    router.push('/leaderboard' as any);
  };

  const handleChangeExam = () => {
    router.push({
      pathname: '/select-exam' as any,
      params: { currentExamId: profile.activeExamId },
    });
  };

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
      <StatusBar style="light" />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Keep the current exam and its switch action near the top of the dashboard. */}
        <ActiveExamCard
          examName={profile.activeExamName}
          category={profile.activeExamCategory}
          daysRemaining={profile.targetDaysRemaining}
          onChangeExam={handleChangeExam}
        />

        <ProfileHeader profile={profile} />

        {/* Battle Modes */}
        <BattleModesSection
          modes={mockBattleModes}
          onStartBattle={handleStartBattle}
          onOpenFriendChallenge={() => setIsFriendChallengeVisible(true)}
        />

        {/* 4. Solo Practice */}
        <PracticeSection
          subjects={mockPracticeSubjects}
          onNavigateToPractice={handleNavigateToPractice}
        />

        {/* 5. Student Statistics */}
        <StatsGrid stats={stats} />

        {/* 6. Leaderboard Preview */}
        <LeaderboardPreview
          entries={leaderboard}
          onNavigateToLeaderboard={handleNavigateToLeaderboard}
        />

        {/* Bottom padding for tab bar clearance */}
        <View style={styles.bottomSpacer} />
      </ScrollView>

      {/* Friend Challenge Modal */}
      <FriendChallengeModal
        visible={isFriendChallengeVisible}
        activeExamId={profile.activeExamId}
        activeExamName={profile.activeExamName}
        onClose={() => setIsFriendChallengeVisible(false)}
        onStartFriendBattle={handleStartFriendBattle}
      />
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
    backgroundColor: Colors.background.primary,
  },
  scrollContent: {
    paddingHorizontal: Spacing[4],
    paddingTop: Spacing[3],
    paddingBottom: Spacing[6],
    gap: Spacing[5],
  },
  bottomSpacer: {
    height: Spacing[6],
  },
});

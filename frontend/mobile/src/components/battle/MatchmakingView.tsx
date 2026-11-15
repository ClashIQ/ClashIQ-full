import React, { useState, useEffect, useRef } from 'react';
import { StyleSheet, Text, View, ActivityIndicator, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Radius, Spacing, Typography } from '@/constants/theme';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { matchmakingApi } from '@/services/api/matchmaking.api';
import { API_CONFIG } from '@/constants/config';
import type { BattleMode } from '@/types/battle.types';

export interface MatchFoundPayload {
  battleId?: string;
  opponentName?: string;
  opponentRating?: number;
  opponentId?: string;
}

interface MatchmakingViewProps {
  mode: BattleMode;
  examName: string;
  queued: boolean;
  onCancel: () => void;
  onOpponentFound: (matchData?: MatchFoundPayload) => void;
}

export const MatchmakingView: React.FC<MatchmakingViewProps> = ({
  mode,
  examName,
  queued,
  onCancel,
  onOpponentFound,
}) => {
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const matchedRef = useRef(false);
  const [timedOut, setTimedOut] = useState(false);

  const isClassic = mode === 'classic';
  const modeTitle = isClassic ? 'Classic Duel (10 Qs)' : 'Quick Duel (5 Qs)';
  const accentColor = isClassic ? Colors.accent.purple : Colors.accent.blue;

  useEffect(() => {
    matchedRef.current = false;
    let cancelled = false;
    let polling = false;

    // 1. Ticking elapsed timer
    const timerInterval = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);

    // 2. Real backend polling
    let pollInterval: ReturnType<typeof setInterval> | null = null;
    let fallbackTimer: ReturnType<typeof setTimeout> | null = null;

    if (!API_CONFIG.USE_MOCK) {
      pollInterval = setInterval(async () => {
        if (!queued || matchedRef.current || polling) return;
        polling = true;
        try {
          const statusRes = await matchmakingApi.getStatus();
          const isMatched =
            statusRes?.status?.toUpperCase() === 'MATCHED' &&
            Boolean(statusRes?.battle_id || statusRes?.battleId);

          if (isMatched && !matchedRef.current && !cancelled) {
            matchedRef.current = true;
            if (pollInterval) clearInterval(pollInterval);
            if (fallbackTimer) clearTimeout(fallbackTimer);
            onOpponentFound({
              battleId: statusRes.battle_id || statusRes.battleId,
              opponentName: statusRes.opponent_name || statusRes.opponentName,
              opponentRating: statusRes.opponent_rating || statusRes.opponentRating,
              opponentId: statusRes.opponent_id || statusRes.opponentId,
            });
          }
        } catch {
          // Keep polling until the search times out.
        } finally {
          polling = false;
        }
      }, 1200);

      // Leave time for the server to create and report its bot match.
      fallbackTimer = setTimeout(() => {
        if (!matchedRef.current) {
          matchedRef.current = true;
          if (pollInterval) clearInterval(pollInterval);
          clearInterval(timerInterval);
          setTimedOut(true);
          if (queued) void matchmakingApi.cancelQueue().catch(() => {});

        }
      }, 25000);
    } else {
      // Mock simulation mode: triggers in 3s
      fallbackTimer = setTimeout(() => {
        if (!matchedRef.current) {
          matchedRef.current = true;
          onOpponentFound();
        }
      }, 3000);
    }

    return () => {
      cancelled = true;
      clearInterval(timerInterval);
      if (pollInterval) clearInterval(pollInterval);
      if (fallbackTimer) clearTimeout(fallbackTimer);
    };
  }, [onOpponentFound, queued]);

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  return (
    <ScrollView
      style={styles.scrollView}
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
    >
      {/* Target Specs Badges */}
      <View style={styles.badgesRow}>
        <Badge label={examName} variant="blue" />
        <Badge label={modeTitle} variant={isClassic ? 'purple' : 'warning'} />
      </View>

      {/* Central Radar Pulse Animation */}
      <View style={styles.radarWrapper}>
        <View style={[styles.outerRadarRing, { borderColor: accentColor }]}>
          <View style={[styles.middleRadarRing, { borderColor: accentColor }]}>
            <View style={[styles.centerRadarCore, { backgroundColor: accentColor }]}>
              <Ionicons name="game-controller" size={32} color="#FFFFFF" />
            </View>
          </View>
        </View>
      </View>

      {/* Search status & elapsed time */}
      <View style={styles.statusBox}>
        <Text style={styles.statusTitle}>{timedOut ? 'No match found' : 'Searching for Opponent...'}</Text>
        <Text style={styles.statusSubtitle}>
          {timedOut ? 'Return home to try again.' : 'Finding an aspirant with matching Elo in ' + examName}
        </Text>

        <View style={styles.timerPill}>
          <ActivityIndicator size="small" color={accentColor} />
          <Text style={styles.timerText}>Queue Time: {formatTime(elapsedSeconds)}</Text>
        </View>
      </View>

      {/* Real matchmaking guarantee banner */}
      <View style={styles.noticeBox}>
        <Ionicons name="shield-checkmark-outline" size={16} color={Colors.accent.blue} />
        <Text style={styles.noticeText}>
          Live Matchmaking: If no live aspirant matches within 10 seconds, you will automatically battle ClashIQ AI Bot.
        </Text>
      </View>

      {/* Cancel CTA */}
      <View style={styles.footer}>
        <Button
          title={timedOut ? 'Return Home' : 'Cancel Matchmaking'}
          onPress={onCancel}
          variant="secondary"
          size="md"
          icon={<Ionicons name="close" size={16} color={Colors.accent.blue} />}
        />
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  scrollView: {
    flex: 1,
  },
  container: {
    flexGrow: 1,
    paddingHorizontal: Spacing[4],
    paddingVertical: Spacing[6],
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  badgesRow: {
    flexDirection: 'row',
    gap: Spacing[2],
  },
  radarWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: Spacing[4],
  },
  outerRadarRing: {
    width: 200,
    height: 200,
    borderRadius: 100,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    opacity: 0.6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  middleRadarRing: {
    width: 140,
    height: 140,
    borderRadius: 70,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    opacity: 0.8,
  },
  centerRadarCore: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 8,
  },
  statusBox: {
    alignItems: 'center',
    gap: Spacing[2],
    paddingHorizontal: Spacing[4],
  },
  statusTitle: {
    ...Typography.h2,
    color: Colors.text.primary,
    textAlign: 'center',
  },
  statusSubtitle: {
    ...Typography.body,
    color: Colors.text.secondary,
    textAlign: 'center',
    lineHeight: 20,
  },
  timerPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[2],
    backgroundColor: Colors.background.secondary,
    paddingVertical: Spacing[2],
    paddingHorizontal: Spacing[4],
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: Colors.border.default,
    marginTop: Spacing[2],
  },
  timerText: {
    ...Typography.caption,
    color: Colors.text.primary,
    fontWeight: '700',
  },
  noticeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[2],
    backgroundColor: Colors.background.secondary,
    padding: Spacing[3],
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border.default,
    marginHorizontal: Spacing[2],
  },
  noticeText: {
    ...Typography.caption,
    color: Colors.text.secondary,
    fontSize: 11,
    flex: 1,
    lineHeight: 16,
  },
  footer: {
    width: '100%',
  },
});

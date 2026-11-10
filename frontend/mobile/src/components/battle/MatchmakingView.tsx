import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Radius, Spacing, Typography } from '@/constants/theme';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import type { BattleMode } from '@/types/battle.types';

interface MatchmakingViewProps {
  mode: BattleMode;
  examName: string;
  onCancel: () => void;
  onOpponentFound: () => void;
}

export const MatchmakingView: React.FC<MatchmakingViewProps> = ({
  mode,
  examName,
  onCancel,
  onOpponentFound,
}) => {
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  const isClassic = mode === 'classic';
  const modeTitle = isClassic ? 'Classic Duel (10 Qs)' : 'Quick Duel (5 Qs)';
  const accentColor = isClassic ? Colors.accent.purple : Colors.accent.blue;

  useEffect(() => {
    // 1. Ticking elapsed timer
    const timerInterval = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);

    // 2. Simulated matchmaking trigger after 2.8 seconds
    const matchTimer = setTimeout(() => {
      onOpponentFound();
    }, 2800);

    return () => {
      clearInterval(timerInterval);
      clearTimeout(matchTimer);
    };
  }, [onOpponentFound]);

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  return (
    <View style={styles.container}>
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
        <Text style={styles.statusTitle}>Searching for Opponent...</Text>
        <Text style={styles.statusSubtitle}>
          Finding an aspirant with matching ELO rating in {examName}
        </Text>

        <View style={styles.timerPill}>
          <ActivityIndicator size="small" color={accentColor} />
          <Text style={styles.timerText}>Queue Time: {formatTime(elapsedSeconds)}</Text>
        </View>
      </View>

      {/* Simulated matchmaking disclaimer */}
      <View style={styles.noticeBox}>
        <Ionicons name="information-circle-outline" size={16} color={Colors.text.muted} />
        <Text style={styles.noticeText}>
          Simulation Mode: Simulating real-time matchmaking queue. Will connect to Go WebSocket in Phase 12.
        </Text>
      </View>

      {/* Cancel CTA */}
      <View style={styles.footer}>
        <Button
          title="Cancel Matchmaking"
          onPress={onCancel}
          variant="secondary"
          size="md"
          icon={<Ionicons name="close" size={16} color={Colors.accent.blue} />}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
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
    color: Colors.text.muted,
    fontSize: 11,
    flex: 1,
  },
  footer: {
    width: '100%',
  },
});


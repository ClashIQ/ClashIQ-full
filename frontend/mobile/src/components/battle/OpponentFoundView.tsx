import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, ScrollView } from 'react-native';
import { Colors, Radius, Spacing, Typography } from '@/constants/theme';
import { Badge } from '@/components/common/Badge';
import type { BattlePlayer, BattleMode } from '@/types/battle.types';

interface OpponentFoundViewProps {
  player: BattlePlayer;
  opponent: BattlePlayer;
  mode: BattleMode;
  examName: string;
  onCountdownComplete: () => void;
}

export const OpponentFoundView: React.FC<OpponentFoundViewProps> = ({
  player,
  opponent,
  mode,
  examName,
  onCountdownComplete,
}) => {
  const [countdown, setCountdown] = useState(3);

  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => {
        setCountdown((prev) => prev - 1);
      }, 1000);
      return () => clearTimeout(timer);
    } else {
      const launchTimer = setTimeout(() => {
        onCountdownComplete();
      }, 600);
      return () => clearTimeout(launchTimer);
    }
  }, [countdown, onCountdownComplete]);

  const isClassic = mode === 'classic';

  return (
    <ScrollView
      style={styles.scrollView}
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
    >
      {/* Top Banner */}
      <View style={styles.topBanner}>
        <Badge
          label="MATCH FOUND!"
          variant="success"
          style={styles.bannerBadge}
        />
        <Text style={styles.examLabel}>{examName} • {isClassic ? 'Classic Duel (10 Qs)' : 'Quick Duel (5 Qs)'}</Text>
      </View>

      {/* Versus Grid */}
      <View style={styles.versusContainer}>
        {/* Player 1 (You) */}
        <View style={styles.playerCard}>
          <View style={[styles.avatar, { borderColor: Colors.accent.blue }]}>
            <Text style={styles.avatarText}>{player.avatarInitials}</Text>
          </View>
          <Text style={styles.playerName} numberOfLines={1}>
            {player.name}
          </Text>
          <Text style={styles.playerElo}>{player.rating} ELO</Text>
          <Badge label="YOU" variant="blue" style={styles.roleBadge} />
        </View>

        {/* VS Center Indicator */}
        <View style={styles.vsCircle}>
          <Text style={styles.vsText}>VS</Text>
        </View>

        {/* Player 2 (Opponent) */}
        <View style={styles.playerCard}>
          <View style={[styles.avatar, { borderColor: Colors.status.error }]}>
            <Text style={styles.avatarText}>{opponent.avatarInitials}</Text>
          </View>
          <Text style={styles.playerName} numberOfLines={1}>
            {opponent.name}
          </Text>
          <Text style={styles.playerElo}>{opponent.rating} ELO</Text>
          <Badge label="OPPONENT" variant="warning" style={styles.roleBadge} />
        </View>
      </View>

      {/* Countdown Card */}
      <View style={styles.countdownBox}>
        <Text style={styles.countdownLabel}>Duel starts in</Text>
        <View style={styles.countdownNumberCircle}>
          <Text style={styles.countdownNumber}>
            {countdown > 0 ? countdown : 'GO!'}
          </Text>
        </View>
        <Text style={styles.countdownTip}>
          Beating a higher-rated opponent earns more Elo.
        </Text>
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
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  topBanner: {
    alignItems: 'center',
    gap: Spacing[2],
  },
  bannerBadge: {
    paddingHorizontal: Spacing[4],
    paddingVertical: Spacing[1],
  },
  examLabel: {
    ...Typography.caption,
    color: Colors.text.secondary,
    fontWeight: '600',
  },
  versusContainer: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    backgroundColor: Colors.background.secondary,
    borderRadius: Radius.xl,
    borderWidth: 1.5,
    borderColor: Colors.border.default,
    paddingVertical: Spacing[6],
    paddingHorizontal: Spacing[2],
  },
  playerCard: {
    alignItems: 'center',
    gap: Spacing[1],
    flex: 1,
    minWidth: 0,
    maxWidth: 110,
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: Colors.background.tertiary,
    borderWidth: 2.5,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing[1],
  },
  avatarText: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '800',
  },
  playerName: {
    ...Typography.body,
    fontWeight: '700',
    color: Colors.text.primary,
    textAlign: 'center',
  },
  playerElo: {
    ...Typography.caption,
    color: Colors.text.muted,
  },
  roleBadge: {
    marginTop: 4,
    paddingHorizontal: 8,
    paddingVertical: 1,
  },
  vsCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    borderWidth: 2,
    borderColor: Colors.status.error,
    alignItems: 'center',
    justifyContent: 'center',
  },
  vsText: {
    color: Colors.status.error,
    fontSize: 14,
    fontWeight: '900',
    fontStyle: 'italic',
  },
  countdownBox: {
    alignItems: 'center',
    gap: Spacing[2],
  },
  countdownLabel: {
    ...Typography.body,
    color: Colors.text.secondary,
    fontWeight: '600',
  },
  countdownNumberCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: Colors.background.secondary,
    borderWidth: 2,
    borderColor: Colors.accent.blue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countdownNumber: {
    ...Typography.display,
    fontSize: 32,
    fontWeight: '900',
    color: Colors.status.warning,
  },
  countdownTip: {
    ...Typography.caption,
    color: Colors.text.muted,
    textAlign: 'center',
  },
});


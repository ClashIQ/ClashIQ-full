import React from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Radius, Spacing, Typography } from '@/constants/theme';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import type { BattlePlayer, BattleSessionResult } from '@/types/battle.types';

interface BattleResultsViewProps {
  player: BattlePlayer;
  opponent: BattlePlayer;
  result: BattleSessionResult;
  onPlayAgain: () => void;
  onReturnHome: () => void;
}

export const BattleResultsView: React.FC<BattleResultsViewProps> = ({
  player,
  opponent,
  result,
  onPlayAgain,
  onReturnHome,
}) => {
  const isVictory = result.winner === 'player';
  const isDraw = result.winner === 'draw';

  const outcomeTitle = isVictory
    ? 'VICTORY!'
    : isDraw
    ? 'DRAW MATCH'
    : 'DEFEAT';

  const outcomeSubtitle = isVictory
    ? 'Superior accuracy and fast reflexes claimed the win!'
    : isDraw
    ? 'Evenly matched duel! Great competitive effort.'
    : 'Tough match. Review missed questions and queue up for revenge!';

  const bannerColor = isVictory
    ? Colors.status.success
    : isDraw
    ? Colors.status.warning
    : Colors.status.error;

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
    >
      {/* Outcome Hero Card */}
      <View style={[styles.heroCard, { borderColor: bannerColor }]}>
        <View style={[styles.iconCircle, { backgroundColor: 'rgba(255, 255, 255, 0.05)' }]}>
          <Ionicons
            name={isVictory ? 'trophy' : isDraw ? 'shield' : 'skull-outline'}
            size={48}
            color={bannerColor}
          />
        </View>

        <Badge
          label={outcomeTitle}
          variant={isVictory ? 'success' : isDraw ? 'warning' : 'purple'}
          style={styles.outcomeBadge}
        />

        <Text style={styles.heroTitle}>{outcomeTitle}</Text>
        <Text style={styles.heroSubtitle}>{outcomeSubtitle}</Text>

        {/* ELO Rating & XP Pill */}
        <View style={styles.rewardRow}>
          {/* ELO Change */}
          <View style={styles.rewardPill}>
            <Ionicons
              name={result.ratingChange >= 0 ? 'trending-up' : 'trending-down'}
              size={16}
              color={result.ratingChange >= 0 ? Colors.status.success : Colors.status.error}
            />
            <Text
              style={[
                styles.rewardPillText,
                {
                  color:
                    result.ratingChange >= 0 ? Colors.status.success : Colors.status.error,
                },
              ]}
            >
              {result.ratingChange >= 0 ? `+${result.ratingChange}` : result.ratingChange} ELO
            </Text>
            <Text style={styles.newRatingSub}>({result.newRating})</Text>
          </View>

          {/* XP Reward */}
          <View style={styles.rewardPill}>
            <Ionicons name="flash" size={15} color={Colors.status.warning} />
            <Text style={[styles.rewardPillText, { color: Colors.status.warning }]}>
              +{result.xpEarned} XP
            </Text>
          </View>
        </View>
      </View>

      {/* Head-to-Head Comparison Card */}
      <View style={styles.comparisonCard}>
        <Text style={styles.comparisonHeader}>Match Breakdown</Text>

        {/* Player Headers */}
        <View style={styles.playersRow}>
          {/* You */}
          <View style={styles.playerHeaderCol}>
            <View style={[styles.miniAvatar, { borderColor: Colors.accent.blue }]}>
              <Text style={styles.avatarText}>{player.avatarInitials}</Text>
            </View>
            <Text style={styles.playerName}>{player.name.split(' ')[0]} (You)</Text>
          </View>

          <Text style={styles.vsCenterText}>VS</Text>

          {/* Opponent */}
          <View style={[styles.playerHeaderCol, { alignItems: 'flex-end' }]}>
            <View style={[styles.miniAvatar, { borderColor: Colors.status.error }]}>
              <Text style={styles.avatarText}>{opponent.avatarInitials}</Text>
            </View>
            <Text style={styles.playerName}>{opponent.name.split(' ')[0]}</Text>
          </View>
        </View>

        {/* Metric 1: Final Score */}
        <View style={styles.statRow}>
          <Text style={[styles.statValue, { color: Colors.accent.blue }]}>
            {result.playerScore} pts
          </Text>
          <Text style={styles.statLabel}>Final Score</Text>
          <Text style={[styles.statValue, { color: Colors.status.error }]}>
            {result.opponentScore} pts
          </Text>
        </View>

        {/* Metric 2: Correct Answers */}
        <View style={styles.statRow}>
          <Text style={styles.statValue}>{result.playerCorrectAnswers}</Text>
          <Text style={styles.statLabel}>Correct Answers</Text>
          <Text style={styles.statValue}>{result.opponentCorrectAnswers}</Text>
        </View>

        {/* Metric 3: Response Speed */}
        <View style={styles.statRow}>
          <Text style={styles.statValue}>{result.playerAvgSpeedSeconds}s</Text>
          <Text style={styles.statLabel}>Avg Speed / Question</Text>
          <Text style={styles.statValue}>{result.opponentAvgSpeedSeconds}s</Text>
        </View>
      </View>

      {/* Action Buttons */}
      <View style={styles.actions}>
        <Button
          title="Play Another Duel"
          onPress={onPlayAgain}
          variant="primary"
          size="lg"
          icon={<Ionicons name="refresh" size={18} color="#FFFFFF" />}
        />

        <Button
          title="Return to Dashboard"
          onPress={onReturnHome}
          variant="secondary"
          size="md"
        />
      </View>

      <View style={{ height: Spacing[6] }} />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: Spacing[4],
    paddingTop: Spacing[4],
    paddingBottom: Spacing[8],
    gap: Spacing[4],
  },
  heroCard: {
    backgroundColor: Colors.background.secondary,
    borderRadius: Radius.xl,
    padding: Spacing[6],
    alignItems: 'center',
    gap: Spacing[3],
    borderWidth: 1.5,
  },
  iconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.border.default,
  },
  outcomeBadge: {
    paddingHorizontal: Spacing[4],
    paddingVertical: 2,
  },
  heroTitle: {
    ...Typography.display,
    fontSize: 28,
    fontWeight: '900',
    color: Colors.text.primary,
    textAlign: 'center',
  },
  heroSubtitle: {
    ...Typography.body,
    color: Colors.text.secondary,
    textAlign: 'center',
    lineHeight: 20,
  },
  rewardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[3],
    marginTop: Spacing[2],
  },
  rewardPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.background.primary,
    paddingVertical: Spacing[2],
    paddingHorizontal: Spacing[3],
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: Colors.border.default,
  },
  rewardPillText: {
    ...Typography.label,
    fontWeight: '800',
  },
  newRatingSub: {
    ...Typography.caption,
    fontSize: 10,
    color: Colors.text.muted,
  },
  comparisonCard: {
    backgroundColor: Colors.background.secondary,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border.default,
    padding: Spacing[4],
    gap: Spacing[3],
  },
  comparisonHeader: {
    ...Typography.label,
    color: Colors.text.muted,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  playersRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: Spacing[2],
    borderBottomWidth: 1,
    borderBottomColor: Colors.border.default,
  },
  playerHeaderCol: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[2],
  },
  miniAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.background.tertiary,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 12,
  },
  playerName: {
    ...Typography.caption,
    fontWeight: '700',
    color: Colors.text.primary,
  },
  vsCenterText: {
    ...Typography.caption,
    fontWeight: '900',
    fontStyle: 'italic',
    color: Colors.status.error,
  },
  statRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: Spacing[1],
  },
  statValue: {
    ...Typography.body,
    fontWeight: '700',
    color: Colors.text.primary,
    width: 60,
    textAlign: 'center',
  },
  statLabel: {
    ...Typography.caption,
    color: Colors.text.muted,
    flex: 1,
    textAlign: 'center',
  },
  actions: {
    gap: Spacing[3],
  },
});


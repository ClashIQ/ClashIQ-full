import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  Modal,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Radius, Spacing, Typography } from '@/constants/theme';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { battleSocket } from '@/services/websocket/battle.socket';
import { API_CONFIG } from '@/constants/config';
import type { BattlePlayer, BattleSessionResult } from '@/types/battle.types';
import type { WSRematchRequestedPayload, WSRematchAcceptedPayload, WSRematchDeclinedPayload } from '@/types/api';

interface BattleResultsViewProps {
  player: BattlePlayer;
  opponent: BattlePlayer;
  result: BattleSessionResult;
  battleId?: string | null;
  onRematchAccepted?: (newBattleId: string) => void;
  onPlayAgain: () => void;
  onReturnHome: () => void;
}

export const BattleResultsView: React.FC<BattleResultsViewProps> = ({
  player,
  opponent,
  result,
  battleId,
  onRematchAccepted,
  onPlayAgain,
  onReturnHome,
}) => {
  const [rematchRequestedByMe, setRematchRequestedByMe] = useState(false);
  const [incomingRematchVisible, setIncomingRematchVisible] = useState(false);
  const [rematchStatusNotice, setRematchStatusNotice] = useState<string | null>(null);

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

  // Listen for WebSocket rematch events
  useEffect(() => {
    const unsubRequested = battleSocket.on<WSRematchRequestedPayload>('rematch_requested', (payload) => {
      if (payload.battle_id === battleId && !rematchRequestedByMe) {
        setIncomingRematchVisible(true);
      }
    });

    const unsubAccepted = battleSocket.on<WSRematchAcceptedPayload>('rematch_accepted', (payload) => {
      if (payload.old_battle_id && payload.old_battle_id !== battleId) return;
      setIncomingRematchVisible(false);
      setRematchRequestedByMe(false);
      const newId = payload.new_battle_id || payload.battle_id;
      if (newId && onRematchAccepted) {
        onRematchAccepted(newId);
      } else {
        onPlayAgain();
      }
    });

    const unsubDeclined = battleSocket.on<WSRematchDeclinedPayload>('rematch_declined', (payload) => {
      if (payload.battle_id !== battleId) return;
      setRematchRequestedByMe(false);
      setIncomingRematchVisible(false);
      setRematchStatusNotice(`${opponent.name} declined the rematch.`);
      setTimeout(() => setRematchStatusNotice(null), 4000);
    });

    const unsubFailed = battleSocket.on<WSRematchDeclinedPayload>('rematch_failed', (payload) => {
      if (payload.battle_id !== battleId) return;
      setRematchRequestedByMe(false);
      setIncomingRematchVisible(false);
      setRematchStatusNotice('Could not start the rematch. Try again.');
    });

    return () => {
      unsubFailed();
      unsubRequested();
      unsubAccepted();
      unsubDeclined();
    };
  }, [battleId, rematchRequestedByMe, opponent.name, onRematchAccepted, onPlayAgain]);

  // Handle tap on Rematch button
  const handleRematchPress = () => {
    setRematchRequestedByMe(true);
    setRematchStatusNotice('Rematch requested! Waiting for opponent...');

    if (!API_CONFIG.USE_MOCK && battleId) {
      battleSocket.requestRematch(battleId);
    } else {
      // Mock mode fallback: simulate opponent accepting after 1.2s
      setTimeout(() => {
        setRematchRequestedByMe(false);
        if (onRematchAccepted) {
          onRematchAccepted('mock-rematch-' + Date.now());
        } else {
          onPlayAgain();
        }
      }, 1200);
    }
  };

  // Handle accepting the pop-up
  const handleAcceptRematch = () => {
    setIncomingRematchVisible(false);
    if (!API_CONFIG.USE_MOCK && battleId) {
      battleSocket.acceptRematch(battleId);
    } else {
      if (onRematchAccepted) {
        onRematchAccepted('mock-rematch-' + Date.now());
      } else {
        onPlayAgain();
      }
    }
  };

  // Handle declining the pop-up
  const handleDeclineRematch = () => {
    setIncomingRematchVisible(false);
    if (!API_CONFIG.USE_MOCK && battleId) {
      battleSocket.declineRematch(battleId);
    }
  };

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
    >
      {/* Rematch Status Toast Notice */}
      {rematchStatusNotice && (
        <View style={styles.rematchBanner}>
          {rematchRequestedByMe ? (
            <ActivityIndicator size="small" color={Colors.accent.blue} />
          ) : (
            <Ionicons name="information-circle-outline" size={16} color={Colors.text.primary} />
          )}
          <Text style={styles.rematchBannerText}>{rematchStatusNotice}</Text>
        </View>
      )}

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
            {result.playerScore.toFixed(2)} pts
          </Text>
          <Text style={styles.statLabel}>Final Score</Text>
          <Text style={[styles.statValue, { color: Colors.status.error }]}>
            {result.opponentScore.toFixed(2)} pts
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
          title={rematchRequestedByMe ? "Waiting for Opponent..." : "Request Rematch ⚔️"}
          onPress={handleRematchPress}
          disabled={rematchRequestedByMe}
          variant="primary"
          size="lg"
          icon={
            rematchRequestedByMe ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Ionicons name="refresh" size={18} color="#FFFFFF" />
            )
          }
        />

        <Button
          title="Find New Match"
          onPress={onPlayAgain}
          variant="secondary"
          size="md"
          icon={<Ionicons name="search-outline" size={16} color={Colors.text.primary} />}
        />

        <Button
          title="Return to Dashboard"
          onPress={onReturnHome}
          variant="ghost"
          size="sm"
        />
      </View>

      {/* Incoming Rematch Request Pop-Up Modal */}
      <Modal
        visible={incomingRematchVisible}
        transparent
        animationType="fade"
        onRequestClose={handleDeclineRematch}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalIconCircle}>
              <Ionicons name="refresh" size={32} color={Colors.accent.blue} />
            </View>

            <Text style={styles.modalTitle}>Rematch Challenge!</Text>
            <Text style={styles.modalSubtitle}>
              <Text style={{ fontWeight: '700', color: Colors.text.primary }}>{opponent.name}</Text> wants an instant rematch! Do you accept?
            </Text>

            <View style={styles.modalButtonsRow}>
              <View style={{ flex: 1 }}>
                <Button
                  title="Decline"
                  onPress={handleDeclineRematch}
                  variant="secondary"
                  size="md"
                />
              </View>
              <View style={{ flex: 1 }}>
                <Button
                  title="Accept Rematch ⚔️"
                  onPress={handleAcceptRematch}
                  variant="primary"
                  size="md"
                />
              </View>
            </View>
          </View>
        </View>
      </Modal>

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
  rematchBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[2],
    backgroundColor: Colors.background.secondary,
    paddingVertical: Spacing[3],
    paddingHorizontal: Spacing[4],
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    borderColor: Colors.accent.blue,
  },
  rematchBannerText: {
    ...Typography.body,
    color: Colors.text.primary,
    fontWeight: '600',
    flex: 1,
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
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(5, 8, 16, 0.85)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing[4],
  },
  modalCard: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: Colors.background.secondary,
    borderRadius: Radius.xl,
    padding: Spacing[5],
    alignItems: 'center',
    gap: Spacing[3],
    borderWidth: 1.5,
    borderColor: Colors.accent.blue,
    elevation: 10,
  },
  modalIconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(242, 170, 96, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalTitle: {
    ...Typography.h2,
    color: Colors.text.primary,
    textAlign: 'center',
  },
  modalSubtitle: {
    ...Typography.body,
    color: Colors.text.secondary,
    textAlign: 'center',
    lineHeight: 22,
  },
  modalButtonsRow: {
    flexDirection: 'row',
    gap: Spacing[3],
    width: '100%',
    marginTop: Spacing[2],
  },
});

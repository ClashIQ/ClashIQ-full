import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  Modal,
  Pressable,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Radius, Spacing, Typography } from '@/constants/theme';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import type { BattleMode } from '@/types/dashboard.types';

interface BattleMatchmakingModalProps {
  visible: boolean;
  mode: BattleMode | null;
  onClose: () => void;
}

export const BattleMatchmakingModal: React.FC<BattleMatchmakingModalProps> = ({
  visible,
  mode,
  onClose,
}) => {
  const [matchState, setMatchState] = useState<'searching' | 'found'>('searching');
  const [countdown, setCountdown] = useState(3);

  useEffect(() => {
    let searchTimer: ReturnType<typeof setTimeout>;

    if (visible) {
      setMatchState('searching');
      setCountdown(3);

      // Simulate finding opponent in 2 seconds
      searchTimer = setTimeout(() => {
        setMatchState('found');
      }, 2000);
    }

    return () => {
      clearTimeout(searchTimer);
    };
  }, [visible]);

  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    if (matchState === 'found' && countdown > 0) {
      interval = setInterval(() => {
        setCountdown((prev) => prev - 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [matchState, countdown]);

  if (!mode) return null;

  const isClassic = mode === 'classic';
  const modeTitle = isClassic ? 'Classic Duel (10 Qs)' : 'Quick Duel (5 Qs)';

  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <SafeAreaView style={styles.container}>
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
          <View style={styles.card}>
            {/* Header */}
            <View style={styles.header}>
              <Badge
                label={modeTitle}
                variant={isClassic ? 'purple' : 'blue'}
              />
              <Pressable
                onPress={onClose}
                style={({ pressed }) => [
                  styles.closeBtn,
                  pressed && { opacity: 0.7 },
                ]}
              >
                <Ionicons name="close" size={18} color={Colors.text.secondary} />
              </Pressable>
            </View>

            {/* Duel Players Container */}
            <View style={styles.versusContainer}>
              {/* Current Student (You) */}
              <View style={styles.playerCol}>
                <View style={[styles.avatar, { borderColor: Colors.accent.blue }]}>
                  <Text style={styles.avatarText}>RK</Text>
                </View>
                <Text style={styles.playerName}>Ravi Kumar</Text>
                <Text style={styles.playerElo}>1,420 ELO</Text>
                <Badge label="YOU" variant="blue" style={styles.miniBadge} />
              </View>

              {/* VS Badge / Pulse */}
              <View style={styles.vsCircle}>
                <Text style={styles.vsText}>VS</Text>
              </View>

              {/* Opponent */}
              <View style={styles.playerCol}>
                {matchState === 'searching' ? (
                  <>
                    <View style={[styles.avatar, styles.searchingAvatar]}>
                      <Ionicons name="search" size={24} color={Colors.text.muted} />
                    </View>
                    <Text style={styles.playerName}>Searching...</Text>
                    <Text style={styles.playerElo}>Matching Rank</Text>
                    <Badge label="LIVE QUEUE" variant="muted" style={styles.miniBadge} />
                  </>
                ) : (
                  <>
                    <View style={[styles.avatar, { borderColor: Colors.status.warning }]}>
                      <Text style={styles.avatarText}>AV</Text>
                    </View>
                    <Text style={styles.playerName}>Amit Verma</Text>
                    <Text style={styles.playerElo}>1,410 ELO</Text>
                    <Badge label="OPPONENT" variant="warning" style={styles.miniBadge} />
                  </>
                )}
              </View>
            </View>

            {/* Status Feedback */}
            <View style={styles.statusBox}>
              {matchState === 'searching' ? (
                <>
                  <Text style={styles.statusHeading}>Finding Opponent...</Text>
                  <Text style={styles.statusSub}>
                    Matching with aspirants studying SSC CGL syllabus
                  </Text>
                </>
              ) : (
                <>
                  <Text style={[styles.statusHeading, { color: Colors.status.success }]}>
                    Opponent Found!
                  </Text>
                  <Text style={styles.countdownText}>
                    Battle starts in{' '}
                    <Text style={{ color: Colors.status.warning, fontWeight: '800' }}>
                      {countdown > 0 ? countdown : 'Ready!'}
                    </Text>
                  </Text>
                  <Text style={styles.phaseNotice}>
                    (Phase 5 will launch the interactive Question & Timer arena)
                  </Text>
                </>
              )}
            </View>

            {/* Footer CTA */}
            <Button
              title={matchState === 'searching' ? 'Cancel Matchmaking' : 'Back to Dashboard'}
              onPress={onClose}
              variant="secondary"
              size="md"
            />
          </View>
          </ScrollView>
        </SafeAreaView>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(5, 8, 16, 0.88)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing[4],
  },
  container: {
    width: '100%',
    maxWidth: 400,
    maxHeight: '100%',
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  card: {
    backgroundColor: Colors.background.secondary,
    borderRadius: Radius.xl,
    borderWidth: 1.5,
    borderColor: Colors.border.default,
    padding: Spacing[5],
    gap: Spacing[4],
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  closeBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: Colors.background.tertiary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  versusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingVertical: Spacing[4],
    backgroundColor: Colors.background.primary,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
  },
  playerCol: {
    alignItems: 'center',
    gap: 4,
    width: 100,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Colors.background.tertiary,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  searchingAvatar: {
    borderColor: Colors.border.default,
    borderStyle: 'dashed',
  },
  avatarText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
  },
  playerName: {
    color: Colors.text.primary,
    fontSize: Typography.caption.fontSize,
    fontWeight: '700',
    textAlign: 'center',
  },
  playerElo: {
    color: Colors.text.muted,
    fontSize: 11,
  },
  miniBadge: {
    marginTop: 2,
    paddingVertical: 1,
    paddingHorizontal: 6,
  },
  vsCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    borderWidth: 1.5,
    borderColor: Colors.status.error,
    alignItems: 'center',
    justifyContent: 'center',
  },
  vsText: {
    color: Colors.status.error,
    fontSize: 13,
    fontWeight: '900',
    fontStyle: 'italic',
  },
  statusBox: {
    alignItems: 'center',
    gap: 4,
    paddingVertical: Spacing[2],
  },
  statusHeading: {
    color: Colors.text.primary,
    fontSize: Typography.h3.fontSize - 2,
    fontWeight: '700',
  },
  statusSub: {
    color: Colors.text.secondary,
    fontSize: Typography.caption.fontSize,
    textAlign: 'center',
  },
  countdownText: {
    color: Colors.text.secondary,
    fontSize: Typography.body.fontSize,
    marginTop: 2,
  },
  phaseNotice: {
    color: Colors.text.muted,
    fontSize: 10,
    marginTop: 4,
  },
});

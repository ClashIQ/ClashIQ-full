import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Radius, Spacing, Typography } from '@/constants/theme';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import type { BattleModeOption, BattleMode } from '@/types/dashboard.types';

interface BattleModesSectionProps {
  modes: BattleModeOption[];
  onStartBattle: (mode: BattleMode) => void;
  onOpenFriendChallenge?: () => void;
}

export const BattleModesSection: React.FC<BattleModesSectionProps> = ({
  modes,
  onStartBattle,
  onOpenFriendChallenge,
}) => {
  return (
    <View style={styles.container}>
      {/* Section Header */}
      <View style={styles.sectionHeader}>
        <View style={styles.titleRow}>
          <Ionicons name="game-controller-outline" size={18} color={Colors.accent.blue} />
          <Text style={styles.sectionTitle}>1v1 Battle Arena</Text>
        </View>
        <Text style={styles.sectionHint}>Live Head-to-Head Duels</Text>
      </View>

      {/* Modes Grid / Cards */}
      <View style={styles.cardsCol}>
        {modes.map((mode) => {
          const isClassic = mode.id === 'classic';
          const accentColor = isClassic ? Colors.accent.purple : Colors.accent.blue;
          const iconName = isClassic ? 'trophy' : 'flash';

          return (
            <View
              key={mode.id}
              style={[
                styles.modeCard,
                {
                  borderColor: isClassic
                    ? 'rgba(214, 139, 96, 0.4)'
                    : 'rgba(242, 170, 96, 0.4)',
                },
              ]}
            >
              {/* Header inside card */}
              <View style={styles.cardHeader}>
                <View style={styles.cardHeaderLeft}>
                  <View
                    style={[
                      styles.iconCircle,
                      {
                        backgroundColor: isClassic
                          ? 'rgba(214, 139, 96, 0.2)'
                          : 'rgba(242, 170, 96, 0.2)',
                      },
                    ]}
                  >
                    <Ionicons name={iconName} size={18} color={accentColor} />
                  </View>
                  <View>
                    <Text style={styles.modeTitle}>{mode.title}</Text>
                    <Text style={styles.modeSubtitle}>{mode.subtitle}</Text>
                  </View>
                </View>

                <Badge
                  label={mode.badge}
                  variant={isClassic ? 'purple' : 'blue'}
                />
              </View>

              {/* Description */}
              <Text style={styles.descriptionText}>{mode.description}</Text>

              {/* Specs Pills Row */}
              <View style={styles.specsRow}>
                <View style={styles.specItem}>
                  <Ionicons name="help-circle-outline" size={13} color={Colors.text.muted} />
                  <Text style={styles.specText}>{mode.questionCount} Questions</Text>
                </View>

                <View style={styles.specDot} />

                <View style={styles.specItem}>
                  <Ionicons name="stopwatch-outline" size={13} color={Colors.text.muted} />
                  <Text style={styles.specText}>{mode.timePerQuestionSeconds}s / Question</Text>
                </View>

                <View style={styles.specDot} />

                <View style={styles.specItem}>
                  <Ionicons name="star" size={12} color={Colors.status.warning} />
                  <Text style={[styles.specText, { color: Colors.status.warning }]}>
                    +{mode.xpReward} XP
                  </Text>
                </View>
              </View>

              {/* CTA Button */}
              <Button
                title={`Start ${mode.title}`}
                onPress={() => onStartBattle(mode.id)}
                variant={isClassic ? 'purple' : 'primary'}
                size="md"
                icon={<Ionicons name="play" size={15} color="#FFFFFF" />}
              />
            </View>
          );
        })}

        {/* Private Friend Challenge Banner */}
        {onOpenFriendChallenge && (
          <View style={styles.friendChallengeCard}>
            <View style={styles.friendCardContent}>
              <View style={styles.friendIconBox}>
                <Ionicons name="people" size={20} color={Colors.accent.purple} />
              </View>
              <View style={styles.friendTextBox}>
                <Text style={styles.friendTitle}>Custom Friend Challenge</Text>
                <Text style={styles.friendSubtitle}>
                  Create a private room code or join a friend's duel
                </Text>
              </View>
            </View>

            <Button
              title="Challenge a Friend"
              onPress={onOpenFriendChallenge}
              variant="secondary"
              size="sm"
              icon={<Ionicons name="key-outline" size={14} color={Colors.accent.blue} />}
            />
          </View>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    gap: Spacing[3],
  },
  sectionHeader: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: Spacing[1],
    paddingHorizontal: 2,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sectionTitle: {
    color: Colors.text.primary,
    fontSize: Typography.h3.fontSize,
    fontWeight: '700',
  },
  sectionHint: {
    color: Colors.text.muted,
    fontSize: Typography.caption.fontSize,
  },
  cardsCol: {
    gap: Spacing[3],
  },
  modeCard: {
    backgroundColor: Colors.background.secondary,
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    padding: Spacing[4],
    gap: Spacing[3],
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[3],
    flex: 1,
    minWidth: 0,
  },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modeTitle: {
    color: Colors.text.primary,
    fontSize: Typography.h3.fontSize - 1,
    fontWeight: '700',
    flexShrink: 1,
  },
  modeSubtitle: {
    color: Colors.text.secondary,
    fontSize: 11,
    fontWeight: '500',
  },
  descriptionText: {
    color: Colors.text.secondary,
    fontSize: Typography.body.fontSize,
    lineHeight: 20,
  },
  specsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: Spacing[2],
    backgroundColor: Colors.background.primary,
    paddingVertical: Spacing[2],
    paddingHorizontal: Spacing[3],
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
  },
  specItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  specText: {
    color: Colors.text.secondary,
    fontSize: Typography.caption.fontSize,
    fontWeight: '500',
  },
  specDot: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: Colors.border.default,
  },
  friendChallengeCard: {
    backgroundColor: Colors.background.secondary,
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    borderColor: 'rgba(214, 139, 96, 0.3)',
    padding: Spacing[4],
    gap: Spacing[3],
    marginTop: Spacing[1],
  },
  friendCardContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[3],
  },
  friendIconBox: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(214, 139, 96, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  friendTextBox: {
    flex: 1,
    gap: 2,
  },
  friendTitle: {
    ...Typography.body,
    fontWeight: '700',
    color: Colors.text.primary,
  },
  friendSubtitle: {
    ...Typography.caption,
    color: Colors.text.secondary,
    fontSize: 11,
  },
});


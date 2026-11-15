import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Radius, Spacing, Typography } from '@/constants/theme';
import { Button } from '@/components/common/Button';
import type { LeaderboardRankItem } from '@/types/dashboard.types';

interface LeaderboardPreviewProps {
  entries: LeaderboardRankItem[];
  onNavigateToLeaderboard: () => void;
}

export const LeaderboardPreview: React.FC<LeaderboardPreviewProps> = ({
  entries,
  onNavigateToLeaderboard,
}) => {
  const getRankBadgeStyle = (rank: number) => {
    switch (rank) {
      case 1:
        return {
          bg: 'rgba(245, 158, 11, 0.2)',
          border: 'rgba(245, 158, 11, 0.5)',
          color: Colors.status.warning,
          icon: 'trophy',
        };
      case 2:
        return {
          bg: 'rgba(156, 163, 175, 0.2)',
          border: 'rgba(156, 163, 175, 0.4)',
          color: '#D1D5DB',
          icon: 'medal',
        };
      case 3:
        return {
          bg: 'rgba(217, 119, 6, 0.2)',
          border: 'rgba(217, 119, 6, 0.4)',
          color: '#F59E0B',
          icon: 'medal',
        };
      default:
        return {
          bg: Colors.background.tertiary,
          border: Colors.border.default,
          color: Colors.accent.blueLight,
          icon: null,
        };
    }
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.sectionHeader}>
        <View style={styles.titleRow}>
          <Ionicons name="podium-outline" size={18} color={Colors.status.warning} />
          <Text style={styles.sectionTitle}>Weekly Leaderboard</Text>
        </View>
        <Text style={styles.sectionHint}>SSC CGL Division</Text>
      </View>

      {/* Leaderboard Card */}
      <View style={styles.card}>
        <View style={styles.list}>
          {entries.map((item) => {
            const badge = getRankBadgeStyle(item.rank);

            return (
              <View
                key={item.userId}
                style={[
                  styles.row,
                  item.isCurrentUser && styles.currentUserRow,
                ]}
              >
                {/* Rank Badge */}
                <View
                  style={[
                    styles.rankBox,
                    {
                      backgroundColor: badge.bg,
                      borderColor: badge.border,
                    },
                  ]}
                >
                  <Text style={[styles.rankNumber, { color: badge.color }]}>
                    #{item.rank}
                  </Text>
                </View>

                {/* Avatar / Initials */}
                <View
                  style={[
                    styles.avatar,
                    item.isCurrentUser && { backgroundColor: 'rgba(242, 170, 96, 0.25)' },
                  ]}
                >
                  <Text
                    style={[
                      styles.avatarText,
                      item.isCurrentUser && { color: Colors.accent.blueLight },
                    ]}
                  >
                    {item.initials}
                  </Text>
                </View>

                {/* Name */}
                <View style={styles.nameCol}>
                  <Text
                    style={[
                      styles.nameText,
                      item.isCurrentUser && styles.currentUserName,
                    ]}
                    numberOfLines={1}
                  >
                    {item.name}
                  </Text>
                  <Text style={styles.subText}>{item.winRate}% win rate</Text>
                </View>

                {/* Rating Points */}
                <View style={styles.scoreCol}>
                  <Text style={styles.ratingNumber}>
                    {item.rating.toLocaleString()}
                  </Text>
                  <Text style={styles.ratingLabel}>ELO</Text>
                </View>
              </View>
            );
          })}
        </View>

        {/* View Leaderboard CTA */}
        <Button
          title="View Full Leaderboard"
          onPress={onNavigateToLeaderboard}
          variant="secondary"
          size="md"
          icon={<Ionicons name="trophy-outline" size={15} color={Colors.accent.blue} />}
        />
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
  card: {
    backgroundColor: Colors.background.secondary,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border.default,
    padding: Spacing[4],
    gap: Spacing[4],
  },
  list: {
    gap: Spacing[2],
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing[2],
    paddingHorizontal: Spacing[3],
    borderRadius: Radius.md,
    backgroundColor: Colors.background.primary,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.04)',
    gap: Spacing[3],
  },
  currentUserRow: {
    backgroundColor: 'rgba(242, 170, 96, 0.08)',
    borderColor: 'rgba(242, 170, 96, 0.35)',
  },
  rankBox: {
    width: 32,
    height: 28,
    borderRadius: Radius.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rankNumber: {
    fontSize: 11,
    fontWeight: '800',
  },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.background.tertiary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: Colors.text.secondary,
    fontSize: 11,
    fontWeight: '700',
  },
  nameCol: {
    flex: 1,
    gap: 2,
  },
  nameText: {
    color: Colors.text.primary,
    fontSize: Typography.body.fontSize,
    fontWeight: '600',
  },
  currentUserName: {
    color: Colors.accent.blueLight,
    fontWeight: '700',
  },
  subText: {
    color: Colors.text.muted,
    fontSize: 11,
  },
  scoreCol: {
    alignItems: 'flex-end',
  },
  ratingNumber: {
    color: Colors.text.primary,
    fontSize: Typography.body.fontSize,
    fontWeight: '700',
  },
  ratingLabel: {
    color: Colors.text.muted,
    fontSize: 10,
    fontWeight: '600',
  },
});


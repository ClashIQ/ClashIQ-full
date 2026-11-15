import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Radius, Spacing, Typography } from '@/constants/theme';
import type { StudentStats } from '@/types/dashboard.types';

interface StatsGridProps {
  stats: StudentStats;
}

export const StatsGrid: React.FC<StatsGridProps> = ({ stats }) => {
  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.sectionHeader}>
        <View style={styles.titleRow}>
          <Ionicons name="stats-chart-outline" size={17} color={Colors.accent.purple} />
          <Text style={styles.sectionTitle}>Career Statistics</Text>
        </View>
        <Text style={styles.sectionHint}>Live Tier: {stats.tier}</Text>
      </View>

      {/* 2x2 Grid of Stat Cards */}
      <View style={styles.grid}>
        {/* Rating */}
        <View style={styles.statCard}>
          <View style={styles.cardTop}>
            <Text style={styles.statLabel}>Current Rating</Text>
            <View style={[styles.iconBox, { backgroundColor: 'rgba(245, 158, 11, 0.15)' }]}>
              <Ionicons name="trophy" size={14} color={Colors.status.warning} />
            </View>
          </View>
          <Text style={styles.statValue}>{stats.rating.toLocaleString()}</Text>
          <Text style={styles.statSubText}>{stats.tier}</Text>
        </View>

        {/* Total Battles */}
        <View style={styles.statCard}>
          <View style={styles.cardTop}>
            <Text style={styles.statLabel}>Total Battles</Text>
            <View style={[styles.iconBox, { backgroundColor: 'rgba(242, 170, 96, 0.15)' }]}>
              <Ionicons name="flash" size={14} color={Colors.accent.blue} />
            </View>
          </View>
          <Text style={styles.statValue}>{stats.totalBattles}</Text>
          <Text style={styles.statSubText}>{stats.wins}W • {stats.losses}L</Text>
        </View>

        {/* Win Rate */}
        <View style={styles.statCard}>
          <View style={styles.cardTop}>
            <Text style={styles.statLabel}>Win Rate</Text>
            <View style={[styles.iconBox, { backgroundColor: 'rgba(16, 185, 129, 0.15)' }]}>
              <Ionicons name="trending-up" size={14} color={Colors.status.success} />
            </View>
          </View>
          <Text style={[styles.statValue, { color: Colors.status.success }]}>
            {stats.winRate}%
          </Text>
          <Text style={styles.statSubText}>Top 15% Aspirants</Text>
        </View>

        {/* Accuracy */}
        <View style={styles.statCard}>
          <View style={styles.cardTop}>
            <Text style={styles.statLabel}>Accuracy</Text>
            <View style={[styles.iconBox, { backgroundColor: 'rgba(214, 139, 96, 0.15)' }]}>
              <Ionicons name="locate" size={14} color={Colors.accent.purple} />
            </View>
          </View>
          <Text style={styles.statValue}>{stats.accuracy}%</Text>
          <Text style={styles.statSubText}>First Attempt</Text>
        </View>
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
    color: Colors.status.warning,
    fontSize: Typography.caption.fontSize,
    fontWeight: '600',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing[3],
  },
  statCard: {
    flex: 1,
    minWidth: '47%',
    backgroundColor: Colors.background.secondary,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border.default,
    padding: Spacing[4],
    gap: 4,
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  statLabel: {
    color: Colors.text.secondary,
    fontSize: Typography.caption.fontSize,
    fontWeight: '500',
  },
  iconBox: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statValue: {
    color: Colors.text.primary,
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  statSubText: {
    color: Colors.text.muted,
    fontSize: 11,
    fontWeight: '500',
  },
});


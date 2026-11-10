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
import type { PracticeSessionResult } from '@/types/practice.types';

interface PracticeResultsViewProps {
  results: PracticeSessionResult;
  onPracticeAgain: () => void;
  onBackToHome: () => void;
}

export const PracticeResultsView: React.FC<PracticeResultsViewProps> = ({
  results,
  onPracticeAgain,
  onBackToHome,
}) => {
  const isGreatScore = results.accuracyPercentage >= 70;

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
    >
      {/* Trophy & Feedback Header */}
      <View style={styles.headerCard}>
        <View style={styles.trophyCircle}>
          <Ionicons
            name={isGreatScore ? 'trophy' : 'ribbon'}
            size={40}
            color={isGreatScore ? Colors.status.warning : Colors.accent.blue}
          />
        </View>

        <Badge
          label={isGreatScore ? 'EXCELLENT RUN' : 'PRACTICE COMPLETE'}
          variant={isGreatScore ? 'warning' : 'blue'}
        />

        <Text style={styles.headingTitle}>
          {isGreatScore ? 'Conceptual Mastery!' : 'Keep Pushing!'}
        </Text>
        <Text style={styles.headingSubtitle}>
          {isGreatScore
            ? 'Outstanding accuracy! You have strong grasp over these concepts.'
            : 'Review tricky questions and attempt another session to boost accuracy.'}
        </Text>
      </View>

      {/* Primary Metric: Accuracy Circle / Card */}
      <View style={styles.metricCard}>
        <View style={styles.accuracyRow}>
          <View>
            <Text style={styles.metricLabel}>Overall Accuracy</Text>
            <Text style={styles.accuracyValue}>{results.accuracyPercentage}%</Text>
          </View>
          <View style={styles.xpBox}>
            <Ionicons name="flash" size={16} color={Colors.status.warning} />
            <Text style={styles.xpText}>+{results.xpEarned} XP</Text>
          </View>
        </View>
      </View>

      {/* Breakdown Grid */}
      <View style={styles.grid}>
        {/* Total Questions */}
        <View style={styles.gridCard}>
          <Ionicons name="document-text-outline" size={20} color={Colors.text.muted} />
          <Text style={styles.gridValue}>{results.totalQuestions}</Text>
          <Text style={styles.gridLabel}>Total Questions</Text>
        </View>

        {/* Correct Answers */}
        <View style={styles.gridCard}>
          <Ionicons name="checkmark-circle-outline" size={20} color={Colors.status.success} />
          <Text style={[styles.gridValue, { color: Colors.status.success }]}>
            {results.correctAnswers}
          </Text>
          <Text style={styles.gridLabel}>Correct</Text>
        </View>

        {/* Incorrect Answers */}
        <View style={styles.gridCard}>
          <Ionicons name="close-circle-outline" size={20} color={Colors.status.error} />
          <Text style={[styles.gridValue, { color: Colors.status.error }]}>
            {results.incorrectAnswers}
          </Text>
          <Text style={styles.gridLabel}>Incorrect</Text>
        </View>
      </View>

      {/* Action Buttons */}
      <View style={styles.actions}>
        <Button
          title="Practice Again"
          onPress={onPracticeAgain}
          variant="primary"
          size="lg"
          icon={<Ionicons name="refresh" size={18} color="#FFFFFF" />}
        />

        <Button
          title="Back to Home Dashboard"
          onPress={onBackToHome}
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
  headerCard: {
    backgroundColor: Colors.background.secondary,
    borderRadius: Radius.xl,
    padding: Spacing[6],
    alignItems: 'center',
    textAlign: 'center',
    gap: Spacing[3],
    borderWidth: 1,
    borderColor: Colors.border.default,
  },
  trophyCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: Colors.background.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.border.default,
  },
  headingTitle: {
    ...Typography.h2,
    color: Colors.text.primary,
    textAlign: 'center',
  },
  headingSubtitle: {
    ...Typography.body,
    color: Colors.text.secondary,
    textAlign: 'center',
    lineHeight: 20,
  },
  metricCard: {
    backgroundColor: Colors.background.secondary,
    borderRadius: Radius.lg,
    padding: Spacing[5],
    borderWidth: 1,
    borderColor: Colors.border.default,
  },
  accuracyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  metricLabel: {
    ...Typography.caption,
    color: Colors.text.muted,
  },
  accuracyValue: {
    ...Typography.display,
    fontSize: 32,
    color: Colors.text.primary,
    fontWeight: '800',
  },
  xpBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(245, 158, 11, 0.12)',
    paddingVertical: Spacing[2],
    paddingHorizontal: Spacing[3],
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.3)',
  },
  xpText: {
    ...Typography.label,
    color: Colors.status.warning,
    fontWeight: '800',
  },
  grid: {
    flexDirection: 'row',
    gap: Spacing[3],
  },
  gridCard: {
    flex: 1,
    backgroundColor: Colors.background.secondary,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border.default,
    padding: Spacing[4],
    alignItems: 'center',
    gap: Spacing[1],
  },
  gridValue: {
    ...Typography.h2,
    color: Colors.text.primary,
    fontSize: 22,
    fontWeight: '700',
  },
  gridLabel: {
    ...Typography.caption,
    fontSize: 11,
    color: Colors.text.muted,
    textAlign: 'center',
  },
  actions: {
    gap: Spacing[3],
    marginTop: Spacing[2],
  },
});


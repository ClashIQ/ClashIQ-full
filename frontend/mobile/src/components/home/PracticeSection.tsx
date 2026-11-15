import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Radius, Spacing, Typography } from '@/constants/theme';
import { Button } from '@/components/common/Button';
import type { PracticeSubject } from '@/types/dashboard.types';

interface PracticeSectionProps {
  subjects: PracticeSubject[];
  onNavigateToPractice: () => void;
}

export const PracticeSection: React.FC<PracticeSectionProps> = ({
  subjects,
  onNavigateToPractice,
}) => {
  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.sectionHeader}>
        <View style={styles.titleRow}>
          <Ionicons name="book-outline" size={18} color={Colors.status.success} />
          <Text style={styles.sectionTitle}>Solo Practice</Text>
        </View>
        <Text style={styles.sectionHint}>Untimed • Step-by-Step Solutions</Text>
      </View>

      {/* Main Card */}
      <View style={styles.card}>
        <View style={styles.topInfo}>
          <Text style={styles.cardHeading}>Master High-Yield Topics</Text>
          <Text style={styles.cardSub}>
            Solve past year SSC CGL questions with instant answer reveal and comprehensive derivations.
          </Text>
        </View>

        {/* 2x2 Subjects Grid */}
        <View style={styles.subjectsGrid}>
          {subjects.map((sub) => (
            <View key={sub.id} style={styles.subjectChip}>
              <View style={styles.subjectTop}>
                <Ionicons
                  name={sub.icon as unknown as keyof typeof Ionicons.glyphMap}
                  size={14}
                  color={Colors.accent.blueLight}
                />
                <Text style={styles.masteryText}>{sub.masteryPercentage}%</Text>
              </View>
              <Text style={styles.subjectName} numberOfLines={1}>
                {sub.name}
              </Text>
              <Text style={styles.questionCount}>{sub.questionCount} Qs</Text>
            </View>
          ))}
        </View>

        {/* CTA */}
        <Button
          title="Practise Now"
          onPress={onNavigateToPractice}
          variant="secondary"
          size="md"
          icon={<Ionicons name="arrow-forward" size={15} color={Colors.accent.blue} />}
          iconPosition="right"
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
  topInfo: {
    gap: 4,
  },
  cardHeading: {
    color: Colors.text.primary,
    fontSize: Typography.bodyLg.fontSize,
    fontWeight: '700',
  },
  cardSub: {
    color: Colors.text.secondary,
    fontSize: Typography.body.fontSize,
    lineHeight: 20,
  },
  subjectsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing[2],
  },
  subjectChip: {
    flex: 1,
    minWidth: '47%',
    backgroundColor: Colors.background.primary,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border.default,
    padding: Spacing[3],
    gap: 4,
  },
  subjectTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  masteryText: {
    color: Colors.status.success,
    fontSize: 11,
    fontWeight: '700',
  },
  subjectName: {
    color: Colors.text.primary,
    fontSize: Typography.caption.fontSize,
    fontWeight: '600',
  },
  questionCount: {
    color: Colors.text.muted,
    fontSize: 11,
  },
});


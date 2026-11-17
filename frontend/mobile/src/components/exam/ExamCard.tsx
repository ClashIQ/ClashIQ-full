import React from 'react';
import { StyleSheet, Text, View, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Radius, Spacing, Typography } from '@/constants/theme';
import { Badge } from '@/components/common/Badge';
import type { Exam } from '@/types/exam.types';

interface ExamCardProps {
  exam: Exam;
  isSelected: boolean;
  onPress: () => void;
}

const CATEGORY_BADGE_VARIANT: Record<string, 'blue' | 'purple' | 'success' | 'warning' | 'muted'> = {
  SSC: 'blue',
  Railway: 'success',
  Banking: 'purple',
  StateGovt: 'warning',
};

export const ExamCard: React.FC<ExamCardProps> = ({ exam, isSelected, onPress }) => {
  const badgeVariant = CATEGORY_BADGE_VARIANT[exam.category] ?? 'muted';

  return (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={onPress}
      style={[styles.card, isSelected && styles.cardSelected]}
    >
      {/* Left: Text */}
      <View style={styles.info}>
        <View style={styles.titleRow}>
          <Text style={styles.name}>{exam.name}</Text>
          {exam.isPopular && (
            <Badge label="Popular" variant="warning" style={styles.popularBadge} />
          )}
        </View>
        <Text style={styles.description} numberOfLines={2}>
          {exam.description}
        </Text>
        <View style={styles.meta}>
          <Badge label={exam.category === 'StateGovt' ? 'State Govt' : exam.category} variant={badgeVariant} style={styles.catBadge} />
          {!!exam.estimatedAspirants && <Ionicons name="people-outline" size={12} color={Colors.text.muted} />}
          {!!exam.estimatedAspirants && <Text style={styles.metaText}>{exam.estimatedAspirants} aspirants</Text>}
          {exam.subjectsCount > 0 && <Ionicons name="book-outline" size={12} color={Colors.text.muted} />}
          {exam.subjectsCount > 0 && <Text style={styles.metaText}>{exam.subjectsCount} subjects</Text>}
        </View>
      </View>

      {/* Right: Radio indicator */}
      <View style={[styles.radio, isSelected && styles.radioSelected]}>
        {isSelected && (
          <View style={styles.radioInner} />
        )}
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.background.secondary,
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    borderColor: Colors.border.default,
    padding: Spacing[4],
    marginBottom: Spacing[3],
    gap: Spacing[3],
  },
  cardSelected: {
    borderColor: Colors.accent.blue,
    backgroundColor: 'rgba(242, 170, 96, 0.08)',
  },
  info: {
    flex: 1,
    gap: 5,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[2],
    flexWrap: 'wrap',
  },
  name: {
    ...Typography.h3,
    color: Colors.text.primary,
    fontSize: 15,
  },
  popularBadge: {
    paddingVertical: 1,
    paddingHorizontal: 5,
  },
  description: {
    ...Typography.caption,
    color: Colors.text.secondary,
    lineHeight: 16,
  },
  meta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 3,
    flexWrap: 'wrap',
  },
  catBadge: {
    paddingVertical: 1,
    paddingHorizontal: 6,
    marginRight: 2,
  },
  metaText: {
    ...Typography.caption,
    color: Colors.text.muted,
    fontSize: 11,
  },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: Colors.border.default,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  radioSelected: {
    borderColor: Colors.accent.blue,
  },
  radioInner: {
    width: 11,
    height: 11,
    borderRadius: 6,
    backgroundColor: Colors.accent.blue,
  },
});


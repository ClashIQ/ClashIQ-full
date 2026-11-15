import React from 'react';
import { StyleSheet, Text, View, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Radius, Spacing, Typography } from '@/constants/theme';
import { Badge } from '@/components/common/Badge';

interface ActiveExamCardProps {
  examName: string;
  category: string;
  daysRemaining: number;
  onChangeExam: () => void;
}

export const ActiveExamCard: React.FC<ActiveExamCardProps> = ({
  examName,
  category,
  daysRemaining,
  onChangeExam,
}) => {
  return (
    <View style={styles.card}>
      {/* Header with Category and Change CTA */}
      <View style={styles.headerRow}>
        <Badge
          label={category}
          variant="blue"
          icon={<Ionicons name="school-outline" size={12} color={Colors.accent.blueLight} />}
        />

        <Pressable
          onPress={onChangeExam}
          accessibilityRole="button"
          accessibilityLabel="Change Exam Type"
          style={({ pressed }) => [
            styles.changeBtn,
            pressed && { opacity: 0.8 },
          ]}
        >
          <Text style={styles.changeBtnText}>Change Exam Type</Text>
          <Ionicons name="chevron-forward" size={13} color={Colors.accent.blue} />
        </Pressable>
      </View>

      {/* Exam Title */}
      <View style={styles.bodyCol}>
        <Text style={styles.examTitle}>{examName}</Text>
        <Text style={styles.examSubtitle}>
          Matchmaking and solo practice questions are aligned to this syllabus.
        </Text>
      </View>

      {/* Target Timer Chip */}
      <View style={styles.footerRow}>
        <View style={styles.targetBadge}>
          <Ionicons name="time-outline" size={13} color={Colors.status.warning} />
          <Text style={styles.targetText}>
            Target Exam Date: <Text style={styles.targetHighlight}>{daysRemaining} days left</Text>
          </Text>
        </View>

        <View style={styles.activeTag}>
          <View style={styles.greenDot} />
          <Text style={styles.activeLabel}>Active Exam</Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.background.secondary,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: 'rgba(242, 170, 96, 0.3)',
    padding: Spacing[4],
    gap: Spacing[3],
  },
  headerRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: Spacing[2],
  },
  changeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    minHeight: 44,
    marginLeft: 'auto',
    paddingHorizontal: Spacing[2],
    backgroundColor: 'rgba(242, 170, 96, 0.1)',
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: 'rgba(242, 170, 96, 0.25)',
  },
  changeBtnText: {
    color: Colors.accent.blue,
    fontSize: Typography.caption.fontSize,
    fontWeight: '600',
  },
  bodyCol: {
    gap: 4,
  },
  examTitle: {
    color: Colors.text.primary,
    fontSize: Typography.h3.fontSize,
    fontWeight: '700',
    lineHeight: 24,
  },
  examSubtitle: {
    color: Colors.text.secondary,
    fontSize: Typography.caption.fontSize,
    lineHeight: 18,
  },
  footerRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: Spacing[2],
    paddingTop: Spacing[2],
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.05)',
  },
  targetBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    flex: 1,
    minWidth: 0,
  },
  targetText: {
    color: Colors.text.secondary,
    fontSize: Typography.caption.fontSize,
    flexShrink: 1,
  },
  targetHighlight: {
    color: Colors.status.warning,
    fontWeight: '600',
  },
  activeTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginLeft: 'auto',
  },
  greenDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.status.success,
  },
  activeLabel: {
    color: Colors.text.muted,
    fontSize: 11,
    fontWeight: '500',
  },
});


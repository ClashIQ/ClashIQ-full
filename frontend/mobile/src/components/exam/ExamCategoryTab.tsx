import React from 'react';
import { StyleSheet, Text, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Radius, Spacing, Typography } from '@/constants/theme';
import type { ExamCategory } from '@/types/exam.types';

interface ExamCategoryTabProps {
  category: ExamCategory;
  isSelected: boolean;
  onPress: () => void;
}

export const ExamCategoryTab: React.FC<ExamCategoryTabProps> = ({
  category,
  isSelected,
  onPress,
}) => {
  return (
    <TouchableOpacity
      activeOpacity={0.75}
      onPress={onPress}
      style={[styles.tab, isSelected && styles.tabSelected]}
    >
      <Ionicons
        name={category.icon as any}
        size={14}
        color={isSelected ? Colors.accent.blue : Colors.text.muted}
        style={styles.icon}
      />
      <Text style={[styles.label, isSelected && styles.labelSelected]}>
        {category.label}
      </Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  tab: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing[2],
    paddingHorizontal: Spacing[3],
    borderRadius: Radius.full,
    backgroundColor: Colors.background.secondary,
    borderWidth: 1,
    borderColor: Colors.border.default,
    gap: 5,
    marginRight: Spacing[2],
  },
  tabSelected: {
    backgroundColor: 'rgba(242, 170, 96, 0.15)',
    borderColor: Colors.accent.blue,
  },
  icon: {
    marginRight: 1,
  },
  label: {
    ...Typography.label,
    color: Colors.text.muted,
  },
  labelSelected: {
    color: Colors.accent.blue,
    fontWeight: '700',
  },
});


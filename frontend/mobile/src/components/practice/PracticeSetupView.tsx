import React from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  Pressable,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Radius, Spacing, Typography } from '@/constants/theme';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { PRACTICE_SUBJECTS } from '@/mock/practice.mock';
import type { DifficultyLevel } from '@/types/practice.types';

interface PracticeSetupViewProps {
  activeExamName: string;
  selectedSubject: string;
  onSelectSubject: (subjectName: string) => void;
  selectedTopic: string;
  onSelectTopic: (topicName: string) => void;
  selectedDifficulty: DifficultyLevel;
  onSelectDifficulty: (difficulty: DifficultyLevel) => void;
  onStartPractice: () => void;
}

const DIFFICULTIES: { id: DifficultyLevel; label: string; color: string }[] = [
  { id: 'EASY', label: 'Easy', color: Colors.status.success },
  { id: 'MEDIUM', label: 'Medium', color: Colors.status.warning },
  { id: 'HARD', label: 'Hard', color: Colors.status.error },
];

export const PracticeSetupView: React.FC<PracticeSetupViewProps> = ({
  activeExamName,
  selectedSubject,
  onSelectSubject,
  selectedTopic,
  onSelectTopic,
  selectedDifficulty,
  onSelectDifficulty,
  onStartPractice,
}) => {
  const currentSubjectObj =
    PRACTICE_SUBJECTS.find((s) => s.name === selectedSubject) ?? PRACTICE_SUBJECTS[0];

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
    >
      {/* Active Exam Banner */}
      <View style={styles.examBanner}>
        <View style={styles.examBannerLeft}>
          <Text style={styles.examBannerSub}>Target Exam</Text>
          <Text style={styles.examBannerTitle}>{activeExamName}</Text>
        </View>
        <Badge label="ACTIVE" variant="blue" />
      </View>

      {/* Header Info */}
      <View style={styles.header}>
        <View style={styles.badgeRow}>
          <Badge label="SOLO PRACTICE" variant="success" />
          <Badge label="UNTIMED" variant="muted" />
        </View>
        <Text style={styles.title}>Practice Lab</Text>
        <Text style={styles.subtitle}>
          Master concepts at your own pace with instant explanations and accuracy tracking.
        </Text>
      </View>

      {/* Subject Selection */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>1. Select Subject</Text>
        <View style={styles.subjectsGrid}>
          {PRACTICE_SUBJECTS.map((sub) => {
            const isSelected = sub.name === selectedSubject;
            return (
              <Pressable
                key={sub.id}
                onPress={() => {
                  onSelectSubject(sub.name);
                  onSelectTopic(sub.topics[0]);
                }}
                style={({ pressed }) => [
                  styles.subjectCard,
                  isSelected && styles.subjectCardSelected,
                  pressed && { opacity: 0.8 },
                ]}
              >
                <View style={[styles.subjectIconBox, isSelected && styles.subjectIconBoxSelected]}>
                  <Ionicons
                    name={sub.icon as any}
                    size={20}
                    color={isSelected ? Colors.accent.blue : Colors.text.secondary}
                  />
                </View>
                <Text
                  style={[styles.subjectName, isSelected && styles.subjectNameSelected]}
                  numberOfLines={2}
                >
                  {sub.name}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Topic Selection */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>2. Choose Topic</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.topicsRow}
        >
          {currentSubjectObj.topics.map((t) => {
            const isSelected = t === selectedTopic;
            return (
              <Pressable
                key={t}
                onPress={() => onSelectTopic(t)}
                style={[styles.topicChip, isSelected && styles.topicChipSelected]}
              >
                <Text style={[styles.topicChipText, isSelected && styles.topicChipTextSelected]}>
                  {t}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {/* Difficulty Selection */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>3. Difficulty Level</Text>
        <View style={styles.diffRow}>
          {DIFFICULTIES.map((d) => {
            const isSelected = d.id === selectedDifficulty;
            return (
              <Pressable
                key={d.id}
                onPress={() => onSelectDifficulty(d.id)}
                style={[
                  styles.diffCard,
                  isSelected && {
                    borderColor: d.color,
                    backgroundColor: 'rgba(255, 255, 255, 0.05)',
                  },
                ]}
              >
                <View
                  style={[
                    styles.diffIndicator,
                    { backgroundColor: d.color },
                    isSelected && styles.diffIndicatorActive,
                  ]}
                />
                <Text style={[styles.diffLabel, isSelected && { color: Colors.text.primary }]}>
                  {d.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Session Highlights */}
      <View style={styles.featuresCard}>
        <View style={styles.featureItem}>
          <Ionicons name="checkmark-circle-outline" size={16} color={Colors.status.success} />
          <Text style={styles.featureText}>Instant step-by-step solutions</Text>
        </View>
        <View style={styles.featureItem}>
          <Ionicons name="flash-outline" size={16} color={Colors.status.warning} />
          <Text style={styles.featureText}>Earn up to +20 XP per correct question</Text>
        </View>
        <View style={styles.featureItem}>
          <Ionicons name="repeat-outline" size={16} color={Colors.accent.blue} />
          <Text style={styles.featureText}>Untimed environment for focused revision</Text>
        </View>
      </View>

      {/* Start Button */}
      <Button
        title="Start Practice Session"
        onPress={onStartPractice}
        variant="primary"
        size="lg"
        icon={<Ionicons name="play" size={18} color="#FFFFFF" />}
      />

      <View style={{ height: Spacing[6] }} />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: Spacing[4],
    paddingTop: Spacing[3],
    paddingBottom: Spacing[8],
    gap: Spacing[5],
  },
  examBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.background.secondary,
    padding: Spacing[4],
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border.default,
  },
  examBannerLeft: {
    gap: 2,
  },
  examBannerSub: {
    ...Typography.caption,
    color: Colors.text.muted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  examBannerTitle: {
    ...Typography.h3,
    color: Colors.text.primary,
  },
  header: {
    gap: Spacing[2],
  },
  badgeRow: {
    flexDirection: 'row',
    gap: Spacing[2],
  },
  title: {
    ...Typography.h1,
    color: Colors.text.primary,
  },
  subtitle: {
    ...Typography.body,
    color: Colors.text.secondary,
  },
  section: {
    gap: Spacing[3],
  },
  sectionTitle: {
    ...Typography.h3,
    fontSize: 16,
    color: Colors.text.primary,
  },
  subjectsGrid: {
    gap: Spacing[3],
  },
  subjectCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.background.secondary,
    borderWidth: 1.5,
    borderColor: Colors.border.default,
    borderRadius: Radius.lg,
    padding: Spacing[4],
    gap: Spacing[3],
  },
  subjectCardSelected: {
    borderColor: Colors.accent.blue,
    backgroundColor: 'rgba(242, 170, 96, 0.08)',
  },
  subjectIconBox: {
    width: 40,
    height: 40,
    borderRadius: Radius.md,
    backgroundColor: Colors.background.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  subjectIconBoxSelected: {
    backgroundColor: 'rgba(242, 170, 96, 0.15)',
  },
  subjectName: {
    ...Typography.body,
    color: Colors.text.secondary,
    fontWeight: '600',
    flex: 1,
  },
  subjectNameSelected: {
    color: Colors.text.primary,
  },
  topicsRow: {
    gap: Spacing[2],
  },
  topicChip: {
    paddingVertical: Spacing[2],
    paddingHorizontal: Spacing[4],
    borderRadius: Radius.full,
    backgroundColor: Colors.background.secondary,
    borderWidth: 1,
    borderColor: Colors.border.default,
  },
  topicChipSelected: {
    borderColor: Colors.accent.blue,
    backgroundColor: 'rgba(242, 170, 96, 0.15)',
  },
  topicChipText: {
    ...Typography.caption,
    color: Colors.text.secondary,
    fontWeight: '600',
  },
  topicChipTextSelected: {
    color: Colors.accent.blue,
  },
  diffRow: {
    flexDirection: 'row',
    gap: Spacing[3],
  },
  diffCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.background.secondary,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    borderColor: Colors.border.default,
    paddingVertical: Spacing[3],
    gap: Spacing[2],
  },
  diffIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    opacity: 0.5,
  },
  diffIndicatorActive: {
    opacity: 1,
    transform: [{ scale: 1.2 }],
  },
  diffLabel: {
    ...Typography.caption,
    fontWeight: '700',
    color: Colors.text.muted,
  },
  featuresCard: {
    backgroundColor: Colors.background.secondary,
    padding: Spacing[4],
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border.default,
    gap: Spacing[2],
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[2],
  },
  featureText: {
    ...Typography.caption,
    color: Colors.text.secondary,
  },
});


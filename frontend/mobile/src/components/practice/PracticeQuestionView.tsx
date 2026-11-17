import React, { useState } from 'react';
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
import { ProgressBar } from '@/components/common/ProgressBar';
import type { Question } from '@/types/practice.types';

interface PracticeQuestionViewProps {
  question: Question;
  currentIndex: number;
  totalQuestions: number;
  onAnswerSubmitted: (isCorrect: boolean, selectedOptionLabel: string) => void | Promise<void>;
  onNextQuestion: () => void;
  onQuit: () => void;
}

export const PracticeQuestionView: React.FC<PracticeQuestionViewProps> = ({
  question,
  currentIndex,
  totalQuestions,
  onAnswerSubmitted,
  onNextQuestion,
  onQuit,
}) => {
  const [selectedLabel, setSelectedLabel] = useState<string | null>(null);
  const [isSubmitted, setIsSubmitted] = useState<boolean>(false);
  const [saving, setSaving] = useState(false);

  const progress = (currentIndex + 1) / totalQuestions;
  const isLastQuestion = currentIndex + 1 >= totalQuestions;

  const handleSubmit = async () => {
    if (!selectedLabel || isSubmitted || saving) return;

    const chosenOption = question.options.find((opt) => opt.label === selectedLabel);
    const isCorrect = chosenOption?.is_correct ?? false;

    setSaving(true);
    try {
      await onAnswerSubmitted(isCorrect, selectedLabel);
      setIsSubmitted(true);
    } catch {
      setIsSubmitted(false);
    } finally { setSaving(false); }
  };

  const handleNext = () => {
    // Reset local question state
    onNextQuestion();
  };

  const chosenOption = question.options.find((opt) => opt.label === selectedLabel);
  const isCorrect = isSubmitted && (chosenOption?.is_correct ?? false);

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
    >
      {/* Top Bar: Progress and Quit */}
      <View style={styles.topBar}>
        <Pressable onPress={onQuit} style={styles.quitBtn} hitSlop={8}>
          <Ionicons name="close" size={20} color={Colors.text.secondary} />
        </Pressable>

        <View style={styles.progressSection}>
          <View style={styles.progressLabels}>
            <Text style={styles.progressText}>
              Question {currentIndex + 1} of {totalQuestions}
            </Text>
            <Badge
              label={question.difficulty}
              variant={
                question.difficulty === 'EASY'
                  ? 'success'
                  : question.difficulty === 'MEDIUM'
                  ? 'warning'
                  : 'purple'
              }
            />
          </View>
          <ProgressBar progress={progress} height={6} fillColor={Colors.accent.blue} />
        </View>
      </View>

      {/* Subject and Topic tag */}
      <View style={styles.metaRow}>
        <Text style={styles.metaSubject}>{question.subject}</Text>
        <Text style={styles.metaDot}>â€¢</Text>
        <Text style={styles.metaTopic}>{question.topic}</Text>
      </View>

      {/* Question Card */}
      <View style={styles.questionCard}>
        <Text style={styles.questionText}>{question.question_text}</Text>
      </View>

      {/* Multiple-Choice Options */}
      <View style={styles.optionsList}>
        {question.options.map((option) => {
          const isSelected = selectedLabel === option.label;

          const isOptionCorrect = option.is_correct;
          const isOptionSelectedIncorrect = isSubmitted && isSelected && !option.is_correct;
          const isOptionDimmed = isSubmitted && !option.is_correct && !isSelected;

          return (
            <Pressable
              key={option.label}
              disabled={isSubmitted || saving}
              onPress={() => setSelectedLabel(option.label)}
              style={({ pressed }) => [
                styles.optionCard,
                !isSubmitted && isSelected && styles.optionCardSelected,
                isSubmitted && isOptionCorrect && styles.optionCardCorrect,
                isOptionSelectedIncorrect && styles.optionCardIncorrect,
                isOptionDimmed && styles.optionCardDimmed,
                pressed && !isSubmitted && { opacity: 0.8 },
              ]}
            >
              <View
                style={[
                  styles.optionBadge,
                  !isSubmitted && isSelected && styles.optionBadgeSelected,
                  isSubmitted && isOptionCorrect && styles.optionBadgeCorrect,
                  isOptionSelectedIncorrect && styles.optionBadgeIncorrect,
                ]}
              >
                <Text
                  style={[
                    styles.optionBadgeText,
                    (!isSubmitted && isSelected) || (isSubmitted && (isOptionCorrect || isOptionSelectedIncorrect))
                      ? styles.optionBadgeTextSelected
                      : null,
                  ]}
                >
                  {option.label}
                </Text>
              </View>

              <Text
                style={[
                  styles.optionText,
                  isSubmitted && isOptionCorrect ? { color: Colors.text.primary } : null,
                ]}
              >
                {option.text}
              </Text>

              {/* Status Icons on submitted */}
              {isSubmitted && isOptionCorrect && (
                <Ionicons name="checkmark-circle" size={20} color={Colors.status.success} />
              )}
              {isOptionSelectedIncorrect && (
                <Ionicons name="close-circle" size={20} color={Colors.status.error} />
              )}
            </Pressable>
          );
        })}
      </View>

      {/* Submit / Action Button */}
      {!isSubmitted ? (
        <Button
          title={saving ? "Saving answer…" : "Check answer"}
          onPress={handleSubmit}
          disabled={!selectedLabel || saving}
          variant="primary"
          size="lg"
          icon={<Ionicons name="arrow-forward" size={18} color="#FFFFFF" />}
          iconPosition="right"
        />
      ) : (
        /* Answer Feedback Section */
        <View style={styles.feedbackContainer}>
          {/* Result Banner */}
          <View
            style={[
              styles.resultBanner,
              isCorrect ? styles.resultBannerCorrect : styles.resultBannerIncorrect,
            ]}
          >
            <Ionicons
              name={isCorrect ? 'checkmark-circle' : 'close-circle'}
              size={24}
              color={isCorrect ? Colors.status.success : Colors.status.error}
            />
            <View style={styles.resultBannerText}>
              <Text
                style={[
                  styles.resultTitle,
                  { color: isCorrect ? Colors.status.success : Colors.status.error },
                ]}
              >
                {isCorrect ? 'Correct Answer!' : 'Incorrect Answer'}
              </Text>
              <Text style={styles.resultSubtitle}>
                {isCorrect ? 'Answer saved' : 'Review the solution below'}
              </Text>
            </View>
          </View>

          {/* Explanation Box */}
          <View style={styles.explanationCard}>
            <View style={styles.explanationHeader}>
              <Ionicons name="bulb-outline" size={18} color={Colors.accent.blue} />
              <Text style={styles.explanationTitle}>Step-by-Step Explanation</Text>
            </View>
            <Text style={styles.explanationContent}>{question.explanation}</Text>
          </View>

          {/* Next / View Results Button */}
          <Button
            title={isLastQuestion ? 'View Results' : 'Next Question'}
            onPress={handleNext}
            variant={isLastQuestion ? 'purple' : 'primary'}
            size="lg"
            icon={
              <Ionicons
                name={isLastQuestion ? 'trophy-outline' : 'arrow-forward'}
                size={18}
                color="#FFFFFF"
              />
            }
            iconPosition="right"
          />
        </View>
      )}

      <View style={{ height: Spacing[6] }} />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: Spacing[4],
    paddingTop: Spacing[3],
    paddingBottom: Spacing[8],
    gap: Spacing[4],
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[3],
  },
  quitBtn: {
    width: 36,
    height: 36,
    borderRadius: Radius.md,
    backgroundColor: Colors.background.secondary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.border.default,
  },
  progressSection: {
    flex: 1,
    gap: Spacing[2],
  },
  progressLabels: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  progressText: {
    ...Typography.caption,
    color: Colors.text.secondary,
    fontWeight: '600',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[2],
  },
  metaSubject: {
    ...Typography.caption,
    color: Colors.accent.blue,
    fontWeight: '700',
    flexShrink: 0,
  },
  metaDot: {
    color: Colors.text.muted,
  },
  metaTopic: {
    ...Typography.caption,
    color: Colors.text.muted,
    flexShrink: 1,
  },
  questionCard: {
    backgroundColor: Colors.background.secondary,
    padding: Spacing[5],
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border.default,
  },
  questionText: {
    ...Typography.h3,
    fontSize: 16,
    lineHeight: 24,
    color: Colors.text.primary,
  },
  optionsList: {
    gap: Spacing[3],
  },
  optionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.background.secondary,
    borderWidth: 1.5,
    borderColor: Colors.border.default,
    borderRadius: Radius.lg,
    padding: Spacing[4],
    gap: Spacing[3],
  },
  optionCardSelected: {
    borderColor: Colors.accent.blue,
    backgroundColor: 'rgba(242, 170, 96, 0.1)',
  },
  optionCardCorrect: {
    borderColor: Colors.status.success,
    backgroundColor: 'rgba(16, 185, 129, 0.12)',
  },
  optionCardIncorrect: {
    borderColor: Colors.status.error,
    backgroundColor: 'rgba(239, 68, 68, 0.12)',
  },
  optionCardDimmed: {
    opacity: 0.5,
  },
  optionBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Colors.background.tertiary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionBadgeSelected: {
    backgroundColor: Colors.accent.blue,
  },
  optionBadgeCorrect: {
    backgroundColor: Colors.status.success,
  },
  optionBadgeIncorrect: {
    backgroundColor: Colors.status.error,
  },
  optionBadgeText: {
    ...Typography.caption,
    fontWeight: '700',
    color: Colors.text.secondary,
  },
  optionBadgeTextSelected: {
    color: '#FFFFFF',
  },
  optionText: {
    ...Typography.body,
    color: Colors.text.primary,
    flex: 1,
  },
  feedbackContainer: {
    gap: Spacing[4],
  },
  resultBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing[4],
    borderRadius: Radius.lg,
    borderWidth: 1,
    gap: Spacing[3],
  },
  resultBannerCorrect: {
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
    borderColor: Colors.status.success,
  },
  resultBannerIncorrect: {
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    borderColor: Colors.status.error,
  },
  resultBannerText: {
    flex: 1,
  },
  resultTitle: {
    ...Typography.body,
    fontWeight: '700',
  },
  resultSubtitle: {
    ...Typography.caption,
    color: Colors.text.secondary,
    marginTop: 2,
  },
  explanationCard: {
    backgroundColor: Colors.background.secondary,
    padding: Spacing[4],
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border.default,
    gap: Spacing[3],
  },
  explanationHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[2],
  },
  explanationTitle: {
    ...Typography.label,
    color: Colors.text.primary,
    fontWeight: '700',
  },
  explanationContent: {
    ...Typography.body,
    fontSize: 13,
    lineHeight: 20,
    color: Colors.text.secondary,
  },
});


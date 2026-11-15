import React from 'react';
import {
  StyleSheet,
  Text,
  View,
  Modal,
  Pressable,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Radius, Spacing, Typography } from '@/constants/theme';
import type { ExamOption } from '@/types/dashboard.types';

interface ChangeExamModalProps {
  visible: boolean;
  activeExamId: string;
  exams: ExamOption[];
  onSelectExam: (exam: ExamOption) => void;
  onClose: () => void;
}

export const ChangeExamModal: React.FC<ChangeExamModalProps> = ({
  visible,
  activeExamId,
  exams,
  onSelectExam,
  onClose,
}) => {
  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <SafeAreaView style={styles.sheetContainer}>
          <View style={styles.sheet}>
            {/* Modal Header */}
            <View style={styles.header}>
              <View>
                <Text style={styles.title}>Select Target Exam</Text>
                <Text style={styles.subtitle}>
                  Switch syllabus for 1v1 battles & practice questions
                </Text>
              </View>

              <Pressable
                onPress={onClose}
                style={({ pressed }) => [
                  styles.closeBtn,
                  pressed && { opacity: 0.7 },
                ]}
              >
                <Ionicons name="close" size={20} color={Colors.text.secondary} />
              </Pressable>
            </View>

            {/* Exams List */}
            <ScrollView
              contentContainerStyle={styles.scrollContent}
              showsVerticalScrollIndicator={false}
            >
              {exams.map((exam) => {
                const isSelected = exam.id === activeExamId;

                return (
                  <Pressable
                    key={exam.id}
                    onPress={() => {
                      onSelectExam(exam);
                      onClose();
                    }}
                    style={({ pressed }) => [
                      styles.examItem,
                      isSelected && styles.examItemSelected,
                      pressed && { opacity: 0.8 },
                    ]}
                  >
                    {/* Radio Button */}
                    <View
                      style={[
                        styles.radio,
                        isSelected && styles.radioSelected,
                      ]}
                    >
                      {isSelected && <View style={styles.radioInner} />}
                    </View>

                    {/* Exam Info */}
                    <View style={styles.examDetails}>
                      <View style={styles.categoryRow}>
                        <Text style={styles.categoryBadge}>{exam.category}</Text>
                        <Text style={styles.aspirantsText}>{exam.estimatedAspirants}</Text>
                      </View>
                      <Text
                        style={[
                          styles.examName,
                          isSelected && styles.examNameSelected,
                        ]}
                      >
                        {exam.name}
                      </Text>
                      <Text style={styles.subjectsInfo}>
                        {exam.subjectsCount} core subjects aligned
                      </Text>
                    </View>

                    {isSelected && (
                      <Ionicons
                        name="checkmark-circle"
                        size={20}
                        color={Colors.accent.blue}
                      />
                    )}
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        </SafeAreaView>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'flex-end',
  },
  sheetContainer: {
    backgroundColor: Colors.background.secondary,
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    maxHeight: '80%',
  },
  sheet: {
    flexShrink: 1,
    padding: Spacing[4],
    gap: Spacing[4],
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: Spacing[2],
    borderBottomWidth: 1,
    borderBottomColor: Colors.border.default,
  },
  title: {
    color: Colors.text.primary,
    fontSize: Typography.h3.fontSize,
    fontWeight: '700',
  },
  subtitle: {
    color: Colors.text.secondary,
    fontSize: Typography.caption.fontSize,
    marginTop: 2,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.background.tertiary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    gap: Spacing[2],
    paddingBottom: Spacing[6],
  },
  examItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[3],
    padding: Spacing[3],
    borderRadius: Radius.md,
    backgroundColor: Colors.background.primary,
    borderWidth: 1,
    borderColor: Colors.border.default,
  },
  examItemSelected: {
    borderColor: Colors.accent.blue,
    backgroundColor: 'rgba(242, 170, 96, 0.08)',
  },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: Colors.text.muted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioSelected: {
    borderColor: Colors.accent.blue,
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: Colors.accent.blue,
  },
  examDetails: {
    flex: 1,
    gap: 3,
  },
  categoryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[2],
  },
  categoryBadge: {
    color: Colors.accent.blueLight,
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  aspirantsText: {
    color: Colors.text.muted,
    fontSize: 10,
  },
  examName: {
    color: Colors.text.primary,
    fontSize: Typography.body.fontSize,
    fontWeight: '600',
  },
  examNameSelected: {
    color: Colors.accent.blueLight,
  },
  subjectsInfo: {
    color: Colors.text.secondary,
    fontSize: 11,
  },
});


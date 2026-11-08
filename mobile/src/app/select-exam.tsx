import React, { useState, useEffect, useMemo } from 'react';
import {
  StyleSheet,
  Text,
  View,
  SafeAreaView,
  ScrollView,
  FlatList,
  TouchableOpacity,
  StatusBar as RNStatusBar,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, Radius, Typography } from '@/constants/theme';
import { ExamCategoryTab } from '@/components/exam/ExamCategoryTab';
import { ExamCard } from '@/components/exam/ExamCard';
import { Button } from '@/components/common/Button';
import { EXAM_CATEGORIES, EXAMS, getExamById } from '@/mock/exams.mock';
import { examApi } from '@/services/api/exam.api';
import { useAuth } from '@/context/AuthContext';
import { API_CONFIG } from '@/constants/config';
import type { ExamCategoryId, Exam } from '@/types/exam.types';

export default function SelectExamScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ currentExamId?: string }>();
  const { updateUserExam, user } = useAuth();

  const [selectedCategory, setSelectedCategory] = useState<ExamCategoryId>('SSC');
  const [selectedExamId, setSelectedExamId] = useState<string>(
    params.currentExamId || user?.activeExamId || ''
  );

  const [examsList, setExamsList] = useState<Exam[]>(EXAMS);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Fetch live exams if backend is configured
  useEffect(() => {
    async function loadExams() {
      if (API_CONFIG.USE_MOCK) return;

      setIsLoading(true);
      setErrorMessage(null);
      try {
        const remoteExams = await examApi.getAllExams();
        if (remoteExams && remoteExams.length > 0) {
          const mappedExams: Exam[] = remoteExams.map((e) => ({
            id: e.id,
            name: e.name,
            shortName: (e.slug || e.code || e.name || 'EXAM').toUpperCase(),
            category: (e.categoryId?.toUpperCase() as any) || 'SSC',
            description: e.description,
            subjectsCount: e.subjects?.length || 4,
            estimatedAspirants: '10L+',
            languages: e.languages || ['English', 'Hindi'],
            isPopular: true,
          }));
          setExamsList(mappedExams);
        }
      } catch (err: any) {
        // Keep fallback mock exams available if offline, but show notice
        setErrorMessage('Unable to sync live exam catalog. Showing local catalog.');
      } finally {
        setIsLoading(false);
      }
    }

    loadExams();
  }, []);

  const filteredExams = useMemo<Exam[]>(
    () => examsList.filter((e) => e.category === selectedCategory),
    [examsList, selectedCategory]
  );

  const selectedExam = useMemo<Exam | undefined>(
    () => examsList.find((e) => e.id === selectedExamId) || getExamById(selectedExamId),
    [examsList, selectedExamId]
  );

  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const handleConfirm = async () => {
    if (!selectedExam) return;

    setIsSubmitting(true);
    try {
      // Backend switches active exam, evicts in-flight Redis queue, initializes new Elo rating (1200)
      await updateUserExam(selectedExam.id, selectedExam.name);

      router.replace({
        pathname: '/(tabs)' as any,
        params: {
          newExamId: selectedExam.id,
          newExamName: selectedExam.name,
          newExamCategory: selectedExam.category,
        },
      });
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to switch exam. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)' as any);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="light" />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={handleBack} style={styles.backBtn} activeOpacity={0.7}>
          <Ionicons name="arrow-back" size={22} color={Colors.text.primary} />
        </TouchableOpacity>
        <View style={styles.headerText}>
          <Text style={styles.headerTitle}>Choose Your Exam</Text>
          <Text style={styles.headerSubtitle}>
            Select the target exam you are preparing for
          </Text>
        </View>
      </View>

      {/* Category Tabs */}
      <View style={styles.tabsWrapper}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabsContent}
        >
          {EXAM_CATEGORIES.map((cat) => (
            <ExamCategoryTab
              key={cat.id}
              category={cat}
              isSelected={selectedCategory === cat.id}
              onPress={() => setSelectedCategory(cat.id)}
            />
          ))}
        </ScrollView>
      </View>

      {/* Notice / Error banner */}
      {errorMessage && (
        <View style={styles.noticeBar}>
          <Ionicons name="information-circle" size={16} color={Colors.status.warning} />
          <Text style={styles.noticeText}>{errorMessage}</Text>
        </View>
      )}

      {/* Loading state or Exam List */}
      {isLoading ? (
        <View style={styles.loaderBox}>
          <ActivityIndicator size="large" color={Colors.accent.blue} />
          <Text style={styles.loadingText}>Syncing Exam Catalog...</Text>
        </View>
      ) : (
        <FlatList
          data={filteredExams}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => (
            <ExamCard
              exam={item}
              isSelected={selectedExamId === item.id}
              onPress={() => setSelectedExamId(item.id)}
            />
          )}
          ListHeaderComponent={
            <Text style={styles.categoryHeading}>
              {EXAM_CATEGORIES.find((c) => c.id === selectedCategory)?.label ?? ''} Exams
            </Text>
          }
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Ionicons name="document-outline" size={40} color={Colors.text.muted} />
              <Text style={styles.emptyText}>No exams in this category</Text>
            </View>
          }
        />
      )}

      {/* Footer — selected exam + confirm */}
      <View style={styles.footer}>
        {selectedExam ? (
          <View style={styles.selectedInfo}>
            <Ionicons name="checkmark-circle" size={18} color={Colors.status.success} />
            <Text style={styles.selectedLabel} numberOfLines={1}>
              {selectedExam.name}
            </Text>
          </View>
        ) : (
          <Text style={styles.noSelectionLabel}>No exam selected yet</Text>
        )}

        <Button
          title={isSubmitting ? 'Updating Active Exam...' : 'Confirm & Continue'}
          onPress={handleConfirm}
          variant="primary"
          size="md"
          disabled={!selectedExamId || isSubmitting}
          style={styles.continueBtn}
        />
      </View>
    </SafeAreaView>
  );
}

const STATUSBAR_HEIGHT = Platform.OS === 'android' ? (RNStatusBar.currentHeight ?? 0) : 0;

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background.primary,
    paddingTop: STATUSBAR_HEIGHT,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing[4],
    paddingVertical: Spacing[4],
    borderBottomWidth: 1,
    borderBottomColor: Colors.border.default,
    gap: Spacing[3],
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: Radius.md,
    backgroundColor: Colors.background.secondary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.border.default,
    flexShrink: 0,
  },
  headerText: {
    flex: 1,
  },
  headerTitle: {
    ...Typography.h2,
    color: Colors.text.primary,
    fontSize: 20,
  },
  headerSubtitle: {
    ...Typography.caption,
    color: Colors.text.secondary,
    marginTop: 2,
  },
  tabsWrapper: {
    borderBottomWidth: 1,
    borderBottomColor: Colors.border.default,
  },
  tabsContent: {
    paddingHorizontal: Spacing[4],
    paddingVertical: Spacing[3],
  },
  noticeBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[2],
    backgroundColor: 'rgba(245, 158, 11, 0.1)',
    marginHorizontal: Spacing[4],
    marginTop: Spacing[2],
    padding: Spacing[2],
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.3)',
  },
  noticeText: {
    ...Typography.caption,
    color: Colors.status.warning,
    fontSize: 11,
    flex: 1,
  },
  loaderBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing[2],
  },
  loadingText: {
    ...Typography.caption,
    color: Colors.text.secondary,
  },
  listContent: {
    paddingHorizontal: Spacing[4],
    paddingBottom: Spacing[4],
  },
  categoryHeading: {
    ...Typography.label,
    color: Colors.text.muted,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginTop: Spacing[4],
    marginBottom: Spacing[3],
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: Spacing[8],
    gap: Spacing[3],
  },
  emptyText: {
    ...Typography.body,
    color: Colors.text.muted,
  },
  footer: {
    paddingHorizontal: Spacing[4],
    paddingVertical: Spacing[4],
    borderTopWidth: 1,
    borderTopColor: Colors.border.default,
    backgroundColor: Colors.background.secondary,
    gap: Spacing[3],
  },
  selectedInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[2],
  },
  selectedLabel: {
    ...Typography.body,
    color: Colors.status.success,
    fontWeight: '600',
    flex: 1,
  },
  noSelectionLabel: {
    ...Typography.caption,
    color: Colors.text.muted,
    textAlign: 'center',
  },
  continueBtn: {
    width: '100%',
  },
});

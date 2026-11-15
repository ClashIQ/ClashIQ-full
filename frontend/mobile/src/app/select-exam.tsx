import React, { useState, useEffect, useMemo } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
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
import type { ExamCategoryId, Exam, ExamCategory } from '@/types/exam.types';

export function normalizeExamCategory(rawCategory: any): ExamCategoryId {
  if (!rawCategory) return 'SSC';
  const str = String(
    typeof rawCategory === 'object'
      ? rawCategory.name || rawCategory.id || rawCategory.slug || ''
      : rawCategory
  ).trim();

  const lower = str.toLowerCase();
  if (lower.includes('railway') || lower.includes('rrb') || lower === 'railway') return 'Railway';
  if (lower.includes('bank') || lower.includes('ibps') || lower.includes('sbi') || lower === 'banking') return 'Banking';
  if (lower.includes('state') || lower.includes('govt') || lower === 'stategovt') return 'StateGovt';
  if (lower.includes('ssc')) return 'SSC';

  return 'SSC';
}

export default function SelectExamScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ currentExamId?: string }>();
  const { updateUserExam, user } = useAuth();

  const [categoriesList, setCategoriesList] = useState<ExamCategory[]>(EXAM_CATEGORIES);
  const [selectedCategory, setSelectedCategory] = useState<ExamCategoryId>('SSC');
  const [selectedExamId, setSelectedExamId] = useState<string>(
    params.currentExamId || user?.activeExamId || ''
  );

  const [examsList, setExamsList] = useState<Exam[]>(EXAMS);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Fetch live exams & categories from backend
  useEffect(() => {
    async function loadExams() {
      if (API_CONFIG.USE_MOCK) return;

      setIsLoading(true);
      setErrorMessage(null);

      try {
        const [remoteExamsResult, remoteCategoriesResult] = await Promise.allSettled([
          examApi.getAllExams(),
          examApi.getCategories(),
        ]);

        // 1. Process remote categories if available
        if (
          remoteCategoriesResult.status === 'fulfilled' &&
          remoteCategoriesResult.value &&
          remoteCategoriesResult.value.length > 0
        ) {
          const uniqueCats = new Map<string, ExamCategory>();
          EXAM_CATEGORIES.forEach((c) => uniqueCats.set(c.id, c));

          remoteCategoriesResult.value.forEach((rc) => {
            const catId = normalizeExamCategory(rc.name || rc.slug || rc.id);
            const icon =
              catId === 'Railway'
                ? 'train-outline'
                : catId === 'Banking'
                ? 'card-outline'
                : catId === 'StateGovt'
                ? 'business-outline'
                : 'school-outline';

            uniqueCats.set(catId, {
              id: catId,
              label: rc.name || catId,
              icon,
            });
          });

          setCategoriesList(Array.from(uniqueCats.values()));
        }

        // 2. Process remote exams
        if (
          remoteExamsResult.status === 'fulfilled' &&
          remoteExamsResult.value &&
          remoteExamsResult.value.length > 0
        ) {
          const mappedRemoteExams: Exam[] = remoteExamsResult.value.map((e) => {
            const category = normalizeExamCategory(e.categoryId);
            return {
              id: e.id,
              name: e.name,
              shortName: (e.slug || e.code || e.name || 'EXAM').toUpperCase(),
              category,
              description: e.description || `Comprehensive syllabus, live duels and practice for ${e.name}`,
              subjectsCount: e.subjects?.length || 4,
              estimatedAspirants: '25L+',
              languages: e.languages && e.languages.length > 0 ? e.languages : ['English', 'Hindi'],
              isPopular: true,
            };
          });

          // Merge: Remote exams from backend take precedence,
          // while preserving all other exam categories so Railway, Banking, and State Govt remain full!
          const examMap = new Map<string, Exam>();
          EXAMS.forEach((item) => {
            const key = item.name.toLowerCase().replace(/[\s-_]+/g, '');
            examMap.set(key, item);
          });

          mappedRemoteExams.forEach((remote) => {
            const key = remote.name.toLowerCase().replace(/[\s-_]+/g, '');
            const existing = examMap.get(key);
            examMap.set(key, {
              ...existing,
              ...remote,
              id: remote.id,
            });
          });

          setExamsList(Array.from(examMap.values()));
        }
      } catch (err: any) {
        setErrorMessage('Unable to sync live exam catalog. Showing local catalog.');
      } finally {
        setIsLoading(false);
      }
    }

    loadExams();
  }, []);

  const filteredExams = useMemo<Exam[]>(
    () =>
      examsList.filter(
        (e) => normalizeExamCategory(e.category) === normalizeExamCategory(selectedCategory)
      ),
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
          {categoriesList.map((cat) => (
            <ExamCategoryTab
              key={cat.id}
              category={cat}
              isSelected={normalizeExamCategory(selectedCategory) === normalizeExamCategory(cat.id)}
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
              {categoriesList.find((c) => normalizeExamCategory(c.id) === normalizeExamCategory(selectedCategory))?.label ?? selectedCategory} Exams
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
              {selectedExam.name} ({selectedExam.category})
            </Text>
          </View>
        ) : (
          <View style={styles.selectedInfo}>
            <Text style={styles.noSelectionText}>Please choose an exam to continue</Text>
          </View>
        )}

        <Button
          title={isSubmitting ? 'Switching Exam...' : 'Confirm Target Exam'}
          onPress={handleConfirm}
          disabled={!selectedExam || isSubmitting}
          variant="primary"
          size="lg"
          icon={
            isSubmitting ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Ionicons name="checkmark" size={18} color="#FFFFFF" />
            )
          }
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background.primary,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing[4],
    paddingTop: Spacing[4],
    paddingBottom: Spacing[3],
    gap: Spacing[3],
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: Radius.md,
    backgroundColor: Colors.background.secondary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.border.default,
  },
  headerText: {
    flex: 1,
    gap: 2,
  },
  headerTitle: {
    ...Typography.h2,
    color: Colors.text.primary,
    fontWeight: '800',
  },
  headerSubtitle: {
    ...Typography.caption,
    color: Colors.text.secondary,
  },
  tabsWrapper: {
    borderBottomWidth: 1,
    borderBottomColor: Colors.border.default,
  },
  tabsContent: {
    paddingHorizontal: Spacing[4],
    paddingVertical: Spacing[3],
    gap: Spacing[2],
  },
  noticeBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[2],
    backgroundColor: 'rgba(245, 158, 11, 0.1)',
    marginHorizontal: Spacing[4],
    marginTop: Spacing[3],
    paddingHorizontal: Spacing[3],
    paddingVertical: Spacing[2],
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.status.warning,
  },
  noticeText: {
    ...Typography.caption,
    color: Colors.status.warning,
    flex: 1,
  },
  loaderBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing[3],
  },
  loadingText: {
    ...Typography.body,
    color: Colors.text.secondary,
  },
  listContent: {
    padding: Spacing[4],
    gap: Spacing[3],
  },
  categoryHeading: {
    ...Typography.label,
    color: Colors.text.secondary,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: Spacing[1],
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing[12],
    gap: Spacing[3],
  },
  emptyText: {
    ...Typography.body,
    color: Colors.text.muted,
  },
  footer: {
    backgroundColor: Colors.background.secondary,
    borderTopWidth: 1,
    borderTopColor: Colors.border.default,
    padding: Spacing[4],
    gap: Spacing[3],
  },
  selectedInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[2],
  },
  selectedLabel: {
    ...Typography.body,
    fontWeight: '600',
    color: Colors.text.primary,
    flex: 1,
  },
  noSelectionText: {
    ...Typography.caption,
    color: Colors.text.muted,
  },
});

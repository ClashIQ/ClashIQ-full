import React, { useState } from 'react';
import {
  StyleSheet,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Colors } from '@/constants/theme';
import { PracticeSetupView } from '@/components/practice/PracticeSetupView';
import { PracticeQuestionView } from '@/components/practice/PracticeQuestionView';
import { PracticeResultsView } from '@/components/practice/PracticeResultsView';
import { useAuth } from '@/context/AuthContext';
import { practiceApi } from '@/services/api/practice.api';
import { API_CONFIG } from '@/constants/config';
import {
  PRACTICE_SUBJECTS,
  getFilteredPracticeQuestions,
} from '@/mock/practice.mock';
import type {
  DifficultyLevel,
  Question,
  PracticeSessionResult,
  UserAnswerRecord,
} from '@/types/practice.types';

type PracticeStage = 'setup' | 'question' | 'results';

export default function PracticeScreen() {
  const router = useRouter();
  const { user } = useAuth();

  const activeExamName = user?.activeExamName || 'SSC CGL';
  const activeExamId = user?.activeExamId || 'ssc_cgl';

  // Active setup configuration
  const [selectedSubject, setSelectedSubject] = useState<string>(PRACTICE_SUBJECTS[0].name);
  const [selectedTopic, setSelectedTopic] = useState<string>(PRACTICE_SUBJECTS[0].topics[0]);
  const [selectedDifficulty, setSelectedDifficulty] = useState<DifficultyLevel>('EASY');

  // Session state
  const [stage, setStage] = useState<PracticeStage>('setup');
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [userAnswers, setUserAnswers] = useState<UserAnswerRecord[]>([]);

  // Remote session tracking
  const [remoteSessionId, setRemoteSessionId] = useState<string | null>(null);
  const [backendResult, setBackendResult] = useState<PracticeSessionResult | null>(null);

  // 1. Start Practice Session
  const handleStartPractice = async () => {
    setUserAnswers([]);
    setCurrentIndex(0);
    setBackendResult(null);

    if (!API_CONFIG.USE_MOCK) {
      try {
        const session = await practiceApi.startSession({
          examId: activeExamId,
          difficulty: selectedDifficulty.toLowerCase() as any,
        });

        if (session && session.sessionId) {
          setRemoteSessionId(session.sessionId);
          const firstQ = await practiceApi.getNextQuestion(session.sessionId);
          if (firstQ) {
            const mappedQ: Question = {
              id: firstQ.id,
              exam_code: activeExamName,
              subject: firstQ.subject,
              topic: firstQ.topic,
              difficulty: firstQ.difficulty?.toUpperCase() as any || 'MEDIUM',
              question_text: firstQ.text,
              options: firstQ.options.map((o) => ({
                label: o.label,
                text: o.text,
                is_correct: false, // Hidden until submission per backend contract
              })),
              explanation: '',
            };
            setQuestions([mappedQ]);
            setStage('question');
            return;
          }
        }
      } catch {
        // Fallback to local questions if live practice endpoint fails
      }
    }

    // Fallback or mock mode
    const list = getFilteredPracticeQuestions(selectedSubject, selectedTopic, selectedDifficulty);
    setQuestions(list);
    setStage('question');
  };

  // 2. Handle Answer Submission
  const handleAnswerSubmitted = async (isCorrect: boolean, selectedOptionLabel: string) => {
    const currentQ = questions[currentIndex];

    // If live session is active, submit to backend
    if (remoteSessionId && !API_CONFIG.USE_MOCK) {
      try {
        const option = currentQ.options.find((o) => o.label === selectedOptionLabel);
        if (option) {
          const res = await practiceApi.submitAnswer(remoteSessionId, {
            questionId: currentQ.id,
            optionId: option.label,
            timeSpentMs: 8000,
          });

          // Update question explanation and correct state from backend response
          currentQ.explanation = res.explanation;
          currentQ.options.forEach((o) => {
            o.is_correct = o.label === res.correctOptionId;
          });
          isCorrect = res.isCorrect;
        }
      } catch {
        // Ignored, proceed with client evaluation
      }
    }

    setUserAnswers((prev) => [
      ...prev,
      {
        questionId: currentQ.id,
        selectedOptionLabel,
        isCorrect,
      },
    ]);
  };

  // 3. Move to next question or show results
  const handleNextQuestion = async () => {
    if (currentIndex + 1 < questions.length) {
      setCurrentIndex((prev) => prev + 1);
    } else if (remoteSessionId && !API_CONFIG.USE_MOCK) {
      // Check if more questions exist on backend
      try {
        const nextQ = await practiceApi.getNextQuestion(remoteSessionId);
        if (nextQ) {
          const mappedQ: Question = {
            id: nextQ.id,
            exam_code: activeExamName,
            subject: nextQ.subject,
            topic: nextQ.topic,
            difficulty: nextQ.difficulty?.toUpperCase() as any || 'MEDIUM',
            question_text: nextQ.text,
            options: nextQ.options.map((o) => ({
              label: o.label,
              text: o.text,
              is_correct: false,
            })),
            explanation: '',
          };
          setQuestions((prev) => [...prev, mappedQ]);
          setCurrentIndex((prev) => prev + 1);
          return;
        }
      } catch {
        // Ignored
      }

      // Finish session authoritatively
      try {
        const finalRes = await practiceApi.completeSession(remoteSessionId);
        setBackendResult({
          totalQuestions: finalRes.totalQuestions,
          correctAnswers: finalRes.correctCount,
          incorrectAnswers: finalRes.incorrectCount,
          accuracyPercentage: finalRes.accuracyPercentage,
          xpEarned: finalRes.xpEarned, // Authoritative backend awarded XP
        });
      } catch {
        // Ignored
      }
      setStage('results');
    } else {
      setStage('results');
    }
  };

  // 4. Quit prompt while practicing
  const handleQuitPractice = () => {
    Alert.alert(
      'Leave Practice?',
      'Your current session progress will not be saved.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Leave', style: 'destructive', onPress: () => setStage('setup') },
      ]
    );
  };

  // 5. Calculate results
  const calculateResults = (): PracticeSessionResult => {
    if (backendResult) {
      return backendResult;
    }

    const totalQuestions = questions.length;
    const correctAnswers = userAnswers.filter((a) => a.isCorrect).length;
    const incorrectAnswers = totalQuestions - correctAnswers;
    const accuracyPercentage =
      totalQuestions > 0 ? Math.round((correctAnswers / totalQuestions) * 100) : 0;
    const xpEarned = correctAnswers * 20;

    return {
      totalQuestions,
      correctAnswers,
      incorrectAnswers,
      accuracyPercentage,
      xpEarned,
    };
  };

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
      <StatusBar style="light" />

      {stage === 'setup' && (
        <PracticeSetupView
          activeExamName={activeExamName}
          selectedSubject={selectedSubject}
          onSelectSubject={setSelectedSubject}
          selectedTopic={selectedTopic}
          onSelectTopic={setSelectedTopic}
          selectedDifficulty={selectedDifficulty}
          onSelectDifficulty={setSelectedDifficulty}
          onStartPractice={handleStartPractice}
        />
      )}

      {stage === 'question' && questions.length > 0 && (
        <PracticeQuestionView
          question={questions[currentIndex]}
          currentIndex={currentIndex}
          totalQuestions={questions.length}
          onAnswerSubmitted={handleAnswerSubmitted}
          onNextQuestion={handleNextQuestion}
          onQuit={handleQuitPractice}
        />
      )}

      {stage === 'results' && (
        <PracticeResultsView
          results={calculateResults()}
          onPracticeAgain={() => setStage('setup')}
          onBackToHome={() => {
            setStage('setup');
            router.replace('/(tabs)' as any);
          }}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background.primary,
  },
});

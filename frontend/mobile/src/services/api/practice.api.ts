import { apiClient } from './client';
import type {
  PracticeStartRequest,
  PracticeSessionDto,
  PracticeQuestionDto,
  PracticeAnswerRequest,
  PracticeAnswerResponse,
  PracticeCompleteResponse,
} from '@/types/api';

function normalizePracticeQuestion(raw: any, fallbackNum = 1): PracticeQuestionDto | null {
  if (!raw) return null;
  // Backend /practice/:id/next returns { session_id, question_index, total_questions, question: {...} }
  // apiClient unwraps the outer envelope, so raw may be the data object directly
  const q = raw.question || raw;
  if (!q || !q.id) return null;

  const rawOptions = q.options || [];

  return {
    id: q.id || q.question_id || '',
    questionNumber: raw.question_index ?? q.questionNumber ?? q.question_number ?? fallbackNum,
    text: q.question_text || q.text || '',
    subject: q.subject || 'General Studies',
    topic: q.topic || 'General',
    difficulty: (q.difficulty || 'medium').toLowerCase() as any,
    options: rawOptions.map((opt: any, index: number) => ({
      id: opt.id || opt.option_id || String(index),
      label: opt.option_label || opt.label || ['A', 'B', 'C', 'D'][index] || 'A',
      text: opt.option_text || opt.text || '',
    })),
  };
}

export const practiceApi = {
  async startSession(data: PracticeStartRequest): Promise<PracticeSessionDto> {
    const examId = data.examId || data.exam_id || '';
    const questionCount = data.questionCount || data.question_count || 5;

    const payload: any = {
      exam_id: examId,
      question_count: questionCount,
    };
    if (data.subjectId || data.subject_id) {
      payload.subject_id = data.subjectId || data.subject_id;
    }
    if (data.topicId || data.topic_id) {
      payload.topic_id = data.topicId || data.topic_id;
    }
    if (data.difficulty) {
      payload.difficulty = String(data.difficulty).toUpperCase();
    }

    // apiClient unwraps { success, data } envelope
    // Backend returns: { id, exam_id, total_questions, correct_answers, started_at }
    const res = await apiClient<any>('/practice/start', {
      method: 'POST',
      body: JSON.stringify(payload),
      requiresAuth: true,
    });

    // Backend uses 'id' as the session identifier (not 'session_id')
    const sessionId = res?.id || res?.session_id || res?.sessionId || '';
    return {
      sessionId,
      session_id: sessionId,
      examId: res?.exam_id || res?.examId || examId,
      totalQuestions: res?.total_questions || res?.totalQuestions || questionCount,
      currentQuestionIndex: res?.question_index || res?.currentQuestionIndex || 0,
    };
  },

  async getNextQuestion(sessionId: string): Promise<PracticeQuestionDto | null> {
    // apiClient unwraps { success, data } envelope
    // Backend returns: { session_id, question_index, total_questions, question: { id, question_text, ... } }
    const res = await apiClient<any>(`/practice/${sessionId}/next`, {
      method: 'GET',
      requiresAuth: true,
    });

    // The question is nested under res.question
    return normalizePracticeQuestion(res);
  },

  async submitAnswer(
    sessionId: string,
    data: PracticeAnswerRequest
  ): Promise<PracticeAnswerResponse> {
    const payload = {
      question_id: data.questionId || data.question_id,
      selected_option_id: data.optionId || data.selected_option_id,
      response_time_ms: data.timeSpentMs || data.response_time_ms || 2000,
    };

    const res = await apiClient<any>(`/practice/${sessionId}/answer`, {
      method: 'POST',
      body: JSON.stringify(payload),
      requiresAuth: true,
    });

    const envelope = (res && typeof res === 'object' && 'data' in res) ? res.data : res;
    return {
      isCorrect: Boolean(envelope?.is_correct ?? envelope?.isCorrect),
      is_correct: Boolean(envelope?.is_correct ?? envelope?.isCorrect),
      correctOptionId: envelope?.correct_option_id || envelope?.correctOptionId || '',
      explanation: envelope?.explanation || '',
      currentAccuracyPercentage: envelope?.accuracy_percentage ?? envelope?.currentAccuracyPercentage ?? 100,
    };
  },

  async getStreak() {
    return apiClient<{ today: string; count: number; days: string[]; first_activity_id: string }>('/practice/streak', {
      method: 'GET',
      requiresAuth: true,
    });
  },

  async completeSession(sessionId: string): Promise<PracticeCompleteResponse> {
    const res = await apiClient<any>(`/practice/${sessionId}/complete`, {
      method: 'POST',
      requiresAuth: true,
    });

    const envelope = (res && typeof res === 'object' && 'data' in res) ? res.data : res;
    return {
      sessionId: envelope?.session_id || envelope?.sessionId || sessionId,
      totalQuestions: envelope?.total_questions || envelope?.totalQuestions || 5,
      correctCount: envelope?.correct_answers ?? envelope?.correct_count ?? envelope?.correctCount ?? 0,
      incorrectCount: envelope?.incorrect_count ?? envelope?.incorrectCount ?? Math.max(0, (envelope?.total_questions ?? 0) - (envelope?.correct_answers ?? 0)),
      accuracyPercentage: envelope?.accuracy_percent ?? envelope?.accuracy_percentage ?? envelope?.accuracyPercentage ?? 0,
      xpEarned: envelope?.xp_earned || envelope?.xpEarned || 0,
    };
  },
};

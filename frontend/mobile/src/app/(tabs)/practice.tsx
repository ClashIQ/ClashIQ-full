import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useRouter } from 'expo-router';
import { Colors } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { examApi } from '@/services/api/exam.api';
import { practiceApi } from '@/services/api/practice.api';
import { PracticeQuestionView } from '@/components/practice/PracticeQuestionView';
import { PracticeResultsView } from '@/components/practice/PracticeResultsView';
import { Button } from '@/components/common/Button';
import type { Question, PracticeSessionResult } from '@/types/practice.types';
import { DailyStreak } from '@/components/home/DailyStreak';
import type { PracticeQuestionDto } from '@/types/api';

type Subject = { id: string; name: string; topics?: { id: string; name: string }[] };
export default function PracticeScreen() {
  const { user } = useAuth();
  const router = useRouter();
  const examId = user?.activeExamId;
  const [catalog, setCatalog] = useState<{ examId: string; subjects: Subject[] } | null>(null);
  const [error, setError] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [topicId, setTopicId] = useState('');
  const [count, setCount] = useState(10);
  const [busy, setBusy] = useState(false);
  const [question, setQuestion] = useState<Question | null>(null);
  const [session, setSession] = useState<{ id: string; total: number; index: number } | null>(null);
  const [result, setResult] = useState<PracticeSessionResult | null>(null);
  const [celebration, setCelebration] = useState<{ count: number; today: string; days: string[] }>();
  const lock = useRef(false);
  const started = useRef(0);
  const subjects = catalog && catalog.examId === examId ? catalog.subjects : [];
  const subject = subjects.find(s => s.id === subjectId);
  const topics = subject?.topics || [];
  const topic = topics.find(t => t.id === topicId);
  const [reload, setReload] = useState(0);
  useEffect(() => {
    let active = true;
    if (examId) examApi.getExamSubjects(examId).then(data => {
      if (active) { setCatalog({ examId, subjects: data }); setSubjectId(''); setTopicId(''); setError(''); }
    }).catch(() => { if (active) setError('Could not load subjects. Check your connection and retry.'); });
    return () => { active = false; };
  }, [examId, reload]);

  function show(raw: PracticeQuestionDto) {
    setQuestion({ id: raw.id, exam_code: user?.activeExamName || '', subject: subject?.name || raw.subject,
      topic: topic?.name || raw.topic, difficulty: raw.difficulty.toUpperCase() as Question['difficulty'],
      question_text: raw.text, explanation: '',
      options: raw.options.map(o => ({ id: o.id, label: o.label, text: o.text, is_correct: false })) });

  }
  async function start() {
    if (!examId || lock.current) return;
    lock.current = true; setBusy(true); setError('');
    try {
      const created = await practiceApi.startSession({ examId, subjectId: subject?.id, topicId: topic?.id, questionCount: count });
      const first = await practiceApi.getNextQuestion(created.sessionId);
      if (!first) throw new Error('No published questions are available for this selection.');
      // Timestamp is captured in the asynchronous Start event, never during render.
      // eslint-disable-next-line react-hooks/purity
      setSession({ id: created.sessionId, total: created.totalQuestions, index: 0 }); setResult(null); started.current = Date.now(); show(first);
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not start practice.'); }
    finally { lock.current = false; setBusy(false); }
  }
  async function answer(_correct: boolean, label: string) {
    if (!session || !question) throw new Error('No active session');
    const option = question.options.find(o => o.label === label);
    try {
      const response = await practiceApi.submitAnswer(session.id, { questionId: question.id, optionId: option?.id, timeSpentMs: Date.now() - started.current });
      setQuestion({ ...question, explanation: response.explanation,
        options: question.options.map(o => ({ ...o, is_correct: o.id === response.correctOptionId })) });
    } catch (e) { Alert.alert('Answer not saved', 'Check your connection and retry.'); throw e; }
  }
  async function next() {
    if (!session || lock.current) return;
    lock.current = true; setBusy(true);
    try {
      const nextQuestion = await practiceApi.getNextQuestion(session.id);
      // Timestamp is captured in the asynchronous Next event, never during render.
      // eslint-disable-next-line react-hooks/purity
      if (nextQuestion) { setSession({ ...session, index: session.index + 1 }); started.current = Date.now(); show(nextQuestion); }
      else {
        const summary = await practiceApi.completeSession(session.id);
        if (summary.totalQuestions > 0) {
          const streak = await practiceApi.getStreak().catch(() => undefined);
          if (streak?.first_activity_id === session.id) setCelebration(streak);
        }
        setResult({ totalQuestions: summary.totalQuestions, correctAnswers: summary.correctCount,
          incorrectAnswers: summary.incorrectCount, accuracyPercentage: summary.accuracyPercentage, xpEarned: summary.xpEarned });
        setQuestion(null);
      }
    } catch { Alert.alert('Connection interrupted', 'Your session is still open. Tap Next to retry.'); }
    finally { lock.current = false; setBusy(false); }
  }
  function reset() { setCelebration(undefined); setSession(null); setQuestion(null); setResult(null); }
  return <SafeAreaView edges={['top']} style={styles.screen}>
    <StatusBar style="light" />
    {result ? <>{celebration && <DailyStreak {...celebration} celebrate />}<PracticeResultsView results={result} onPracticeAgain={reset} onBackToHome={() => { reset(); router.replace('/(tabs)'); }} /></>
      : question && session ? <PracticeQuestionView key={question.id} question={question} currentIndex={session.index}
        totalQuestions={session.total} onAnswerSubmitted={answer} onNextQuestion={next}
        onQuit={() => Alert.alert('Leave practice?', 'Your submitted answers have been saved.', [{ text: 'Stay' }, { text: 'Leave', onPress: reset }])} />
      : <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.eyebrow}>{user?.activeExamName || 'Choose an exam'}</Text>
        <Text style={styles.title}>A little practice.{ '\n' }A little progress.</Text>
        <Text style={styles.subtitle}>Choose what you want to work on today.</Text>
        {!examId && <Button title="Choose exam" onPress={() => router.push('/select-exam')} />}
        {examId && !catalog && !error && <ActivityIndicator color={Colors.accent.blue} />}
        {!!error && <View style={styles.card}><Text style={styles.error}>{error}</Text><Button title="Retry" variant="ghost" onPress={() => { setError(''); setReload(v => v + 1); }} /></View>}
        <Text style={styles.label}>Subject</Text>
        <View style={styles.wrap}>{[{ id: '', name: 'All subjects' }, ...subjects].map(s =>
          <Pressable key={s.id} onPress={() => { setSubjectId(s.id); setTopicId(''); }}
            style={[styles.chip, subjectId === s.id && styles.selected]}><Text style={[styles.chipText, subjectId === s.id && styles.selectedText]}>{s.name}</Text></Pressable>)}</View>
        {!!subject && <><Text style={styles.label}>Topic</Text><View style={styles.wrap}>
          {[{ id: '', name: 'All topics' }, ...topics].map(t => <Pressable key={t.id} onPress={() => setTopicId(t.id)}
            style={[styles.chip, topicId === t.id && styles.selected]}><Text style={[styles.chipText, topicId === t.id && styles.selectedText]}>{t.name}</Text></Pressable>)}
        </View>{subject.topics === undefined && <Text style={styles.subtitle}>Topic filters are currently unavailable. You can still practice this subject.</Text>}</>}
        <Text style={styles.label}>Session length</Text><View style={styles.wrap}>{[5,10,20].map(n =>
          <Pressable key={n} onPress={() => setCount(n)} style={[styles.chip, count === n && styles.selected]}><Text style={[styles.chipText, count === n && styles.selectedText]}>{n} questions</Text></Pressable>)}</View>
        <View style={styles.card}><Text style={styles.cardTitle}>Space to get better</Text><Text style={styles.subtitle}>Take your time. Read the explanation after each answer, then move on when you’re ready.</Text></View>
        <Button title={busy ? 'Preparing your session…' : 'Start practice'} onPress={start} disabled={busy || !examId || catalog?.examId !== examId} />
      </ScrollView>}
    {busy && question && <ActivityIndicator color={Colors.accent.blue} />}
  </SafeAreaView>;
}
const styles = StyleSheet.create({
 screen:{flex:1,backgroundColor:Colors.background.primary},content:{padding:24,gap:16,paddingBottom:40},
 eyebrow:{fontSize:13,fontWeight:'600',color:Colors.accent.blue},title:{fontSize:34,lineHeight:42,fontWeight:'700',color:Colors.text.primary},
 subtitle:{fontSize:15,lineHeight:23,color:Colors.text.secondary},label:{fontSize:16,fontWeight:'600',color:Colors.text.primary,marginTop:12},
 wrap:{flexDirection:'row',flexWrap:'wrap',gap:10},chip:{paddingHorizontal:16,paddingVertical:13,borderRadius:16,backgroundColor:Colors.background.secondary,borderWidth:1,borderColor:Colors.border.default},
 selected:{backgroundColor:Colors.accent.blue,borderColor:Colors.accent.blue},chipText:{fontSize:14,color:Colors.text.primary},selectedText:{color:Colors.background.primary},
 card:{padding:20,borderRadius:24,backgroundColor:Colors.background.secondary,gap:8},cardTitle:{fontSize:18,fontWeight:'600',color:Colors.text.primary},error:{color:Colors.status.error}
});

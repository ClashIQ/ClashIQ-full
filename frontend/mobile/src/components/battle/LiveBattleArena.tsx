import React, { useState, useEffect, useRef } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  Pressable,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Radius, Spacing, Typography } from '@/constants/theme';
import { ProgressBar } from '@/components/common/ProgressBar';
import { Button } from '@/components/common/Button';
import { battleSocket } from '@/services/websocket/battle.socket';
import { API_CONFIG } from '@/constants/config';
import type {
  BattlePlayer,
  BattleQuestion,
  BattleSessionResult,
} from '@/types/battle.types';
import type {
  WSQuestionPayload,
  WSOpponentProgressPayload,
  WSQuestionResultPayload,
  WSBattleCompletedPayload,
  WSPlayerBattleState,
} from '@/types/api';

interface LiveBattleArenaProps {
  player: BattlePlayer;
  opponent: BattlePlayer;
  questions: BattleQuestion[];
  onFinish: (result: BattleSessionResult) => void;
  onQuit: () => void;
}

export const LiveBattleArena: React.FC<LiveBattleArenaProps> = ({
  player,
  opponent,
  questions,
  onFinish,
  onQuit,
}) => {
  const [currentQIndex, setCurrentQIndex] = useState(0);
  const currentQuestion = questions[currentQIndex];

  // Round states
  const [timeLeft, setTimeLeft] = useState(currentQuestion?.timeLimitSeconds ?? 30);
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [isAnswerLocked, setIsAnswerLocked] = useState(false);
  const [isTimerExpired, setIsTimerExpired] = useState(false);

  // Scores & metrics tracking
  const [playerScore, setPlayerScore] = useState(0);
  const [opponentScore, setOpponentScore] = useState(0);
  const [playerTimes, setPlayerTimes] = useState<number[]>([]);
  const [opponentTimes, setOpponentTimes] = useState<number[]>([]);
  const [playerCorrectCount, setPlayerCorrectCount] = useState(0);
  const [opponentCorrectCount, setOpponentCorrectCount] = useState(0);

  // Opponent simulation states for this round
  const [opponentAnswered, setOpponentAnswered] = useState(false);
  const [opponentGotCorrect, setOpponentGotCorrect] = useState(false);
  const [liveRoundResult, setLiveRoundResult] = useState<WSQuestionResultPayload | null>(null);

  const autoNextTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const isLiveBattle = !API_CONFIG.USE_MOCK;

  // Real server-provided question override
  const [serverQuestion, setServerQuestion] = useState<BattleQuestion | null>(null);
  const activeQuestion = serverQuestion || currentQuestion;

  // Server monotonic deadline
  const [serverDeadline, setServerDeadline] = useState<number | null>(null);
  const [startupError, setStartupError] = useState<string | null>(null);

  const round = useRef<{ id: string; sequence: number; deadline: number; resolved: boolean } | null>(null);
  const pendingAnswer = useRef<{ questionId: string; optionId: string; elapsedMs: number } | null>(null);
  const finished = useRef(false);
  const lastUpdate = useRef(0);
  const [sendingAnswer, setSendingAnswer] = useState(false);
  const [connectionProblem, setConnectionProblem] = useState(false);

  // Authoritative WebSocket Event Subscriptions
  useEffect(() => {
    if (!isLiveBattle) return;

    const battleId = battleSocket.getBattleId();
    const belongs = (id?: string) => !id || id === battleId;
    const received = () => {
      lastUpdate.current = Date.now();
      setConnectionProblem(false);
      setStartupError(null);
    };
    const onQuestion = (payload: WSQuestionPayload) => {
      if (!belongs(payload.battle_id) || finished.current) return;
      const qId = payload.id || payload.question_id || payload.questionId || '';
      const qText = payload.question_text || payload.text || '';
      const qNum = payload.sequence_number || (payload.questionIndex !== undefined ? payload.questionIndex + 1 : 1);
      if (!qId || (round.current && qNum <= round.current.sequence)) return;
      const duration = payload.duration_seconds || 30;
      const parsedDeadline = payload.serverDeadlineEpochMs ?? Date.parse(payload.deadline);
      const now = battleSocket.getServerNowEpochMs();
      const deadlineEpoch = Number.isFinite(parsedDeadline) ? parsedDeadline : now + duration * 1000;
      round.current = { id: qId, sequence: qNum, deadline: deadlineEpoch, resolved: false };
      pendingAnswer.current = null;
      setSendingAnswer(false);
      received();

      setServerQuestion({
        id: qId,
        questionNumber: qNum,
        text: qText,
        subject: questions[qNum - 1]?.subject || 'Exam',
        topic: questions[qNum - 1]?.topic || 'General',
        timeLimitSeconds: duration,
        options: (payload.options || []).map((o) => ({
          id: o.id,
          label: o.option_label || o.label || '',
          text: o.option_text || o.text || '',
          isCorrect: false, // Hidden until question_result
        })),
        explanation: '',
      });
      setServerDeadline(deadlineEpoch);
      setTimeLeft(Math.max(0, Math.min(duration, Math.ceil((deadlineEpoch - now) / 1000))));
      setSelectedOptionId(null);
      setIsAnswerLocked(false);
      setIsTimerExpired(false);
      setOpponentAnswered(false);
      setLiveRoundResult(null);
      setCurrentQIndex(qNum - 1);
    };
    const unsubQuestion = battleSocket.on<WSQuestionPayload>('question_received', onQuestion);

    const unsubOpponent = battleSocket.on<WSOpponentProgressPayload>('opponent_progress', (payload) => {
      if (!belongs(payload.battle_id) || (payload.question_id && payload.question_id !== round.current?.id)) return;
      const recipientId = payload.opponent_id || payload.opponentId;
      if (recipientId === player.id && (payload.opponent_answered || payload.answered)) {
        received();
        setOpponentAnswered(true);
      }
    });

    const onResult = (payload: WSQuestionResultPayload) => {
      const current = round.current;
      if (!belongs(payload.battle_id) || !current || current.resolved || finished.current ||
          (payload.question_id || payload.questionId) !== current.id) return;
      current.resolved = true;
      pendingAnswer.current = null;
      setSendingAnswer(false);
      received();
      setIsAnswerLocked(true);
      const isP1 = payload.p1_result?.user_id === player.id;
      const myResult = isP1 ? payload.p1_result : payload.p2_result;
      const oppResult = isP1 ? payload.p2_result : payload.p1_result;

      const myScore = myResult?.total_score ?? payload.userScore ?? 0;
      const oppScore = oppResult?.total_score ?? payload.opponentScore ?? 0;
      const oppCorrect = oppResult?.is_correct ?? payload.opponentWasCorrect ?? false;

      setPlayerScore(myScore);
      setOpponentScore(oppScore);
      setOpponentGotCorrect(oppCorrect);
      setLiveRoundResult(payload);
      if (myResult) {
        setSelectedOptionId(myResult.selected_option ?? null);
        setIsTimerExpired(!myResult.selected_option);
      }

      const correctOptId = payload.correct_option_id || payload.correctOptionId || '';
      const explanation = payload.explanation || '';

      // Reveal correct option on current question
      setServerQuestion((prev) =>
        prev
          ? {
              ...prev,
              explanation,
              options: prev.options.map((o) => ({
                ...o,
                isCorrect: o.id === correctOptId || o.label === correctOptId,
              })),
            }
          : null
      );
    };
    const unsubResult = battleSocket.on<WSQuestionResultPayload>('question_result', onResult);

    const onCompleted = (payload: WSBattleCompletedPayload) => {
      if (!belongs(payload.battle_id) || finished.current) return;
      finished.current = true;
      const winnerId = payload.winner_id || payload.winnerId;
      let winner: 'player' | 'opponent' | 'draw' = 'draw';
      if (winnerId === player.id) winner = 'player';
      else if (winnerId) winner = 'opponent';
      else if (payload.is_draw) winner = 'draw';

      const isP1 = payload.p1_user_id === player.id;
      const finalUserScore = payload.userScore ?? (isP1 ? payload.p1_final_score : payload.p2_final_score) ?? 0;
      const finalOppScore = payload.opponentScore ?? (isP1 ? payload.p2_final_score : payload.p1_final_score) ?? 0;
      const ratingChange = payload.ratingChange ?? (isP1 ? payload.p1_rating_change : payload.p2_rating_change) ?? 0;
      const newRating = payload.newRating ?? (isP1 ? payload.p1_new_rating : payload.p2_new_rating) ?? player.rating;
      const xpEarned = (isP1 ? payload.p1_xp_earned : payload.p2_xp_earned) ?? payload.xpEarned ?? payload.xp_earned ?? 0;

      onFinish({
        winner,
        playerScore: finalUserScore,
        opponentScore: finalOppScore,
        playerCorrectAnswers: isP1 ? payload.p1_correct_count : payload.p2_correct_count,
        opponentCorrectAnswers: isP1 ? payload.p2_correct_count : payload.p1_correct_count,
        playerAvgSpeedSeconds: isP1 ? payload.p1_avg_seconds : payload.p2_avg_seconds,
        opponentAvgSpeedSeconds: isP1 ? payload.p2_avg_seconds : payload.p1_avg_seconds,
        xpEarned,
        ratingChange,
        newRating,
        rewardsSaved: payload.rewards_saved !== false,
      });
    };
    const unsubCompleted = battleSocket.on<WSBattleCompletedPayload>('battle_completed', onCompleted);

    const unsubState = battleSocket.on<WSPlayerBattleState>('battle_state', (state) => {
      if (!belongs(state.battle_id) || finished.current) return;
      received();
      if (state.completed) {
        onCompleted(state.completed);
        return;
      }
      if (!state.question) return;
      onQuestion(state.question);
      const current = round.current;
      if (current?.id !== state.question.id) return;
      if (state.result) {
        onResult(state.result);
        return;
      }
      if (current.resolved) return;
      if (state.opponent_answered) setOpponentAnswered(true);
      if (state.selected_option_id) {
        pendingAnswer.current = null;
        setSendingAnswer(false);
        setSelectedOptionId(state.selected_option_id);
        setIsAnswerLocked(true);
      } else if (battleSocket.getServerNowEpochMs() < current.deadline) {
        const pending = pendingAnswer.current;
        if (pending && pending.questionId === current.id) {
          battleSocket.submitAnswer(pending.questionId, pending.optionId, pending.elapsedMs);
        } else {
          setSelectedOptionId(null);
          setIsAnswerLocked(false);
        }
      }
    });
    type AnswerReply = { battle_id: string; question_id?: string };
    const unsubAck = battleSocket.on<AnswerReply>('answer_acknowledged', (reply) => {
      if (!belongs(reply.battle_id) || (reply.question_id && reply.question_id !== round.current?.id)) return;
      received();
      pendingAnswer.current = null;
      setSendingAnswer(false);
    });
    const unsubRejected = battleSocket.on<AnswerReply>('answer_rejected', (reply) => {
      if (!belongs(reply.battle_id) || reply.question_id !== round.current?.id) return;
      pendingAnswer.current = null;
      setSendingAnswer(false);
      battleSocket.requestBattleState();
    });

    return () => {
      unsubState();
      unsubAck();
      unsubRejected();
      unsubQuestion();
      unsubOpponent();
      unsubResult();
      unsubCompleted();
    };
  }, [isLiveBattle, questions, player.id, player.rating, onFinish]);

  // Register the arena listeners above before readiness can trigger a question.
  useEffect(() => {
    if (!isLiveBattle) return;
    const battleId = battleSocket.getBattleId();
    const unsubscribe = battleSocket.on<{ battle_id: string }>('battle_unavailable', (event) => {
      if (event.battle_id === battleId) {
        setStartupError('Could not reach this battle. Reconnect or leave to start again.');
        setConnectionProblem(true);
      }
    });
    const offStatus = battleSocket.onStatusChange((status) => {
      if (status === 'reconnecting' || status === 'error' || status === 'disconnected') setConnectionProblem(true);
    });
    battleSocket.sendPlayerReady();
    battleSocket.requestBattleState();
    return () => {
      offStatus();
      unsubscribe();
    };
  }, [isLiveBattle]);

  useEffect(() => {
    if (!isLiveBattle || serverQuestion || startupError) return;
    const timeout = setTimeout(() => {
      const status = battleSocket.getStatus();
      console.warn('[battle] First question timed out', battleSocket.getBattleId(), status);
      setStartupError(status === 'connected'
        ? 'The first question did not arrive.'
        : 'Could not connect to the battle server.');
    }, 25000);
    return () => clearTimeout(timeout);
  }, [isLiveBattle, serverQuestion, startupError]);

  // 1. Initialize per-question round (for offline/mock simulation)
  useEffect(() => {
    if (isLiveBattle) return;

    setTimeLeft(currentQuestion.timeLimitSeconds);
    setSelectedOptionId(null);
    setIsAnswerLocked(false);
    setIsTimerExpired(false);
    setOpponentAnswered(false);

    // Simulate opponent answering in a realistic timeframe between 4s and (limit - 2)s
    const opponentDelay =
      Math.floor(Math.random() * (currentQuestion.timeLimitSeconds - 5)) + 4;

    const oppTimer = setTimeout(() => {
      setOpponentAnswered(true);
      const accuracy = Math.max(0.35, Math.min(0.85, 0.6 + (opponent.rating - 1200) / 2000));
      const isCorrect = Math.random() < accuracy;
      setOpponentGotCorrect(isCorrect);
    }, opponentDelay * 1000);

    return () => clearTimeout(oppTimer);
  }, [currentQIndex, currentQuestion, isLiveBattle, opponent.rating]);

  // A submitted answer locks the choices. The live clock continues until the result.
  const liveQuestionId = serverQuestion?.id;
  const liveDuration = serverQuestion?.timeLimitSeconds ?? 30;
  useEffect(() => {
    if (!isLiveBattle || !liveQuestionId || !serverDeadline || liveRoundResult) return;
    const tick = () => {
      const left = Math.ceil((serverDeadline - battleSocket.getServerNowEpochMs()) / 1000);
      setTimeLeft(Math.max(0, Math.min(liveDuration, left)));
      if (left <= 0) {
        setIsAnswerLocked(true);
        setIsTimerExpired(true);
        clearInterval(timer);
      }
    };
    const timer = setInterval(tick, 250);
    tick();
    return () => clearInterval(timer);
  }, [isLiveBattle, liveQuestionId, serverDeadline, liveDuration, liveRoundResult]);

  // Recover dropped results and next-question frames without advancing a rated round locally.
  useEffect(() => {
    if (!isLiveBattle || !liveQuestionId || !serverDeadline) return;
    const afterDeadline = Math.max(1000, serverDeadline - battleSocket.getServerNowEpochMs() + 1000);
    const delay = liveRoundResult ? 5000 : isAnswerLocked ? Math.min(6500, afterDeadline) : afterDeadline;
    let retry: ReturnType<typeof setInterval> | undefined;
    const sync = () => {
      if (Date.now() - lastUpdate.current > 12_000) setConnectionProblem(true);
      battleSocket.requestBattleState();
    };
    const initial = setTimeout(() => {
      sync();
      retry = setInterval(sync, 4000);
    }, delay);
    return () => {
      clearTimeout(initial);
      clearInterval(retry);
    };
  }, [isLiveBattle, liveQuestionId, serverDeadline, isAnswerLocked, liveRoundResult]);

  // The offline simulation owns its own clock.
  useEffect(() => {
    if (isLiveBattle || isAnswerLocked || isTimerExpired) return;
    if (timeLeft <= 0) {
      handleTimeout();
      return;
    }

    const timer = setInterval(() => {
      setTimeLeft((prev) => prev - 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [timeLeft, isAnswerLocked, isTimerExpired, isLiveBattle]);

  // 3. Handle Player Timeout
  const handleTimeout = () => {
    setIsTimerExpired(true);
    setIsAnswerLocked(true);
    if (!isLiveBattle) {
      recordRound(null, false, currentQuestion.timeLimitSeconds);
    }
  };

  // 4. Handle Player Answer Submission
  const handleOptionPress = (optionId: string) => {
    if (isAnswerLocked || isTimerExpired || (isLiveBattle && pendingAnswer.current)) return;

    setSelectedOptionId(optionId);
    setIsAnswerLocked(true);

    const timeSpent = activeQuestion.timeLimitSeconds - timeLeft;

    // Send authoritative WebSocket submission to server
    if (isLiveBattle) {
      const elapsedMs = Math.max(0, timeSpent * 1000);
      pendingAnswer.current = { questionId: activeQuestion.id, optionId, elapsedMs };
      setSendingAnswer(true);
      if (!battleSocket.submitAnswer(activeQuestion.id, optionId, elapsedMs)) setConnectionProblem(true);
      return;
    }

    // Local simulation fallback
    const chosenOption = currentQuestion.options.find((o) => o.id === optionId);
    const isCorrect = chosenOption?.isCorrect ?? false;
    recordRound(optionId, isCorrect, timeSpent);
  };

  // 5. Record round results and prepare next step
  const recordRound = (
    chosenOptionId: string | null,
    isPlayerCorrect: boolean,
    timeSpent: number
  ) => {
    const oppCorrect = opponentGotCorrect;
    const oppTime = Math.floor(Math.random() * 5) + 4;

    if (isPlayerCorrect) {
      setPlayerScore((prev) => prev + 1);
      setPlayerCorrectCount((prev) => prev + 1);
    }
    if (oppCorrect) {
      setOpponentScore((prev) => prev + 1);
      setOpponentCorrectCount((prev) => prev + 1);
    }

    setPlayerTimes((prev) => [...prev, timeSpent]);
    setOpponentTimes((prev) => [...prev, oppTime]);

    // Auto-advance after 2.8s
    autoNextTimerRef.current = setTimeout(() => {
      proceedToNextQuestion(isPlayerCorrect, oppCorrect, timeSpent, oppTime);
    }, 2800);
  };

  const proceedToNextQuestion = (
    lastPlayerCorrect?: boolean,
    lastOppCorrect?: boolean,
    lastPTime?: number,
    lastOppTime?: number
  ) => {
    if (autoNextTimerRef.current) {
      clearTimeout(autoNextTimerRef.current);
    }

    if (currentQIndex + 1 < questions.length) {
      setCurrentQIndex((prev) => prev + 1);
    } else {
      // Calculate final results
      const finalPlayerScore =
        playerScore + (lastPlayerCorrect ? 1 : 0);
      const finalOpponentScore =
        opponentScore + (lastOppCorrect ? 1 : 0);

      const allPlayerTimes = lastPTime !== undefined ? [...playerTimes, lastPTime] : playerTimes;
      const allOppTimes = lastOppTime !== undefined ? [...opponentTimes, lastOppTime] : opponentTimes;

      const pAvg =
        allPlayerTimes.length > 0
          ? Number((allPlayerTimes.reduce((a, b) => a + b, 0) / allPlayerTimes.length).toFixed(1))
          : 6.0;
      const oppAvg =
        allOppTimes.length > 0
          ? Number((allOppTimes.reduce((a, b) => a + b, 0) / allOppTimes.length).toFixed(1))
          : 6.5;

      const outcome = finalPlayerScore > finalOpponentScore ? 1 : finalPlayerScore < finalOpponentScore ? 0 : 0.5;
      const winner = outcome === 1 ? 'player' : outcome === 0 ? 'opponent' : 'draw';
      const expected = 1 / (1 + 10 ** ((opponent.rating - player.rating) / 400));
      const adjustment = 16 * (outcome - expected);
      const newRating = Math.max(100, player.rating + Math.sign(adjustment) * Math.round(Math.abs(adjustment)));
      const xpEarned = outcome === 1 ? 50 : outcome === 0 ? 15 : 25;

      onFinish({
        winner,
        playerScore: finalPlayerScore,
        opponentScore: finalOpponentScore,
        playerCorrectAnswers: playerCorrectCount + (lastPlayerCorrect ? 1 : 0),
        opponentCorrectAnswers: opponentCorrectCount + (lastOppCorrect ? 1 : 0),
        playerAvgSpeedSeconds: pAvg,
        opponentAvgSpeedSeconds: oppAvg,
        xpEarned,
        ratingChange: newRating - player.rating,
        newRating,
      });
    }
  };

  const reconnect = () => {
    const id = battleSocket.getBattleId();
    if (id) void battleSocket.connect(id);
  };

  if (isLiveBattle && !serverQuestion) {
    return (
      <View style={styles.container}>
        <Text style={styles.questionText}>{startupError || 'Waiting for the battle to start…'}</Text>
        {startupError && <Button title="Reconnect" onPress={reconnect} />}
        {startupError && <Button title="Leave Battle" onPress={onQuit} />}
      </View>
    );
  }

  const timerRatio = Math.max(0, timeLeft / activeQuestion.timeLimitSeconds);
  const isTimerCritical = timeLeft <= 5;
  const isRoundFinished = isAnswerLocked || isTimerExpired;
  const showRoundResult = isLiveBattle ? liveRoundResult !== null : isRoundFinished;
  const opponentResult = liveRoundResult?.p1_result?.user_id === player.id
    ? liveRoundResult?.p2_result
    : liveRoundResult?.p1_result;
  const opponentName = opponent.name.split(' ')[0];

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
    >
      {/* Duel Scoreboard Top Bar */}
      <View style={styles.scoreboard}>
        {/* You */}
        <View style={styles.playerScoreCol}>
          <View style={[styles.miniAvatar, { borderColor: Colors.accent.blue }]}>
            <Text style={styles.miniAvatarText}>{player.avatarInitials}</Text>
          </View>
          <View style={styles.playerDetails}>
            <Text style={styles.playerNameText} numberOfLines={1}>{player.name.split(' ')[0]} (You)</Text>
            <Text style={styles.scoreNumber}>{playerScore.toFixed(2)}</Text>
          </View>
        </View>

        {/* Center Round Info */}
        <View style={styles.roundInfoBox}>
          <Text style={styles.roundLabel}>ROUND</Text>
          <Text style={styles.roundNumber}>
            {currentQIndex + 1}/{questions.length}
          </Text>
        </View>

        {/* Opponent */}
        <View style={[styles.playerScoreCol, { alignItems: 'flex-end' }]}>
          <View style={styles.opponentDetails}>
            <Text style={styles.playerNameText} numberOfLines={1}>{opponent.name.split(' ')[0]}</Text>
            <Text style={[styles.scoreNumber, { color: Colors.status.error }]}>
              {opponentScore.toFixed(2)}
            </Text>
          </View>
          <View style={[styles.miniAvatar, { borderColor: Colors.status.error }]}>
            <Text style={styles.miniAvatarText}>{opponent.avatarInitials}</Text>
          </View>
        </View>
      </View>

      {/* Opponent Status Indicator (Without revealing their actual answer) */}
      <View style={styles.opponentStatusBar}>
        <Ionicons
          name={opponentAnswered ? 'shield-checkmark' : 'ellipsis-horizontal-circle'}
          size={14}
          color={opponentAnswered ? Colors.status.warning : Colors.text.muted}
        />
        <Text style={styles.opponentStatusText}>
          {showRoundResult && isLiveBattle
            ? (currentQIndex + 1 < questions.length ? 'Next question coming up…' : 'Finalizing results…')
            : opponentAnswered
            ? `${opponent.name.split(' ')[0]} locked their answer!`
            : `${opponent.name.split(' ')[0]} is thinking...`}
        </Text>
      </View>

      {isLiveBattle && connectionProblem && (
        <View style={styles.opponentStatusBar}>
          <Text style={styles.opponentStatusText}>{startupError || 'Waiting for battle updates…'}</Text>
          <Button title="Reconnect" onPress={reconnect} />
          {startupError && <Button title="Leave Battle" onPress={onQuit} />}
        </View>
      )}

      {/* Timer Bar */}
      <View style={styles.timerContainer}>
        <View style={styles.timerRow}>
          <View style={styles.timerLabelRow}>
            <Ionicons
              name="stopwatch-outline"
              size={15}
              color={isTimerCritical ? Colors.status.error : Colors.accent.blue}
            />
            <Text
              style={[
                styles.timerText,
                isTimerCritical && { color: Colors.status.error, fontWeight: '800' },
              ]}
            >
              {timeLeft}s remaining
            </Text>
          </View>
          {isTimerExpired && (
            <Text style={styles.timeExpiredBadge}>Time is up</Text>
          )}
        </View>
        <ProgressBar
          progress={timerRatio}
          height={6}
          fillColor={isTimerCritical ? Colors.status.error : Colors.accent.blue}
          trackColor={Colors.background.tertiary}
        />
      </View>

      {/* Question Card */}
      <View style={styles.questionCard}>
        <View style={styles.questionMetaRow}>
          <Text style={styles.subjectText}>{activeQuestion.subject}</Text>
          <Text style={styles.topicDot}>•</Text>
          <Text style={styles.topicText}>{activeQuestion.topic}</Text>
        </View>
        <Text style={styles.questionText}>{activeQuestion.text}</Text>
      </View>

      {/* Answer Options */}
      <View style={styles.optionsList}>
        {activeQuestion.options.map((opt) => {
          const isSelected = selectedOptionId === opt.id;

          const isCorrectAnswer = opt.isCorrect;
          const isSelectedWrong = showRoundResult && isSelected && !opt.isCorrect;
          const isDimmed = showRoundResult && !opt.isCorrect && !isSelected;

          return (
            <Pressable
              key={opt.id}
              disabled={isRoundFinished}
              onPress={() => handleOptionPress(opt.id)}
              style={({ pressed }) => [
                styles.optionCard,
                !showRoundResult && isSelected && styles.optionCardSelected,
                showRoundResult && isCorrectAnswer && styles.optionCardCorrect,
                isSelectedWrong && styles.optionCardIncorrect,
                isDimmed && styles.optionCardDimmed,
                pressed && !isRoundFinished && { opacity: 0.8 },
              ]}
            >
              {/* Option Label Circle */}
              <View
                style={[
                  styles.optionBadge,
                  !showRoundResult && isSelected && styles.optionBadgeSelected,
                  showRoundResult && isCorrectAnswer && styles.optionBadgeCorrect,
                  isSelectedWrong && styles.optionBadgeIncorrect,
                ]}
              >
                <Text
                  style={[
                    styles.optionBadgeText,
                    (!showRoundResult && isSelected) ||
                    (showRoundResult && (isCorrectAnswer || isSelectedWrong))
                      ? styles.optionBadgeTextSelected
                      : null,
                  ]}
                >
                  {opt.label}
                </Text>
              </View>

              {/* Option Text */}
              <Text
                style={[
                  styles.optionText,
                  showRoundResult && isCorrectAnswer ? { color: Colors.text.primary } : null,
                ]}
              >
                {opt.text}
              </Text>

              {/* Status Icons */}
              {showRoundResult && isCorrectAnswer && (
                <Ionicons name="checkmark-circle" size={20} color={Colors.status.success} />
              )}
              {isSelectedWrong && (
                <Ionicons name="close-circle" size={20} color={Colors.status.error} />
              )}
            </Pressable>
          );
        })}
      </View>

      {isLiveBattle && isRoundFinished && !showRoundResult && (
        <Text style={styles.oppResultText}>
          {sendingAnswer ? 'Sending your answer…' : isTimerExpired ? 'Time is up. Waiting for the result…' : 'Answer locked. Waiting for the result…'}
        </Text>
      )}

      {/* Round Result Feedback Banner */}
      {showRoundResult && (
        <View style={styles.roundFeedbackCard}>
          <View style={styles.feedbackRow}>
            {selectedOptionId &&
            activeQuestion.options.find((o) => o.id === selectedOptionId)?.isCorrect ? (
              <View style={styles.feedbackStatus}>
                <Ionicons name="checkmark-circle" size={18} color={Colors.status.success} />
                <Text style={[styles.feedbackTitle, { color: Colors.status.success }]}>
                  {isLiveBattle ? 'Correct answer!' : 'You answered correctly! (+1 pt)'}
                </Text>
              </View>
            ) : isTimerExpired ? (
              <View style={styles.feedbackStatus}>
                <Ionicons name="alert-circle" size={18} color={Colors.status.error} />
                <Text style={[styles.feedbackTitle, { color: Colors.status.error }]}>
                  Time expired! No point awarded.
                </Text>
              </View>
            ) : (
              <View style={styles.feedbackStatus}>
                <Ionicons name="close-circle" size={18} color={Colors.status.error} />
                <Text style={[styles.feedbackTitle, { color: Colors.status.error }]}>
                  Incorrect answer!
                </Text>
              </View>
            )}

            <Text style={styles.oppResultText}>
              {isLiveBattle && !opponentResult?.selected_option
                ? `${opponentName} did not answer`
                : opponentGotCorrect
                ? `${opponentName} answered correctly`
                : `${opponent.name.split(' ')[0]} got it wrong`}
            </Text>
          </View>

          {!isLiveBattle && <Button
            title={currentQIndex + 1 < questions.length ? 'Next Question →' : 'View Results 🏆'}
            onPress={() => proceedToNextQuestion()}
            variant="primary"
            size="sm"
          />}
        </View>
      )}

      {/* Safe quit button */}
      {!isRoundFinished && (
        <Pressable onPress={onQuit} style={styles.forfeitBtn}>
          <Text style={styles.forfeitText}>Surrender Match</Text>
        </Pressable>
      )}

      <View style={{ height: Spacing[6] }} />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: Spacing[4],
    paddingTop: Spacing[3],
    paddingBottom: Spacing[6],
    gap: Spacing[3],
  },
  scoreboard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.background.secondary,
    paddingVertical: Spacing[3],
    paddingHorizontal: Spacing[2],
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    borderColor: Colors.border.default,
  },
  playerScoreCol: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[2],
    flex: 1,
    minWidth: 0,
  },
  playerDetails: {
    flex: 1,
    minWidth: 0,
  },
  opponentDetails: {
    flex: 1,
    minWidth: 0,
    alignItems: 'flex-end',
  },
  miniAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.background.tertiary,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniAvatarText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
  playerNameText: {
    ...Typography.caption,
    fontSize: 11,
    color: Colors.text.muted,
  },
  scoreNumber: {
    ...Typography.h2,
    fontSize: 20,
    fontWeight: '800',
    color: Colors.accent.blue,
    lineHeight: 22,
  },
  roundInfoBox: {
    alignItems: 'center',
    marginHorizontal: Spacing[1],
  },
  roundLabel: {
    ...Typography.caption,
    fontSize: 9,
    color: Colors.text.muted,
    letterSpacing: 1,
  },
  roundNumber: {
    ...Typography.caption,
    fontWeight: '800',
    color: Colors.text.primary,
  },
  opponentStatusBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderRadius: Radius.full,
  },
  opponentStatusText: {
    ...Typography.caption,
    color: Colors.text.secondary,
    fontSize: 11,
  },
  timerContainer: {
    gap: Spacing[1],
  },
  timerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  timerLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  timerText: {
    ...Typography.caption,
    fontWeight: '600',
    color: Colors.text.secondary,
  },
  timeExpiredBadge: {
    ...Typography.caption,
    color: Colors.status.error,
    fontWeight: '700',
  },
  questionCard: {
    backgroundColor: Colors.background.secondary,
    padding: Spacing[4],
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border.default,
    gap: Spacing[2],
  },
  questionMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  subjectText: {
    ...Typography.caption,
    color: Colors.accent.blue,
    fontWeight: '700',
  },
  topicDot: {
    color: Colors.text.muted,
  },
  topicText: {
    ...Typography.caption,
    color: Colors.text.muted,
  },
  questionText: {
    ...Typography.body,
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '600',
    color: Colors.text.primary,
  },
  optionsList: {
    gap: Spacing[3],
  },
  optionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.background.secondary,
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    borderColor: Colors.border.default,
    padding: Spacing[3],
    gap: Spacing[3],
  },
  optionCardSelected: {
    borderColor: Colors.accent.blue,
    backgroundColor: 'rgba(242, 170, 96, 0.12)',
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
    opacity: 0.45,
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
    fontSize: 14,
  },
  roundFeedbackCard: {
    backgroundColor: Colors.background.secondary,
    padding: Spacing[4],
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border.default,
    gap: Spacing[3],
    marginTop: Spacing[1],
  },
  feedbackRow: {
    gap: 4,
  },
  feedbackStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  feedbackTitle: {
    ...Typography.body,
    fontWeight: '700',
    fontSize: 14,
  },
  oppResultText: {
    ...Typography.caption,
    color: Colors.text.muted,
    marginLeft: 24,
  },
  forfeitBtn: {
    alignSelf: 'center',
    paddingVertical: Spacing[2],
    paddingHorizontal: Spacing[4],
  },
  forfeitText: {
    ...Typography.caption,
    color: Colors.text.muted,
  },
});


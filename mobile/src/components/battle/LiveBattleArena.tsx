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
  RoundAnswer,
} from '@/types/battle.types';
import type {
  WSQuestionPayload,
  WSOpponentProgressPayload,
  WSQuestionResultPayload,
  WSBattleCompletedPayload,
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
  const [timeLeft, setTimeLeft] = useState(currentQuestion.timeLimitSeconds);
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

  const autoNextTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const isSocketConnected = battleSocket.getStatus() === 'connected' && !API_CONFIG.USE_MOCK;

  // Real server-provided question override
  const [serverQuestion, setServerQuestion] = useState<BattleQuestion | null>(null);
  const activeQuestion = serverQuestion || currentQuestion;

  // Server monotonic deadline
  const [serverDeadline, setServerDeadline] = useState<number | null>(null);

  // Authoritative WebSocket Event Subscriptions
  useEffect(() => {
    if (!isSocketConnected) return;

    const unsubQuestion = battleSocket.on<WSQuestionPayload>('question_received', (payload) => {
      setServerQuestion({
        id: payload.questionId,
        questionNumber: payload.questionIndex + 1,
        text: payload.text,
        subject: payload.subject,
        topic: payload.topic,
        timeLimitSeconds: Math.max(10, Math.ceil((payload.serverDeadlineEpochMs - Date.now()) / 1000)),
        options: payload.options.map((o) => ({
          id: o.id,
          label: o.label,
          text: o.text,
          isCorrect: false, // Hidden until question_result
        })),
        explanation: '',
      });
      setServerDeadline(payload.serverDeadlineEpochMs);
      setSelectedOptionId(null);
      setIsAnswerLocked(false);
      setIsTimerExpired(false);
      setOpponentAnswered(false);
    });

    const unsubOpponent = battleSocket.on<WSOpponentProgressPayload>('opponent_progress', (payload) => {
      if (payload.answered) {
        setOpponentAnswered(true);
      }
    });

    const unsubResult = battleSocket.on<WSQuestionResultPayload>('question_result', (payload) => {
      setIsAnswerLocked(true);
      setPlayerScore(payload.userScore);
      setOpponentScore(payload.opponentScore);
      setOpponentGotCorrect(payload.opponentWasCorrect);
      setOpponentAnswered(true);

      // Reveal correct option on current question
      if (serverQuestion) {
        setServerQuestion((prev) =>
          prev
            ? {
                ...prev,
                explanation: payload.explanation,
                options: prev.options.map((o) => ({
                  ...o,
                  isCorrect: o.id === payload.correctOptionId || o.label === payload.correctOptionId,
                })),
              }
            : null
        );
      }
    });

    const unsubCompleted = battleSocket.on<WSBattleCompletedPayload>('battle_completed', (payload) => {
      let winner: 'player' | 'opponent' | 'draw' = 'draw';
      if (payload.winnerId === player.id) winner = 'player';
      else if (payload.winnerId) winner = 'opponent';

      onFinish({
        winner,
        playerScore: payload.userScore,
        opponentScore: payload.opponentScore,
        playerCorrectAnswers: playerCorrectCount,
        opponentCorrectAnswers: opponentCorrectCount,
        playerAvgSpeedSeconds: 4.5,
        opponentAvgSpeedSeconds: 5.2,
        xpEarned: payload.xpEarned,
        ratingChange: payload.ratingChange,
        newRating: payload.newRating,
      });
    });

    return () => {
      unsubQuestion();
      unsubOpponent();
      unsubResult();
      unsubCompleted();
    };
  }, [isSocketConnected, player.id, playerCorrectCount, opponentCorrectCount, onFinish]);

  // 1. Initialize per-question round (for offline/mock simulation)
  useEffect(() => {
    if (isSocketConnected) return;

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
      // Realistic 65% correct rate based on 1410 ELO
      const isCorrect = Math.random() < 0.68;
      setOpponentGotCorrect(isCorrect);
    }, opponentDelay * 1000);

    return () => clearTimeout(oppTimer);
  }, [currentQIndex, currentQuestion, isSocketConnected]);

  // 2. Countdown timer loop (Authoritative monotonic deadline when connected, interval when offline)
  useEffect(() => {
    if (isAnswerLocked || isTimerExpired) return;

    if (isSocketConnected && serverDeadline) {
      const interval = setInterval(() => {
        const remaining = Math.max(
          0,
          Math.ceil((serverDeadline - battleSocket.getServerNowEpochMs()) / 1000)
        );
        setTimeLeft(remaining);
        if (remaining <= 0) {
          clearInterval(interval);
          handleTimeout();
        }
      }, 250);
      return () => clearInterval(interval);
    }

    if (timeLeft <= 0) {
      handleTimeout();
      return;
    }

    const timer = setInterval(() => {
      setTimeLeft((prev) => prev - 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [timeLeft, isAnswerLocked, isTimerExpired, isSocketConnected, serverDeadline]);

  // 3. Handle Player Timeout
  const handleTimeout = () => {
    setIsTimerExpired(true);
    setIsAnswerLocked(true);
    if (!isSocketConnected) {
      recordRound(null, false, currentQuestion.timeLimitSeconds);
    }
  };

  // 4. Handle Player Answer Submission
  const handleOptionPress = (optionId: string) => {
    if (isAnswerLocked || isTimerExpired) return;

    setSelectedOptionId(optionId);
    setIsAnswerLocked(true);

    const timeSpent = activeQuestion.timeLimitSeconds - timeLeft;

    // Send authoritative WebSocket submission to server
    if (isSocketConnected) {
      battleSocket.submitAnswer(activeQuestion.id, optionId, timeSpent * 1000);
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

      let winner: 'player' | 'opponent' | 'draw' = 'draw';
      let ratingChange = 0;
      let xpEarned = 25;

      if (finalPlayerScore > finalOpponentScore) {
        winner = 'player';
        ratingChange = +24;
        xpEarned = 50;
      } else if (finalPlayerScore < finalOpponentScore) {
        winner = 'opponent';
        ratingChange = -16;
        xpEarned = 15;
      } else {
        winner = 'draw';
        ratingChange = +4;
        xpEarned = 25;
      }

      onFinish({
        winner,
        playerScore: finalPlayerScore,
        opponentScore: finalOpponentScore,
        playerCorrectAnswers: playerCorrectCount + (lastPlayerCorrect ? 1 : 0),
        opponentCorrectAnswers: opponentCorrectCount + (lastOppCorrect ? 1 : 0),
        playerAvgSpeedSeconds: pAvg,
        opponentAvgSpeedSeconds: oppAvg,
        xpEarned,
        ratingChange,
        newRating: player.rating + ratingChange,
      });
    }
  };

  const timerRatio = Math.max(0, timeLeft / currentQuestion.timeLimitSeconds);
  const isTimerCritical = timeLeft <= 5;
  const isRoundFinished = isAnswerLocked || isTimerExpired;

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
          <View>
            <Text style={styles.playerNameText}>{player.name.split(' ')[0]} (You)</Text>
            <Text style={styles.scoreNumber}>{playerScore}</Text>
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
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={styles.playerNameText}>{opponent.name.split(' ')[0]}</Text>
            <Text style={[styles.scoreNumber, { color: Colors.status.error }]}>
              {opponentScore}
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
          {opponentAnswered
            ? `${opponent.name.split(' ')[0]} locked their answer!`
            : `${opponent.name.split(' ')[0]} is thinking...`}
        </Text>
      </View>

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
            <Text style={styles.timeExpiredBadge}>Time's Up!</Text>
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
          const isSelectedWrong = isRoundFinished && isSelected && !opt.isCorrect;
          const isDimmed = isRoundFinished && !opt.isCorrect && !isSelected;

          return (
            <Pressable
              key={opt.id}
              disabled={isRoundFinished}
              onPress={() => handleOptionPress(opt.id)}
              style={({ pressed }) => [
                styles.optionCard,
                !isRoundFinished && isSelected && styles.optionCardSelected,
                isRoundFinished && isCorrectAnswer && styles.optionCardCorrect,
                isSelectedWrong && styles.optionCardIncorrect,
                isDimmed && styles.optionCardDimmed,
                pressed && !isRoundFinished && { opacity: 0.8 },
              ]}
            >
              {/* Option Label Circle */}
              <View
                style={[
                  styles.optionBadge,
                  !isRoundFinished && isSelected && styles.optionBadgeSelected,
                  isRoundFinished && isCorrectAnswer && styles.optionBadgeCorrect,
                  isSelectedWrong && styles.optionBadgeIncorrect,
                ]}
              >
                <Text
                  style={[
                    styles.optionBadgeText,
                    (!isRoundFinished && isSelected) ||
                    (isRoundFinished && (isCorrectAnswer || isSelectedWrong))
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
                  isRoundFinished && isCorrectAnswer ? { color: Colors.text.primary } : null,
                ]}
              >
                {opt.text}
              </Text>

              {/* Status Icons */}
              {isRoundFinished && isCorrectAnswer && (
                <Ionicons name="checkmark-circle" size={20} color={Colors.status.success} />
              )}
              {isSelectedWrong && (
                <Ionicons name="close-circle" size={20} color={Colors.status.error} />
              )}
            </Pressable>
          );
        })}
      </View>

      {/* Round Result Feedback Banner */}
      {isRoundFinished && (
        <View style={styles.roundFeedbackCard}>
          <View style={styles.feedbackRow}>
            {selectedOptionId &&
            activeQuestion.options.find((o) => o.id === selectedOptionId)?.isCorrect ? (
              <View style={styles.feedbackStatus}>
                <Ionicons name="checkmark-circle" size={18} color={Colors.status.success} />
                <Text style={[styles.feedbackTitle, { color: Colors.status.success }]}>
                  You answered correctly! (+1 pt)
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
              {opponentGotCorrect
                ? `${opponent.name.split(' ')[0]} was correct (+1 pt)`
                : `${opponent.name.split(' ')[0]} got it wrong`}
            </Text>
          </View>

          <Button
            title={currentQIndex + 1 < questions.length ? 'Next Question →' : 'View Results 🏆'}
            onPress={() => proceedToNextQuestion()}
            variant="primary"
            size="sm"
          />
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
    paddingHorizontal: Spacing[4],
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    borderColor: Colors.border.default,
  },
  playerScoreCol: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[2],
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
    backgroundColor: 'rgba(59, 130, 246, 0.12)',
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


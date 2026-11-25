import React, { useState, useEffect, useCallback, useRef } from 'react';
import { StyleSheet, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Colors } from '@/constants/theme';
import { MatchmakingView, type MatchFoundPayload } from '@/components/battle/MatchmakingView';
import { OpponentFoundView } from '@/components/battle/OpponentFoundView';
import { LiveBattleArena } from '@/components/battle/LiveBattleArena';
import { BattleResultsView } from '@/components/battle/BattleResultsView';
import { useAuth } from '@/context/AuthContext';
import { DailyStreak } from '@/components/home/DailyStreak';
import { practiceApi } from '@/services/api/practice.api';
import { matchmakingApi } from '@/services/api/matchmaking.api';
import { battleSocket } from '@/services/websocket/battle.socket';
import { API_CONFIG } from '@/constants/config';
import {
  MOCK_CURRENT_USER,
  getRandomOpponent,
  getBattleQuestions,
} from '@/mock/battle.mock';
import type {
  BattleMode,
  BattlePlayer,
  BattleSessionResult,
  BattleType,
} from '@/types/battle.types';

function opponentFromMatch(match: MatchFoundPayload): BattlePlayer {
  const name = match.opponentName || 'Opponent';
  const initials = name.trim().split(/\s+/).slice(0, 2).map(part => part.charAt(0)).join('').toUpperCase();
  return { id: match.opponentId || 'opponent', name, avatarInitials: initials, rating: match.opponentRating ?? 1200 };
}

type BattleStage = 'matchmaking' | 'opponent_found' | 'arena' | 'results';

export default function BattleScreen() {
  const router = useRouter();
  const { user, refreshUser } = useAuth();
  const params = useLocalSearchParams<{
    mode?: string;
    type?: string;
    examName?: string;
    battleId?: string;
    wsUrl?: string;
    opponentName?: string;
    opponentElo?: string;
    opponentInitials?: string;
  }>();

  const battleMode: BattleMode = (params.mode as BattleMode) === 'classic' ? 'classic' : 'quick';
  const battleType: BattleType = (params.type as BattleType) === 'friend' ? 'friend' : 'matchmaking';
  const examName = params.examName || user?.activeExamName || 'SSC CGL';

  const [battleRating, setBattleRating] = useState<number>();
  const searching = useRef(true);
  const pendingJoin = useRef<ReturnType<typeof matchmakingApi.joinQueue> | null>(null);
  const currentPlayer: BattlePlayer = {
    id: user?.id || MOCK_CURRENT_USER.id,
    name: user?.name || MOCK_CURRENT_USER.name,
    avatarInitials: user?.name ? user.name.substring(0, 2).toUpperCase() : 'RK',
    rating: battleRating ?? user?.rating ?? (API_CONFIG.USE_MOCK ? MOCK_CURRENT_USER.rating : 1200),
  };

  // Active battle tracking
  const [currentBattleId, setCurrentBattleId] = useState<string | null>(params.battleId || null);

  // Opponent setup
  const [opponent, setOpponent] = useState<BattlePlayer>(() => {
    if (params.opponentName) {
      return {
        id: 'u-friend',
        name: params.opponentName,
        avatarInitials: params.opponentInitials || 'FR',
        rating: params.opponentElo ? parseInt(params.opponentElo, 10) : 1410,
      };
    }
    return opponentFromMatch({});
  });

  // Stages
  const [stage, setStage] = useState<BattleStage>(() =>
    battleType === 'friend' ? 'opponent_found' : 'matchmaking'
  );

  const [sessionResult, setSessionResult] = useState<BattleSessionResult | null>(null);

  const [streak, setStreak] = useState<Awaited<ReturnType<typeof practiceApi.getStreak>>>();

  // Live queue ticket id
  const [ticketId, setTicketId] = useState<string | null>(null);

  // Function to initiate queue join
  const joinLiveQueue = useCallback(async () => {
    searching.current = true;
    if (API_CONFIG.USE_MOCK) return;

    if (battleType === 'friend' && params.battleId) {
      try {
        await battleSocket.connect(params.battleId);
      } catch {
        // Socket connection error handled in service
      }
      return;
    }

    if (battleType === 'matchmaking') {
      try {
        const gameMode = battleMode === 'classic' ? 'CLASSIC_DUEL' : 'QUICK_DUEL';
        const request = matchmakingApi.joinQueue({ game_mode: gameMode });
        pendingJoin.current = request;
        const queueRes = await request;
        if (!searching.current || pendingJoin.current !== request) return;

        if (queueRes) {
          setBattleRating(queueRes.current_rating);
          setTicketId(queueRes.ticketId || queueRes.ticket_id || null);

          if (
            (queueRes.status === 'matched' || queueRes.status === 'MATCHED') &&
            (queueRes.battleId || queueRes.battle_id)
          ) {
            const bId = queueRes.battleId || queueRes.battle_id!;
            setCurrentBattleId(bId);
            setOpponent(opponentFromMatch({
              opponentName: queueRes.opponent_name,
              opponentId: queueRes.opponent_id,
              opponentRating: queueRes.opponent_rating,
            }));
            await battleSocket.connect(bId, queueRes.wsUrl);
            if (searching.current) setStage('opponent_found');
          }
        }
      } catch {
        // Fallback handled gracefully
      }
    }
  }, [battleMode, battleType, params.battleId]);

  // 1. Initial queue join
  useEffect(() => {
    joinLiveQueue();

    return () => {
      searching.current = false;
      battleSocket.disconnect();
    };
  }, [joinLiveQueue]);

  const questions = getBattleQuestions(battleMode);

  // Matchmaking cancelled by user
  const handleCancelMatchmaking = async () => {
    searching.current = false;
    if (!API_CONFIG.USE_MOCK) {
      try {
        await pendingJoin.current?.catch(() => {});
        await matchmakingApi.cancelQueue();
      } catch {
        // Ignored
      }
    }
    battleSocket.disconnect();
    router.replace('/(tabs)' as any);
  };

  // Opponent found handler (from polling or fallback)
  const handleMatchFound = useCallback(async (matchData?: MatchFoundPayload) => {
    if (!searching.current) return;
    if (matchData?.battleId) {
      setCurrentBattleId(matchData.battleId);
      setOpponent(opponentFromMatch(matchData));
      try {
        await battleSocket.connect(matchData.battleId);
      } catch {
        // Socket connection error handled in service
      }
    } else if (API_CONFIG.USE_MOCK) {
      setOpponent(getRandomOpponent(currentPlayer.rating));
    } else {
      return;
    }
    if (searching.current) setStage('opponent_found');
  }, [currentPlayer.rating]);

  // 3s countdown in OpponentFound finished -> start arena
  const handleCountdownComplete = () => {
    setStage('arena');
  };

  // Arena finished -> show results
  const handleArenaFinish = (result: BattleSessionResult) => {
    if (result.rewardsSaved !== false) setBattleRating(result.newRating);
    setSessionResult(result);
    setStage('results');
    setStreak(undefined);
    if (!API_CONFIG.USE_MOCK) {
      void refreshUser();
      if (currentBattleId) {
        void practiceApi.getStreak().then(activity => {
          if (activity.first_activity_id === currentBattleId) setStreak(activity);
        }).catch(() => {});
      }
    }
  };

  // Surrender / Quit prompt
  const handleQuitArena = () => {
    Alert.alert(
      'Surrender Battle?',
      'Leaving now counts as a defeat and may adjust your rating.',
      [
        { text: 'Keep Playing', style: 'cancel' },
        {
          text: 'Surrender',
          style: 'destructive',
          onPress: () => {
            battleSocket.disconnect();
            router.replace('/(tabs)' as any);
          },
        },
      ]
    );
  };

  // Rematch accepted -> jump straight into the new battle!
  const handleRematchAccepted = async (newBattleId: string) => {
    setCurrentBattleId(newBattleId);
    setSessionResult(null);
    if (!API_CONFIG.USE_MOCK) {
      await battleSocket.switchBattle(newBattleId);
      setStage('arena');
    } else {
      setStage('opponent_found');
    }
  };

  // Play Again -> restart queue or duel
  const handlePlayAgain = () => {
    setSessionResult(null);
    setTicketId(null);
    battleSocket.disconnect();
    if (battleType === 'matchmaking') {
      setStage('matchmaking');
      joinLiveQueue();
    } else {
      if (currentBattleId && !API_CONFIG.USE_MOCK) void battleSocket.connect(currentBattleId);
      setStage('opponent_found');
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="light" />

      {stage === 'matchmaking' && (
        <MatchmakingView
          mode={battleMode}
          examName={examName}
          queued={Boolean(ticketId)}
          onCancel={handleCancelMatchmaking}
          onOpponentFound={handleMatchFound}
        />
      )}

      {stage === 'opponent_found' && (
        <OpponentFoundView
          player={currentPlayer}
          opponent={opponent}
          mode={battleMode}
          examName={examName}
          onCountdownComplete={handleCountdownComplete}
        />
      )}

      {stage === 'arena' && (
        <LiveBattleArena
          key={currentBattleId}
          player={currentPlayer}
          opponent={opponent}
          questions={questions}
          onFinish={handleArenaFinish}
          onQuit={handleQuitArena}
        />
      )}

      {stage === 'results' && sessionResult && streak && streak.first_activity_id === currentBattleId && (
        <DailyStreak {...streak} celebrate />
      )}

      {stage === 'results' && sessionResult && (
        <BattleResultsView
          player={currentPlayer}
          opponent={opponent}
          result={sessionResult}
          battleId={currentBattleId}
          onRematchAccepted={handleRematchAccepted}
          onPlayAgain={handlePlayAgain}
          onReturnHome={() => {
            battleSocket.disconnect();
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

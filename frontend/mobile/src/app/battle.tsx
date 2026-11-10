import React, { useState, useEffect } from 'react';
import { StyleSheet, SafeAreaView, Alert } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Colors } from '@/constants/theme';
import { MatchmakingView } from '@/components/battle/MatchmakingView';
import { OpponentFoundView } from '@/components/battle/OpponentFoundView';
import { LiveBattleArena } from '@/components/battle/LiveBattleArena';
import { BattleResultsView } from '@/components/battle/BattleResultsView';
import { useAuth } from '@/context/AuthContext';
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

type BattleStage = 'matchmaking' | 'opponent_found' | 'arena' | 'results';

export default function BattleScreen() {
  const router = useRouter();
  const { user } = useAuth();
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
  const activeExamId = user?.activeExamId || 'ssc_cgl';

  const currentPlayer: BattlePlayer = {
    id: user?.id || MOCK_CURRENT_USER.id,
    name: user?.name || MOCK_CURRENT_USER.name,
    avatarInitials: user?.name ? user.name.substring(0, 2).toUpperCase() : 'RK',
    rating: user?.rating || MOCK_CURRENT_USER.rating,
  };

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
    return getRandomOpponent();
  });

  // Stages
  const [stage, setStage] = useState<BattleStage>(() =>
    battleType === 'friend' ? 'opponent_found' : 'matchmaking'
  );

  const [sessionResult, setSessionResult] = useState<BattleSessionResult | null>(null);

  // Live queue ticket id
  const [ticketId, setTicketId] = useState<string | null>(null);

  // 1. Join matchmaking queue or connect friend battle if real backend enabled
  useEffect(() => {
    let isCancelled = false;

    async function initBattleConnection() {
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
          const queueRes = await matchmakingApi.joinQueue({
            game_mode: gameMode,
          });

          if (!isCancelled && queueRes) {
            setTicketId(queueRes.ticketId || queueRes.ticket_id || null);

            if ((queueRes.status === 'matched' || queueRes.status === 'MATCHED') && (queueRes.battleId || queueRes.battle_id)) {
              const bId = queueRes.battleId || queueRes.battle_id!;
              await battleSocket.connect(bId, queueRes.wsUrl);
              setStage('opponent_found');
            }
          }
        } catch {
          // Fallback to client simulation if queue endpoint is not running
        }
      }
    }

    initBattleConnection();

    return () => {
      isCancelled = true;
      battleSocket.disconnect();
    };
  }, [activeExamId, battleMode, battleType, params.battleId]);

  const questions = getBattleQuestions(battleMode);

  // Matchmaking cancelled by user
  const handleCancelMatchmaking = async () => {
    if (ticketId && !API_CONFIG.USE_MOCK) {
      try {
        await matchmakingApi.cancelQueue();
      } catch {
        // Ignored
      }
    }
    battleSocket.disconnect();
    router.replace('/(tabs)' as any);
  };

  // Opponent found
  const handleMatchFound = () => {
    const opp = getRandomOpponent();
    setOpponent(opp);
    setStage('opponent_found');
  };

  // 3s countdown in OpponentFound finished -> start arena
  const handleCountdownComplete = () => {
    if (!API_CONFIG.USE_MOCK) {
      battleSocket.sendPlayerReady();
    }
    setStage('arena');
  };

  // Arena finished -> show results
  const handleArenaFinish = (result: BattleSessionResult) => {
    setSessionResult(result);
    setStage('results');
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

  // Play Again -> restart queue or duel
  const handlePlayAgain = () => {
    setSessionResult(null);
    if (battleType === 'matchmaking') {
      setStage('matchmaking');
    } else {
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
          player={currentPlayer}
          opponent={opponent}
          questions={questions}
          onFinish={handleArenaFinish}
          onQuit={handleQuitArena}
        />
      )}

      {stage === 'results' && sessionResult && (
        <BattleResultsView
          player={currentPlayer}
          opponent={opponent}
          result={sessionResult}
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

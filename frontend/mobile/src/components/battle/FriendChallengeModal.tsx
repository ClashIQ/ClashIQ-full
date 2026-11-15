import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  Modal,
  Pressable,
  TextInput,
  Share,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Radius, Spacing, Typography } from '@/constants/theme';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { challengeApi } from '@/services/api/challenge.api';
import { useAuth } from '@/context/AuthContext';
import { API_CONFIG } from '@/constants/config';
import {
  MOCK_CURRENT_USER,
  MOCK_CHALLENGE_REGISTRY,
  generateChallengeCode,
} from '@/mock/battle.mock';
import type { BattleMode, BattlePlayer } from '@/types/battle.types';

interface FriendChallengeModalProps {
  visible: boolean;
  activeExamId: string;
  activeExamName: string;
  onClose: () => void;
  onStartFriendBattle: (
    mode: BattleMode,
    opponent: BattlePlayer,
    isHost: boolean,
    battleId?: string
  ) => void;
}

type TabType = 'create' | 'join';

export const FriendChallengeModal: React.FC<FriendChallengeModalProps> = ({
  visible,
  activeExamId,
  activeExamName,
  onClose,
  onStartFriendBattle,
}) => {
  const { user } = useAuth();
  const currentUserPlayer: BattlePlayer = {
    id: user?.id || MOCK_CURRENT_USER.id,
    name: user?.name || MOCK_CURRENT_USER.name,
    avatarInitials: user?.name ? user.name.substring(0, 2).toUpperCase() : 'ME',
    rating: user?.rating || MOCK_CURRENT_USER.rating,
  };

  const [activeTab, setActiveTab] = useState<TabType>('create');

  // Create Challenge state
  const [createdMode, setCreatedMode] = useState<BattleMode>('quick');
  const [generatedCode, setGeneratedCode] = useState<string>('');
  const [createdChallengeId, setCreatedChallengeId] = useState<string | null>(null);
  const [isCopied, setIsCopied] = useState<boolean>(false);
  const [isFriendJoined, setIsFriendJoined] = useState<boolean>(false);
  const [friendPlayer, setFriendPlayer] = useState<BattlePlayer | null>(null);
  const [isCreating, setIsCreating] = useState<boolean>(false);
  const [isJoining, setIsJoining] = useState<boolean>(false);

  // Join Challenge state
  const [joinCodeInput, setJoinCodeInput] = useState<string>('');
  const [joinError, setJoinError] = useState<string | null>(null);

  // Lobby readiness state
  const [inLobby, setInLobby] = useState<boolean>(false);
  const [lobbyHost, setLobbyHost] = useState<BattlePlayer>(currentUserPlayer);
  const [lobbyOpponent, setLobbyOpponent] = useState<BattlePlayer | null>(null);
  const [lobbyMode, setLobbyMode] = useState<BattleMode>('quick');
  const [isUserReady, setIsUserReady] = useState<boolean>(true);
  const [isOpponentReady, setIsOpponentReady] = useState<boolean>(false);

  // Reset or initialize on open
  useEffect(() => {
    if (visible) {
      setGeneratedCode('');
      setCreatedChallengeId(null);
      setIsCopied(false);
      setIsFriendJoined(false);
      setFriendPlayer(null);
      setJoinCodeInput('');
      setJoinError(null);
      setInLobby(false);
      setIsUserReady(false);
      setIsOpponentReady(false);
      setIsCreating(false);
      setIsJoining(false);
    }
  }, [visible]);

  // Player 1 polling: Poll GET /api/v1/challenges/{id} every 1.5 seconds
  useEffect(() => {
    if (!visible || !createdChallengeId || API_CONFIG.USE_MOCK) return;

    const pollInterval = setInterval(async () => {
      try {
        const res = await challengeApi.getChallenge(createdChallengeId);
        if (res.status === 'ACCEPTED' && res.battle_id) {
          clearInterval(pollInterval);
          const friend: BattlePlayer = {
            id: res.challenged_id || 'opponent-p2',
            name: 'Friend Aspirant',
            avatarInitials: 'FR',
            rating: 1200,
          };
          onClose();
          onStartFriendBattle(createdMode, friend, true, res.battle_id);
        }
      } catch {
        // Continue polling
      }
    }, 1500);

    return () => clearInterval(pollInterval);
  }, [visible, createdChallengeId, createdMode, onClose, onStartFriendBattle]);

  // Simulate friend joining if offline/mock
  useEffect(() => {
    if (inLobby && !lobbyOpponent && API_CONFIG.USE_MOCK) {
      const timer = setTimeout(() => {
        const mockFriend: BattlePlayer = {
          id: 'u-friend-demo',
          name: 'Vikas Sharma',
          avatarInitials: 'VS',
          rating: 1425,
          isReady: false,
        };
        setLobbyOpponent(mockFriend);
        setIsFriendJoined(true);
      }, 3500);

      return () => clearTimeout(timer);
    }
  }, [inLobby, lobbyOpponent]);

  // Simulate opponent toggling ready 1.5s after user readies up in mock mode
  useEffect(() => {
    if (inLobby && isUserReady && !isOpponentReady && API_CONFIG.USE_MOCK) {
      const oppReadyTimer = setTimeout(() => {
        setIsOpponentReady(true);
      }, 1500);
      return () => clearTimeout(oppReadyTimer);
    }
  }, [inLobby, isUserReady, isOpponentReady]);

  // When both ready in mock mode -> start
  useEffect(() => {
    if (inLobby && isUserReady && isOpponentReady && lobbyOpponent && API_CONFIG.USE_MOCK) {
      const launchTimer = setTimeout(() => {
        onClose();
        onStartFriendBattle(lobbyMode, lobbyOpponent, true);
      }, 1200);
      return () => clearTimeout(launchTimer);
    }
  }, [inLobby, isUserReady, isOpponentReady, lobbyOpponent, lobbyMode, onClose, onStartFriendBattle]);

  // Handle Copy Code
  const handleCopyCode = async () => {
    setIsCopied(true);
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(generatedCode);
      }
    } catch {
      // Ignored
    }
    setTimeout(() => setIsCopied(false), 2500);
  };

  // Handle Native Share Code
  const handleShareCode = async () => {
    try {
      await Share.share({
        message: `Challenge me in ClashIQ! Use my private challenge room code: ${generatedCode} to battle on ${activeExamName} syllabus.`,
      });
    } catch {
      // Ignored
    }
  };

  // Player 1: Create Challenge Room
  const handleEnterCreatedLobby = async () => {
    setIsCreating(true);
    setJoinError(null);

    const gameMode = createdMode === 'classic' ? 'CLASSIC_DUEL' : 'QUICK_DUEL';

    if (!API_CONFIG.USE_MOCK) {
      try {
        const res = await challengeApi.createChallenge({
          game_mode: gameMode,
        });

        const code = res.invite_code || res.code || '';
        const challengeId = res.challenge_id || '';

        setGeneratedCode(code);
        setCreatedChallengeId(challengeId);
        setLobbyHost(currentUserPlayer);
        setLobbyOpponent(null);
        setLobbyMode(createdMode);
        setIsUserReady(true);
        setInLobby(true);
      } catch (err: any) {
        setJoinError(err?.message || 'Failed to create challenge room. Please try again.');
      } finally {
        setIsCreating(false);
      }
      return;
    }

    // Mock fallback
    const code = generateChallengeCode();
    setGeneratedCode(code);
    setCreatedChallengeId('mock-' + code);
    setLobbyHost(currentUserPlayer);
    setLobbyOpponent(null);
    setLobbyMode(createdMode);
    setIsUserReady(true);
    setIsOpponentReady(false);
    setInLobby(true);
    setIsCreating(false);
  };

  // Player 2: Join Challenge
  const handleJoinChallenge = async () => {
    setJoinError(null);
    const code = joinCodeInput.trim().toUpperCase();

    if (code.length < 6) {
      setJoinError('Please enter a valid 6-character room code.');
      return;
    }

    setIsJoining(true);

    if (!API_CONFIG.USE_MOCK) {
      try {
        const res = await challengeApi.joinChallenge({ invite_code: code });
        if (res && res.battle_id) {
          const hostPlayer: BattlePlayer = {
            id: 'host-player',
            name: 'Friend Aspirant',
            avatarInitials: 'FA',
            rating: 1200,
          };
          onClose();
          onStartFriendBattle(createdMode, hostPlayer, false, res.battle_id);
          return;
        }
      } catch (err: any) {
        setJoinError(err.message || 'Invalid or expired room code. Please check and try again.');
        setIsJoining(false);
        return;
      } finally {
        setIsJoining(false);
      }
    }

    // Mock validation fallback
    const challenge = MOCK_CHALLENGE_REGISTRY[code];
    setIsJoining(false);

    if (!challenge) {
      setJoinError('Challenge room not found. Please double-check the invitation code.');
      return;
    }

    if (challenge.status === 'expired') {
      setJoinError('This challenge invitation code has expired.');
      return;
    }

    // Check exam match
    if (challenge.examId.toLowerCase() !== activeExamId.toLowerCase()) {
      setJoinError(
        `Exam mismatch: This challenge requires ${challenge.examName}, but your active exam is ${activeExamName}.`
      );
      return;
    }

    // Successfully joined friend's lobby!
    setLobbyHost(challenge.host);
    setLobbyOpponent(MOCK_CURRENT_USER);
    setLobbyMode(challenge.mode);
    setIsUserReady(false);
    setIsOpponentReady(true);
    setInLobby(true);
  };

  if (!visible) return null;

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardAvoiding}
      >
        <View style={styles.modalOverlay}>
        <SafeAreaView style={styles.modalContainer}>
          <ScrollView
            style={styles.modalScroll}
            contentContainerStyle={styles.modalScrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
          <View style={styles.modalCard}>
            {/* Modal Header */}
            <View style={styles.modalHeader}>
              <View style={styles.headerTitleRow}>
                <Ionicons name="people" size={20} color={Colors.accent.purple} />
                <Text style={styles.modalTitle}>Friend Challenge</Text>
              </View>
              <Pressable onPress={onClose} style={styles.closeBtn}>
                <Ionicons name="close" size={18} color={Colors.text.secondary} />
              </Pressable>
            </View>

            {/* If NOT in Lobby: Show Create vs Join Tabs */}
            {!inLobby ? (
              <>
                {/* Tabs Switcher */}
                <View style={styles.tabBar}>
                  <Pressable
                    onPress={() => setActiveTab('create')}
                    style={[styles.tabItem, activeTab === 'create' && styles.tabItemActive]}
                  >
                    <Text
                      style={[
                        styles.tabText,
                        activeTab === 'create' && styles.tabTextActive,
                      ]}
                    >
                      Create Challenge
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => setActiveTab('join')}
                    style={[styles.tabItem, activeTab === 'join' && styles.tabItemActive]}
                  >
                    <Text
                      style={[
                        styles.tabText,
                        activeTab === 'join' && styles.tabTextActive,
                      ]}
                    >
                      Join with Code
                    </Text>
                  </Pressable>
                </View>

                {/* TAB 1: CREATE CHALLENGE */}
                {activeTab === 'create' && (
                  <View style={styles.tabContent}>
                    {/* Active Exam confirmation */}
                    <View style={styles.infoBanner}>
                      <Text style={styles.infoBannerLabel}>Syllabus</Text>
                      <Text style={styles.infoBannerValue}>{activeExamName}</Text>
                    </View>

                    {/* Mode Selection */}
                    <Text style={styles.fieldLabel}>Select Duel Length:</Text>
                    <View style={styles.modeToggleRow}>
                      <Pressable
                        onPress={() => setCreatedMode('quick')}
                        style={[
                          styles.modeOption,
                          createdMode === 'quick' && styles.modeOptionActive,
                        ]}
                      >
                        <Text style={styles.modeOptionTitle}>Quick Duel</Text>
                        <Text style={styles.modeOptionSub}>5 Questions • 15s</Text>
                      </Pressable>

                      <Pressable
                        onPress={() => setCreatedMode('classic')}
                        style={[
                          styles.modeOption,
                          createdMode === 'classic' && styles.modeOptionActivePurple,
                        ]}
                      >
                        <Text style={styles.modeOptionTitle}>Classic Duel</Text>
                        <Text style={styles.modeOptionSub}>10 Questions • 20s</Text>
                      </Pressable>
                    </View>

                    {/* Summary Info */}
                    <View style={styles.summaryCard}>
                      <View style={styles.summaryRow}>
                        <Ionicons name="person-outline" size={16} color={Colors.accent.blue} />
                        <Text style={styles.summaryText}>Host: <Text style={{ color: Colors.text.primary, fontWeight: '700' }}>{currentUserPlayer.name}</Text></Text>
                      </View>
                      <View style={styles.summaryRow}>
                        <Ionicons name="time-outline" size={16} color={Colors.accent.purple} />
                        <Text style={styles.summaryText}>Pace: <Text style={{ color: Colors.text.primary, fontWeight: '700' }}>{createdMode === 'quick' ? '15s per question' : '20s per question'}</Text></Text>
                      </View>
                      <View style={styles.summaryRow}>
                        <Ionicons name="share-social-outline" size={16} color={Colors.status.warning} />
                        <Text style={styles.summaryText}>A 6-digit code will be generated for your friend.</Text>
                      </View>
                    </View>

                    {/* Creation Error Banner if any */}
                    {joinError && (
                      <View style={styles.errorBanner}>
                        <Ionicons name="alert-circle" size={16} color={Colors.status.error} />
                        <Text style={styles.errorText}>{joinError}</Text>
                      </View>
                    )}

                    <Button
                      title={isCreating ? "Creating Room..." : "Create & Open Lobby"}
                      onPress={handleEnterCreatedLobby}
                      disabled={isCreating}
                      variant="purple"
                      size="lg"
                      icon={<Ionicons name="arrow-forward" size={16} color="#FFFFFF" />}
                      iconPosition="right"
                    />
                  </View>
                )}

                {/* TAB 2: JOIN CHALLENGE */}
                {activeTab === 'join' && (
                  <View style={styles.tabContent}>
                    <Text style={styles.fieldLabel}>Enter 6-Character Invitation Code:</Text>
                    <TextInput
                      value={joinCodeInput}
                      onChangeText={(text) => {
                        setJoinCodeInput(text.toUpperCase());
                        setJoinError(null);
                      }}
                      placeholder="e.g. ARENA8"
                      placeholderTextColor={Colors.text.muted}
                      maxLength={6}
                      autoCapitalize="characters"
                      style={styles.inputField}
                    />

                    {/* Validation Error Banner */}
                    {joinError && (
                      <View style={styles.errorBanner}>
                        <Ionicons name="alert-circle" size={16} color={Colors.status.error} />
                        <Text style={styles.errorText}>{joinError}</Text>
                      </View>
                    )}

                    {/* Quick Demo Test Codes Prompt */}
                    <View style={styles.demoCodesBox}>
                      <Text style={styles.demoCodesTitle}>Test Codes Available:</Text>
                      <Text style={styles.demoCodeItem}>• <Text style={{ color: Colors.accent.blue, fontWeight: '700' }}>ARENA8</Text> — Valid SSC CGL Quick Duel</Text>
                      <Text style={styles.demoCodeItem}>• <Text style={{ color: Colors.accent.purple, fontWeight: '700' }}>DUEL55</Text> — Valid SSC CGL Classic Duel</Text>
                      <Text style={styles.demoCodeItem}>• <Text style={{ color: Colors.status.error, fontWeight: '700' }}>OLD123</Text> — Expired Code</Text>
                      <Text style={styles.demoCodeItem}>• <Text style={{ color: Colors.status.warning, fontWeight: '700' }}>BANK99</Text> — Exam Mismatch (IBPS PO)</Text>
                    </View>

                    <Button
                      title={isJoining ? "Joining..." : "Join Lobby"}
                      onPress={handleJoinChallenge}
                      disabled={isJoining || joinCodeInput.trim().length !== 6}
                      variant="primary"
                      size="md"
                      icon={<Ionicons name="enter-outline" size={16} color="#FFFFFF" />}
                    />
                  </View>
                )}
              </>
            ) : (
              /* LOBBY VIEW */
              <View style={styles.lobbyContent}>
                {/* Lobby Header Info */}
                <View style={styles.lobbyMeta}>
                  <Badge
                    label={lobbyMode === 'classic' ? 'CLASSIC DUEL (10 Qs)' : 'QUICK DUEL (5 Qs)'}
                    variant={lobbyMode === 'classic' ? 'purple' : 'blue'}
                  />
                  <Text style={styles.lobbyExamName}>{activeExamName}</Text>
                </View>

                {/* Generated Room Code Box */}
                <View style={styles.codeCard}>
                  <Text style={styles.codeCardLabel}>INVITATION ROOM CODE</Text>
                  <Text style={styles.codeDisplay}>{generatedCode}</Text>
                  <View style={styles.codeActionsRow}>
                    <Button
                      title={isCopied ? 'Code Copied!' : 'Copy Code'}
                      onPress={handleCopyCode}
                      variant="secondary"
                      size="sm"
                      icon={
                        <Ionicons
                          name={isCopied ? 'checkmark' : 'copy-outline'}
                          size={14}
                          color={Colors.accent.blue}
                        />
                      }
                    />
                    <Button
                      title="Share"
                      onPress={handleShareCode}
                      variant="secondary"
                      size="sm"
                      icon={<Ionicons name="share-social-outline" size={14} color={Colors.accent.blue} />}
                    />
                  </View>
                </View>

                {/* Players Ready Cards */}
                <View style={styles.lobbyPlayersRow}>
                  {/* Player 1 (Host) */}
                  <View style={styles.lobbyPlayerBox}>
                    <View style={[styles.avatarCircle, { borderColor: Colors.accent.blue }]}>
                      <Text style={styles.avatarText}>{lobbyHost.avatarInitials}</Text>
                    </View>
                    <Text style={styles.lobbyPlayerName} numberOfLines={1}>
                      {lobbyHost.name}
                    </Text>
                    <Text style={styles.lobbyElo}>{lobbyHost.rating} ELO</Text>
                    <Badge
                      label="HOST (READY)"
                      variant="success"
                    />
                  </View>

                  <Text style={styles.vsText}>VS</Text>

                  {/* Player 2 (Opponent) */}
                  <View style={styles.lobbyPlayerBox}>
                    {lobbyOpponent ? (
                      <>
                        <View style={[styles.avatarCircle, { borderColor: Colors.accent.purple }]}>
                          <Text style={styles.avatarText}>{lobbyOpponent.avatarInitials}</Text>
                        </View>
                        <Text style={styles.lobbyPlayerName} numberOfLines={1}>
                          {lobbyOpponent.name}
                        </Text>
                        <Text style={styles.lobbyElo}>{lobbyOpponent.rating} ELO</Text>
                        <Badge
                          label={isOpponentReady ? 'READY' : 'JOINED'}
                          variant={isOpponentReady ? 'success' : 'warning'}
                        />
                      </>
                    ) : (
                      <>
                        <View style={[styles.avatarCircle, styles.emptyAvatarCircle]}>
                          <Ionicons name="person-add-outline" size={24} color={Colors.text.muted} />
                        </View>
                        <Text style={styles.lobbyPlayerName}>Waiting...</Text>
                        <Text style={styles.lobbyElo}>Share code</Text>
                        <Badge label="INVITED" variant="muted" />
                      </>
                    )}
                  </View>
                </View>

                {/* Lobby Status Hint */}
                <View style={styles.lobbyStatusHint}>
                  {!lobbyOpponent ? (
                    <Text style={styles.lobbyStatusText}>
                      Share code <Text style={{ color: Colors.accent.blue, fontWeight: '700' }}>{generatedCode}</Text> with your friend.
                      {API_CONFIG.USE_MOCK ? ' (Simulating join in ~3.5s for demo)' : ' Battle launches automatically when they connect!'}
                    </Text>
                  ) : (
                    <Text style={[styles.lobbyStatusText, { color: Colors.status.success, fontWeight: '700' }]}>
                      Both players connected! Launching Duel Arena...
                    </Text>
                  )}
                </View>

                {/* Lobby Actions */}
                <View style={styles.lobbyActions}>
                  <Button
                    title="Leave Lobby"
                    onPress={() => setInLobby(false)}
                    variant="ghost"
                    size="sm"
                  />
                </View>
              </View>
            )}
          </View>
          </ScrollView>
        </SafeAreaView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  keyboardAvoiding: {
    flex: 1,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(5, 8, 16, 0.88)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing[4],
  },
  modalContainer: {
    width: '100%',
    maxWidth: 420,
    maxHeight: '100%',
  },
  modalScroll: {
    flexGrow: 0,
  },
  modalScrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  modalCard: {
    backgroundColor: Colors.background.secondary,
    borderRadius: Radius.xl,
    borderWidth: 1.5,
    borderColor: Colors.border.default,
    padding: Spacing[5],
    gap: Spacing[4],
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[2],
  },
  modalTitle: {
    ...Typography.h2,
    fontSize: 18,
    color: Colors.text.primary,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.background.tertiary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: Colors.background.primary,
    borderRadius: Radius.md,
    padding: 3,
    borderWidth: 1,
    borderColor: Colors.border.default,
  },
  tabItem: {
    flex: 1,
    paddingVertical: Spacing[2],
    alignItems: 'center',
    borderRadius: Radius.sm,
  },
  tabItemActive: {
    backgroundColor: Colors.background.secondary,
  },
  tabText: {
    ...Typography.caption,
    color: Colors.text.muted,
    fontWeight: '600',
  },
  tabTextActive: {
    color: Colors.text.primary,
    fontWeight: '700',
  },
  tabContent: {
    gap: Spacing[4],
  },
  infoBanner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: Colors.background.primary,
    padding: Spacing[3],
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border.default,
  },
  infoBannerLabel: {
    ...Typography.caption,
    color: Colors.text.muted,
  },
  infoBannerValue: {
    ...Typography.caption,
    color: Colors.accent.blue,
    fontWeight: '700',
  },
  fieldLabel: {
    ...Typography.label,
    color: Colors.text.secondary,
  },
  modeToggleRow: {
    flexDirection: 'row',
    gap: Spacing[3],
  },
  modeOption: {
    flex: 1,
    backgroundColor: Colors.background.primary,
    padding: Spacing[3],
    borderRadius: Radius.md,
    borderWidth: 1.5,
    borderColor: Colors.border.default,
    alignItems: 'center',
    gap: 2,
  },
  modeOptionActive: {
    borderColor: Colors.accent.blue,
    backgroundColor: 'rgba(242, 170, 96, 0.1)',
  },
  modeOptionActivePurple: {
    borderColor: Colors.accent.purple,
    backgroundColor: 'rgba(214, 139, 96, 0.1)',
  },
  modeOptionTitle: {
    ...Typography.caption,
    fontWeight: '700',
    color: Colors.text.primary,
  },
  modeOptionSub: {
    ...Typography.caption,
    fontSize: 10,
    color: Colors.text.muted,
  },
  summaryCard: {
    backgroundColor: Colors.background.primary,
    borderRadius: Radius.lg,
    padding: Spacing[3],
    borderWidth: 1,
    borderColor: Colors.border.default,
    gap: Spacing[2],
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[2],
  },
  summaryText: {
    ...Typography.caption,
    color: Colors.text.secondary,
  },
  codeCard: {
    backgroundColor: Colors.background.primary,
    borderRadius: Radius.lg,
    padding: Spacing[4],
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border.default,
    gap: Spacing[2],
  },
  codeCardLabel: {
    ...Typography.caption,
    fontSize: 10,
    letterSpacing: 1,
    color: Colors.text.muted,
  },
  codeDisplay: {
    ...Typography.display,
    fontSize: 32,
    letterSpacing: 6,
    color: Colors.status.warning,
    fontWeight: '900',
  },
  codeActionsRow: {
    flexDirection: 'row',
    gap: Spacing[2],
    marginTop: Spacing[1],
  },
  inputField: {
    backgroundColor: Colors.background.primary,
    borderWidth: 1.5,
    borderColor: Colors.border.default,
    borderRadius: Radius.lg,
    paddingVertical: Spacing[3],
    paddingHorizontal: Spacing[4],
    color: Colors.text.primary,
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: 4,
    textAlign: 'center',
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[2],
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    padding: Spacing[3],
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.status.error,
  },
  errorText: {
    ...Typography.caption,
    color: Colors.status.error,
    flex: 1,
    fontSize: 11,
  },
  demoCodesBox: {
    backgroundColor: Colors.background.primary,
    padding: Spacing[3],
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border.default,
    gap: 4,
  },
  demoCodesTitle: {
    ...Typography.caption,
    fontWeight: '700',
    color: Colors.text.secondary,
  },
  demoCodeItem: {
    ...Typography.caption,
    fontSize: 11,
    color: Colors.text.muted,
  },
  lobbyContent: {
    gap: Spacing[4],
  },
  lobbyMeta: {
    alignItems: 'center',
    gap: 4,
  },
  lobbyExamName: {
    ...Typography.caption,
    color: Colors.text.secondary,
    fontWeight: '600',
  },
  lobbyPlayersRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    backgroundColor: Colors.background.primary,
    paddingVertical: Spacing[5],
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border.default,
  },
  lobbyPlayerBox: {
    alignItems: 'center',
    gap: 4,
    width: 100,
  },
  avatarCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Colors.background.tertiary,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyAvatarCircle: {
    borderStyle: 'dashed',
    borderColor: Colors.border.default,
  },
  avatarText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 18,
  },
  lobbyPlayerName: {
    ...Typography.caption,
    fontWeight: '700',
    color: Colors.text.primary,
    textAlign: 'center',
  },
  lobbyElo: {
    ...Typography.caption,
    fontSize: 10,
    color: Colors.text.muted,
  },
  vsText: {
    ...Typography.h3,
    color: Colors.status.error,
    fontWeight: '900',
    fontStyle: 'italic',
  },
  lobbyStatusHint: {
    backgroundColor: Colors.background.primary,
    padding: Spacing[3],
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border.default,
  },
  lobbyStatusText: {
    ...Typography.caption,
    textAlign: 'center',
    color: Colors.text.secondary,
    lineHeight: 16,
  },
  lobbyActions: {
    gap: Spacing[2],
  },
});


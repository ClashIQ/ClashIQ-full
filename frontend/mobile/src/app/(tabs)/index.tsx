import React, { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Text, View, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { DailyStreak } from '@/components/home/DailyStreak';
import { practiceApi } from '@/services/api/practice.api';
import { FriendChallengeModal } from '@/components/battle/FriendChallengeModal';

export default function HomeScreen() {
 const { user } = useAuth();
 const router = useRouter();
 const [friends, setFriends] = useState(false);
 const userId = user?.id;
 const [streak, setStreak] = useState<{ userId: string; days: string[]; count: number; today: string }>();
 const [failure, setFailure] = useState<{ userId: string; attempt: number }>();
 const [attempt, setAttempt] = useState(0);
 useFocusEffect(useCallback(() => {
  let active = true;
  if (userId) void practiceApi.getStreak().then(value => {
   if (active) setStreak({ ...value, userId });
  }).catch(() => { if (active && userId) setFailure({ userId, attempt }); });
  return () => { active = false; };
 }, [userId, attempt]));
 const streakFailed = failure?.userId === userId && failure?.attempt === attempt;
 const accountStreak = streak?.userId === userId ? streak : undefined;
 const exam = user?.activeExamName || 'Choose your exam';
 const ready = !!user?.activeExamId;
 function battle(mode: string) {
  router.push(ready ? { pathname: '/battle', params: { mode, type: 'matchmaking', examName: exam } } : '/select-exam');
 }
 return <SafeAreaView edges={['top']} style={styles.screen}><StatusBar style="light" />
  <ScrollView contentContainerStyle={styles.content}>
   <View style={styles.top}><Text style={styles.brand}>ClashIQ</Text><Pressable accessibilityLabel="Open profile" onPress={() => router.push('/profile')} style={styles.avatar}><Text style={styles.initial}>{user?.name?.slice(0,1).toUpperCase() || 'C'}</Text></Pressable></View>
   <Pressable onPress={() => router.push('/select-exam')} style={styles.exam}><View><Text style={styles.caption}>YOUR EXAM</Text><Text style={styles.examName}>{exam}</Text></View><Ionicons name="chevron-forward" size={18} color={Colors.accent.blue} /></Pressable>
   {accountStreak ? <DailyStreak {...accountStreak} /> : userId && (
    <View style={styles.exam}>
     <View style={{ flex: 1 }}>
      <Text style={styles.cardTitle}>Daily streak</Text>
      <Text style={styles.subtitle}>{streakFailed ? 'Could not load your streak.' : 'Loading your streak…'}</Text>
     </View>
     {streakFailed && (
      <Pressable accessibilityRole="button" hitSlop={10} onPress={() => { setAttempt(value => value + 1); }}>
       <Text style={styles.friendText}>Retry</Text>
      </Pressable>
     )}
    </View>
   )}
   <View style={styles.stats}>{[['Level',user?.level ?? 1],['XP',user?.xp ?? 0],['Rating',user?.rating ?? 1200]].map(([label,value]) => <View key={label} style={styles.stat}><Text style={styles.value}>{value}</Text><Text style={styles.subtitle}>{label}</Text></View>)}</View>
   <Pressable style={styles.practice} onPress={() => router.push(ready ? '/practice' : '/select-exam')}><View style={{flex:1}}><Text style={styles.cardTitle}>Practice at your pace</Text><Text style={styles.subtitle}>Choose a topic. Understand every answer.</Text></View><Ionicons name="arrow-forward" size={24} color={Colors.accent.blue} /></Pressable>
   <Text style={styles.section}>A friendly challenge</Text>
   <View style={styles.row}>{[['quick','Quick duel','5 questions'],['classic','Classic duel','10 questions']].map(([mode,title,detail]) => <Pressable key={mode} style={styles.duel} onPress={() => battle(mode)}><Ionicons name={mode==='quick'?'flash-outline':'trophy-outline'} size={26} color={Colors.accent.blue}/><Text style={styles.cardTitle}>{title}</Text><Text style={styles.subtitle}>{detail}</Text></Pressable>)}</View>
   <Pressable onPress={() => ready ? setFriends(true) : router.push('/select-exam')} style={styles.friend}><Ionicons name="people-outline" size={20} color={Colors.accent.blue}/><Text style={styles.friendText}>Challenge a friend</Text><Ionicons name="chevron-forward" size={16} color={Colors.accent.blue}/></Pressable>
  </ScrollView>
  <FriendChallengeModal visible={friends} activeExamId={user?.activeExamId || ''} activeExamName={exam} onClose={() => setFriends(false)}
   onStartFriendBattle={(mode, opponent, _host, battleId) => { setFriends(false); router.push({ pathname:'/battle', params:{mode,type:'friend',battleId: battleId || '',examName:exam,opponentName:opponent.name,opponentElo:String(opponent.rating),opponentInitials:opponent.avatarInitials} }); }} />
 </SafeAreaView>;
}
const styles=StyleSheet.create({
 screen:{flex:1,backgroundColor:Colors.background.primary},content:{padding:24,gap:18,paddingBottom:36},
 top:{flexDirection:'row',alignItems:'center',justifyContent:'space-between'},brand:{fontSize:23,fontWeight:'700',color:Colors.text.primary},
 avatar:{width:42,height:42,borderRadius:21,backgroundColor:Colors.background.tertiary,alignItems:'center',justifyContent:'center'},initial:{fontWeight:'700',color:Colors.accent.blue},
 exam:{padding:18,borderRadius:20,backgroundColor:Colors.background.secondary,flexDirection:'row',alignItems:'center',justifyContent:'space-between'},
 caption:{fontSize:10,letterSpacing:1.5,color:Colors.text.muted,fontWeight:'600'},examName:{fontSize:17,fontWeight:'600',color:Colors.text.primary,marginTop:5},
 title:{fontSize:38,lineHeight:44,fontWeight:'700',color:Colors.text.primary,marginTop:8},subtitle:{fontSize:14,lineHeight:21,color:Colors.text.secondary},
 stats:{flexDirection:'row',paddingVertical:12},stat:{flex:1,alignItems:'center',gap:3},value:{fontSize:24,fontWeight:'600',color:Colors.text.primary},
 practice:{padding:22,borderRadius:24,backgroundColor:Colors.background.tertiary,flexDirection:'row',alignItems:'center',gap:14},
 cardTitle:{fontSize:18,fontWeight:'600',color:Colors.text.primary,marginBottom:5},section:{fontSize:19,fontWeight:'600',color:Colors.text.primary,marginTop:10},
 row:{flexDirection:'row',gap:12},duel:{flex:1,padding:20,borderRadius:24,backgroundColor:Colors.background.secondary,gap:10,borderWidth:1,borderColor:Colors.border.default},
 friend:{padding:18,flexDirection:'row',alignItems:'center',gap:12},friendText:{flex:1,fontSize:15,fontWeight:'600',color:Colors.accent.blue}
});

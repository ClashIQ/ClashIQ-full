import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '@/constants/theme';

export function DailyStreak({ days, count, today, celebrate = false }: { days: string[]; count: number; today: string; celebrate?: boolean }) {
  const [scale] = useState(() => new Animated.Value(1));
  useEffect(() => {
    if (!celebrate) return;
    let active = true;
    const animation = Animated.sequence([
      Animated.timing(scale, { toValue: 1.32, duration: 180, useNativeDriver: true }),
      Animated.spring(scale, { toValue: 1, friction: 4, useNativeDriver: true }),
    ]);
    void AccessibilityInfo.isReduceMotionEnabled().then(reduced => {
      if (active && !reduced) animation.start();
    }).catch(() => {});
    return () => { active = false; animation.stop(); scale.setValue(1); };
  }, [celebrate, scale]);

  const done = celebrate || days.includes(today);
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Animated.View style={[styles.flame, { transform: [{ scale }] }]}>
          <Ionicons name={done ? 'flame' : 'flame-outline'} size={30} color={Colors.accent.blue} />
        </Animated.View>
        <View style={styles.copy}>
          <Text style={styles.title}>{count} {count === 1 ? 'day' : 'days'} in a row</Text>
          <Text style={styles.detail}>{done ? 'Daily streak earned' : 'Finish a practice session or duel to earn today’s flame'}</Text>
        </View>
      </View>
      {!celebrate && <View style={styles.week}>
        {Array.from({ length: 7 }, (_, i) => {
          const offset = i - 6;
          const date = new Date(today + 'T00:00:00Z');
          date.setUTCDate(date.getUTCDate() + offset);
          const day = date.toLocaleDateString(undefined, { weekday: 'short', timeZone: 'UTC' });
          const complete = days.includes(date.toISOString().slice(0, 10));
          return <View key={offset} style={styles.day} accessible accessibilityLabel={day + (complete ? ', complete' : ', incomplete')}>
            <View style={[styles.dot, complete && styles.complete, i === 6 && styles.today]}>
              <Ionicons name={complete ? 'checkmark' : 'ellipse-outline'} size={14} color={complete ? Colors.background.primary : Colors.text.muted} />
            </View>
            <Text style={styles.detail}>{day}</Text>
          </View>;
        })}
      </View>}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { padding: 16, gap: 16, borderRadius: 22, backgroundColor: Colors.background.secondary, borderColor: Colors.border.default, borderWidth: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  flame: { padding: 9, borderRadius: 16, backgroundColor: Colors.background.tertiary },
  copy: { flex: 1 },
  title: { color: Colors.text.primary, fontSize: 21, fontWeight: '700' },
  detail: { color: Colors.text.secondary, fontSize: 12 },
  week: { flexDirection: 'row', justifyContent: 'space-between' },
  day: { alignItems: 'center', gap: 5 },
  dot: { width: 29, height: 29, borderRadius: 15, backgroundColor: Colors.background.tertiary, alignItems: 'center', justifyContent: 'center' },
  complete: { backgroundColor: Colors.accent.blue },
  today: { borderWidth: 1, borderColor: Colors.accent.blue },
});




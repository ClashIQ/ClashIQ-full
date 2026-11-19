import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo, Animated, Easing, Modal, Platform, Pressable,
  StyleSheet, Text, useWindowDimensions, View,
} from 'react-native';
import { Image } from 'expo-image';
import { useFocusEffect } from 'expo-router';
import { Colors, Typography } from '@/constants/theme';

const flame = require('../../../assets/images/streak-flame.svg');
const flameColors = {
  '--copper': Colors.accent.purple,
  '--amber': Colors.accent.blue,
  '--apricot': Colors.accent.blueLight,
  '--cream': Colors.text.primary,
};

export function StreakFlame({ size, onLoad, onError }: {
  size: number;
  onLoad?: () => void;
  onError?: () => void;
}) {
  return (
    <Image
      source={flame}
      svgVariables={flameColors}
      accessible={false}
      contentFit="contain"
      style={{ width: size, height: size }}
      onLoad={onLoad}
      onError={onError}
    />
  );
}

export function StreakCelebration({ count }: { count: number }) {
  const { width, height } = useWindowDimensions();
  const size = Math.max(1, Math.min(width * 0.52, height * 0.38, 216));
  // Zoom past the tapered sides so even the corners end up inside the flame.
  const coverScale = 3.6 * Math.max(width, height) / size;
  const [progress] = useState(() => new Animated.Value(0));
  const [visible, setVisible] = useState(false);
  const [artReady, setArtReady] = useState(false);
  const presented = useRef(false);

  useFocusEffect(useCallback(() => {
    if (presented.current) return;
    let focused = true;
    const motionChange = AccessibilityInfo.addEventListener('reduceMotionChanged', reduced => {
      if (reduced) {
        presented.current = true;
        setVisible(false);
      }
    });
    void AccessibilityInfo.isReduceMotionEnabled().then(reduced => {
      if (focused && !presented.current) {
        presented.current = true;
        setVisible(!reduced);
      }
    }).catch(() => { /* The inline card still shows the earned streak. */ });
    return () => {
      focused = false;
      motionChange?.remove();
      setVisible(false);
    };
  }, []));

  useEffect(() => {
    if (!visible || !artReady) return;
    const animation = Animated.timing(progress, {
      toValue: 1,
      duration: 2350,
      easing: Easing.linear,
      useNativeDriver: Platform.OS !== 'web',
    });
    animation.start(({ finished }) => {
      if (finished) setVisible(false);
    });
    return () => animation.stop();
  }, [visible, artReady, progress]);

  if (!visible) return null;

  const scale = progress.interpolate({
    inputRange: [0, 0.09, 0.19, 0.29, 0.54, 0.67, 0.74, 0.8, 0.9, 1],
    outputRange: [30 / size, 0.72, 1.06, 1, 1.025, 0.96, 1.14, 1 + coverScale * 0.15, coverScale, coverScale],
  });
  const tilt = progress.interpolate({
    inputRange: [0, 0.19, 0.35, 0.53, 0.7, 1],
    outputRange: ['-9deg', '3deg', '-2deg', '2deg', '0deg', '0deg'],
  });
  const opacity = progress.interpolate({
    inputRange: [0, 0.1, 0.91, 1],
    outputRange: [0, 1, 1, 0],
  });
  const captionOpacity = progress.interpolate({
    inputRange: [0.12, 0.24, 0.65, 0.74], outputRange: [0, 1, 1, 0], extrapolate: 'clamp',
  });
  const emberOpacity = progress.interpolate({
    inputRange: [0.25, 0.34, 0.47, 0.59], outputRange: [0, 1, 1, 0], extrapolate: 'clamp',
  });
  const emberRise = progress.interpolate({
    inputRange: [0.25, 0.59], outputRange: [0, -size * 0.22], extrapolate: 'clamp',
  });
  const dismiss = () => setVisible(false);

  return (
    <Modal transparent presentationStyle="overFullScreen" animationType="none"
      statusBarTranslucent navigationBarTranslucent visible onRequestClose={dismiss}>
      <Animated.View style={[styles.backdrop, { opacity }]}>
        <Pressable style={styles.surface} onPress={dismiss} accessibilityRole="button"
          accessibilityLabel={count + '-day streak. Show results.'}>
          <View style={{ width: size, height: size, transform: [{ translateY: -size * 0.2 }] }}>
            <Animated.View style={{ transform: [{ scale }, { rotate: tilt }] }}>
              <StreakFlame size={size} onLoad={() => setArtReady(true)} onError={dismiss} />
              <Animated.View style={[styles.ember, {
                width: size * 0.052, height: size * 0.085, opacity: emberOpacity,
                transform: [{ translateY: emberRise }, { rotate: '24deg' }],
              }]} />
            </Animated.View>
            <Animated.View style={[styles.caption, { opacity: captionOpacity }]}>
              <Text style={styles.count}>{count}</Text>
              <Text style={styles.label}>day streak</Text>
            </Animated.View>
          </View>
        </Pressable>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, overflow: 'hidden', backgroundColor: Colors.background.primary },
  surface: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  ember: {
    position: 'absolute', top: '22%', left: '62%', backgroundColor: Colors.accent.blueLight,
    borderRadius: 20, borderTopRightRadius: 3,
  },
  caption: { position: 'absolute', top: '100%', alignSelf: 'center', alignItems: 'center', paddingTop: 8 },
  count: { ...Typography.display, fontSize: 48, lineHeight: 56, color: Colors.text.primary, fontVariant: ['tabular-nums'] },
  label: { ...Typography.bodyLg, color: Colors.accent.blueLight },
});

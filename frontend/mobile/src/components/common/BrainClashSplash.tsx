import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Image, Platform, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { Colors, Typography } from '@/constants/theme';

const leftBrain = require('../../../assets/images/launch-brain-left.png');
const rightBrain = require('../../../assets/images/launch-brain-right.png');
const finishedLogo = require('../../../assets/images/launch-logo.png');

const brains = [
  { source: leftBrain, side: -1, color: Colors.accent.purpleLight, feet: [{ x: 46, y: 563, angle: -19 }, { x: 231, y: 582, angle: 6 }] },
  { source: rightBrain, side: 1, color: Colors.status.warning, feet: [{ x: 622, y: 563, angle: 19 }, { x: 426, y: 582, angle: -6 }] },
] as const;

function BrainArtwork({ brain, size, stride, onLoadEnd }: {
  brain: typeof brains[number];
  size: number;
  stride?: Animated.AnimatedInterpolation<number>;
  onLoadEnd?: () => void;
}) {
  const sneakerWidth = size * 0.15;
  const sneakerHeight = size * 0.058;

  return (
    <View style={styles.layer}>
      <Image
        source={brain.source}
        style={[styles.image, { tintColor: brain.color }]}
        resizeMode="contain"
        onLoadEnd={onLoadEnd}
      />
      {[brain.side < 0 ? 60 : 604, brain.side < 0 ? 275 : 389].map((x, index) => (
        <Animated.View key={x} style={[styles.arm, {
          left: size * x / 664 - size * 0.02,
          top: size * 0.55,
          width: size * 0.04,
          height: size * 0.13,
          backgroundColor: brain.color,
          transform: [{ rotate: stride ? stride.interpolate({
            inputRange: [-1, 1],
            outputRange: index === 0 ? ['-72deg', '40deg'] : ['72deg', '-40deg'],
          }) : index === 0 ? '-28deg' : '28deg' }],
        }]}>
          <View style={styles.hand} />
        </Animated.View>
      ))}
      {brain.feet.map(({ x, y, angle }, index) => (
        <Animated.View key={x} style={[styles.sneaker, {
          left: size * x / 664 - sneakerWidth / 2,
          top: size * y / 664 - sneakerHeight / 2,
          width: sneakerWidth,
          height: sneakerHeight,
          transform: [
            { translateX: stride ? Animated.multiply(stride, size * 0.10 * (index === 0 ? 1 : -1)) : 0 },
            { translateY: stride ? stride.interpolate({
              inputRange: [-1, 0, 1],
              outputRange: index === 0 ? [0, -size * 0.065, 0] : [-size * 0.065, 0, -size * 0.065],
            }) : 0 },
            { rotate: stride ? stride.interpolate({
              inputRange: [-1, 1],
              outputRange: [`${angle - 24}deg`, `${angle + 24}deg`],
            }) : `${angle}deg` },
          ],
        }]}>
          <View style={styles.sneakerLaces} />
          <View style={styles.sneakerSole} />
        </Animated.View>
      ))}
    </View>
  );
}

export function BrainClashSplash({ onFinish }: { onFinish: () => void }) {
  const { width } = useWindowDimensions();
  const logoWidth = Math.min(width * 0.72, 288);
  const [progress] = useState(() => new Animated.Value(0));
  const [laidOut, setLaidOut] = useState(false);
  const [imagesLoaded, setImagesLoaded] = useState(0);

  useEffect(() => {
    if (!laidOut || imagesLoaded < 3) return;

    let active = true;
    const animation = Animated.timing(progress, {
      toValue: 1,
      duration: 2500,
      easing: Easing.linear,
      useNativeDriver: true,
    });

    void AccessibilityInfo.isReduceMotionEnabled().catch(() => false).then((reduceMotion) => {
      if (!active) return;
      SplashScreen.hide();
      if (reduceMotion) {
        onFinish();
        return;
      }
      animation.start(({ finished }) => {
        if (finished && active) onFinish();
      });
    });

    return () => {
      active = false;
      animation.stop();
    };
  }, [imagesLoaded, laidOut, onFinish, progress]);

  const onImageLoadEnd = () => setImagesLoaded((count) => count + 1);
  const stride = progress.interpolate({
    inputRange: [0, 0.04, 0.08, 0.12, 0.16, 0.20, 0.24, 0.28, 0.32, 0.34],
    outputRange: [0, -1, 1, -1, 1, -1, 1, -1, 1, 0],
    extrapolate: 'clamp',
  });
  const brainOpacity = progress.interpolate({ inputRange: [0, 0.54, 0.64], outputRange: [1, 1, 0], extrapolate: 'clamp' });

  return (
    <Animated.View
      accessible
      accessibilityLabel="ClashIQ"
      onLayout={() => setLaidOut(true)}
      style={[styles.cover, {
        opacity: progress.interpolate({ inputRange: [0.81, 1], outputRange: [1, 0], extrapolate: 'clamp' }),
      }]}
    >
      <StatusBar style="light" />
      <View style={{ width: logoWidth, height: logoWidth }}>
        <View style={styles.floorShadow} />
        <Animated.View
          style={[styles.impact, {
            opacity: progress.interpolate({
              inputRange: [0, 0.32, 0.35, 0.46, 0.67, 1],
              outputRange: [0, 0, 1, 0.72, 0, 0],
            }),
            transform: [{
              scale: progress.interpolate({ inputRange: [0.34, 0.67], outputRange: [0.15, 1.8], extrapolate: 'clamp' }),
            }],
          }]}
        />
        <Animated.View
          pointerEvents="none"
          style={[styles.impactFlash, {
            opacity: progress.interpolate({
              inputRange: [0.32, 0.35, 0.40, 0.48],
              outputRange: [0, 0.95, 0.38, 0],
              extrapolate: 'clamp',
            }),
            transform: [{ scale: progress.interpolate({
              inputRange: [0.32, 0.48],
              outputRange: [0.25, 2.4],
              extrapolate: 'clamp',
            }) }],
          }]}
        />
        {brains.map((brain) => (
          <Animated.View
            key={brain.side}
            style={[styles.layer, {
              opacity: brainOpacity,
              transform: [
                { perspective: 680 },
                { translateX: progress.interpolate({
                  inputRange: [0, 0.08, 0.34, 0.45, 0.60, 1],
                  outputRange: [0.67, 0.54, -0.05, 0.20, 0, 0].map((offset) => brain.side * logoWidth * offset),
                }) },
                { translateY: Animated.multiply(stride.interpolate({
                  inputRange: [-1, 0, 1],
                  outputRange: [0, -logoWidth * 0.045, 0],
                }), progress.interpolate({ inputRange: [0.31, 0.34], outputRange: [1, 0], extrapolate: 'clamp' })) },
                { rotateZ: progress.interpolate({
                  inputRange: [0, 0.31, 0.35, 0.45, 0.60, 1],
                  outputRange: [-13, -13, 8, 16, 0, 0].map((angle) => `${brain.side * angle}deg`),
                }) },
                { rotateY: progress.interpolate({
                  inputRange: [0, 0.18, 0.34, 0.4, 0.47, 1],
                  outputRange: [65, 36, -8, 13, 0, 0].map((angle) => `${brain.side * angle}deg`),
                }) },
                { rotateX: progress.interpolate({
                  inputRange: [0, 0.34, 0.4, 0.47, 1],
                  outputRange: ['18deg', '-6deg', '5deg', '0deg', '0deg'],
                }) },
                { scale: progress.interpolate({
                  inputRange: [0, 0.16, 0.34, 0.4, 0.47, 1],
                  outputRange: [0.55, 0.76, 1.07, 0.96, 1, 1],
                }) },
              ],
            }]}
          >
            <BrainArtwork brain={brain} size={logoWidth} stride={stride} onLoadEnd={onImageLoadEnd} />
          </Animated.View>
        ))}
        <Animated.View style={[styles.layer, {
          opacity: progress.interpolate({ inputRange: [0.54, 0.64], outputRange: [0, 1], extrapolate: 'clamp' }),
        }]}>
          <Image source={finishedLogo} style={[styles.image, { tintColor: Colors.accent.blue }]} resizeMode="contain" onLoadEnd={onImageLoadEnd} />
          {brains.map((brain) => <BrainArtwork key={brain.side} brain={brain} size={logoWidth} />)}
        </Animated.View>
        <Animated.View style={[styles.wordmark, {
          opacity: progress.interpolate({ inputRange: [0.55, 0.69], outputRange: [0, 1], extrapolate: 'clamp' }),
          transform: [{ translateY: progress.interpolate({ inputRange: [0.55, 0.69], outputRange: [12, 0], extrapolate: 'clamp' }) }],
        }]}>
          <Text style={styles.name}>ClashIQ</Text>
        </Animated.View>
      </View>
    </Animated.View>
  );
}

export function holdNativeSplash() {
  if (Platform.OS !== 'web') void SplashScreen.preventAutoHideAsync().catch(() => {});
}

const styles = StyleSheet.create({
  cover: {
    ...StyleSheet.absoluteFill,
    zIndex: 100,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.background.primary,
    overflow: 'hidden',
  },
  floorShadow: {
    position: 'absolute',
    left: '12%',
    right: '12%',
    bottom: '4%',
    height: '6%',
    borderRadius: 200,
    backgroundColor: Colors.background.secondary,
  },
  arm: {
    position: 'absolute',
    borderRadius: 99,
  },
  hand: {
    position: 'absolute',
    bottom: -2,
    left: '-22%',
    width: '144%',
    aspectRatio: 1,
    borderRadius: 99,
    backgroundColor: Colors.text.primary,
  },
  wordmark: {
    position: 'absolute',
    top: '99%',
    width: '100%',
    alignItems: 'center',
  },
  name: {
    ...Typography.display,
    color: Colors.text.primary,
    letterSpacing: 0.5,
  },
  sneaker: {
    position: 'absolute',
    borderRadius: 6,
    borderWidth: 1,
    borderColor: Colors.border.default,
    backgroundColor: Colors.background.tertiary,
    overflow: 'hidden',
  },
  sneakerLaces: {
    position: 'absolute',
    left: '36%',
    top: '28%',
    width: '28%',
    height: 2,
    borderRadius: 1,
    backgroundColor: Colors.accent.blue,
  },
  sneakerSole: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: '26%',
    backgroundColor: Colors.text.primary,
  },
  impactFlash: {
    position: 'absolute',
    left: '39%',
    top: '39%',
    width: '22%',
    aspectRatio: 1,
    borderRadius: 99,
    backgroundColor: Colors.text.primary,
    borderWidth: 5,
    borderColor: Colors.status.warning,
  },
  impact: {
    ...StyleSheet.absoluteFill,
    borderRadius: 200,
    borderWidth: 5,
    borderColor: Colors.accent.blueLight,
  },
  layer: StyleSheet.absoluteFill,
  image: { width: '100%', height: '100%' },
});

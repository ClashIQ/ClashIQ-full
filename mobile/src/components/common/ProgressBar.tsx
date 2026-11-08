import React from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';
import { Colors, Radius } from '@/constants/theme';

interface ProgressBarProps {
  progress: number; // 0 to 1
  height?: number;
  fillColor?: string;
  trackColor?: string;
  style?: ViewStyle;
}

export const ProgressBar: React.FC<ProgressBarProps> = ({
  progress,
  height = 8,
  fillColor = Colors.accent.blue,
  trackColor = Colors.background.tertiary,
  style,
}) => {
  const clamped = Math.min(Math.max(progress, 0), 1);
  const percentage = `${Math.round(clamped * 100)}%`;

  return (
    <View
      style={[
        styles.track,
        {
          height,
          backgroundColor: trackColor,
        },
        style,
      ]}
    >
      <View
        style={[
          styles.fill,
          {
            width: percentage as unknown as number, // React Native handles percentage strings in View styles
            backgroundColor: fillColor,
            height,
          },
        ]}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  track: {
    width: '100%',
    borderRadius: Radius.full,
    overflow: 'hidden',
  },
  fill: {
    borderRadius: Radius.full,
  },
});


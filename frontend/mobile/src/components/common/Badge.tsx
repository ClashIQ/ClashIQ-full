import React from 'react';
import { StyleSheet, Text, View, type ViewStyle, type TextStyle } from 'react-native';
import { Colors, Radius, Spacing, Typography } from '@/constants/theme';

export type BadgeVariant = 'blue' | 'purple' | 'success' | 'warning' | 'muted';

interface BadgeProps {
  label: string;
  variant?: BadgeVariant;
  style?: ViewStyle;
  textStyle?: TextStyle;
  icon?: React.ReactNode;
}

export const Badge: React.FC<BadgeProps> = ({
  label,
  variant = 'blue',
  style,
  textStyle,
  icon,
}) => {
  const getColors = () => {
    switch (variant) {
      case 'purple':
        return {
          bg: 'rgba(214, 139, 96, 0.15)',
          border: 'rgba(214, 139, 96, 0.35)',
          text: Colors.accent.purpleLight,
        };
      case 'success':
        return {
          bg: 'rgba(16, 185, 129, 0.15)',
          border: 'rgba(16, 185, 129, 0.35)',
          text: Colors.status.success,
        };
      case 'warning':
        return {
          bg: 'rgba(245, 158, 11, 0.15)',
          border: 'rgba(245, 158, 11, 0.35)',
          text: Colors.status.warning,
        };
      case 'muted':
        return {
          bg: Colors.background.tertiary,
          border: Colors.border.default,
          text: Colors.text.secondary,
        };
      case 'blue':
      default:
        return {
          bg: 'rgba(242, 170, 96, 0.15)',
          border: 'rgba(242, 170, 96, 0.35)',
          text: Colors.accent.blueLight,
        };
    }
  };

  const themeColors = getColors();

  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor: themeColors.bg,
          borderColor: themeColors.border,
        },
        style,
      ]}
    >
      {icon}
      <Text style={[styles.text, { color: themeColors.text }, textStyle]}>
        {label}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: Spacing[2] + 2,
    paddingVertical: 3,
    borderRadius: Radius.full,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  text: {
    fontSize: Typography.label.fontSize,
    fontWeight: Typography.label.fontWeight,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
});


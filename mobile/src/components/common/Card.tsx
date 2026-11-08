import React from 'react';
import { StyleSheet, View, type ViewProps } from 'react-native';
import { Colors, Radius, Spacing } from '@/constants/theme';

interface CardProps extends ViewProps {
  variant?: 'default' | 'elevated' | 'accent';
  borderColor?: string;
}

export const Card: React.FC<CardProps> = ({
  children,
  style,
  variant = 'default',
  borderColor,
  ...props
}) => {
  const getBackgroundColor = () => {
    switch (variant) {
      case 'elevated':
        return Colors.background.tertiary;
      case 'accent':
        return Colors.background.secondary;
      default:
        return Colors.background.secondary;
    }
  };

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: getBackgroundColor(),
          borderColor: borderColor || Colors.border.default,
        },
        style,
      ]}
      {...props}
    >
      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: Radius.lg,
    borderWidth: 1,
    padding: Spacing[4],
  },
});


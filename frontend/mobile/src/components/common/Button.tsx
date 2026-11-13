import React from 'react';
import {
  StyleSheet,
  Text,
  Pressable,
  type ViewStyle,
  type TextStyle,
} from 'react-native';
import { Colors, Radius, Spacing, Typography } from '@/constants/theme';

export type ButtonVariant = 'primary' | 'secondary' | 'purple' | 'ghost';
export type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: React.ReactNode;
  iconPosition?: 'left' | 'right';
  disabled?: boolean;
  style?: ViewStyle;
  textStyle?: TextStyle;
}

export const Button: React.FC<ButtonProps> = ({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  icon,
  iconPosition = 'left',
  disabled = false,
  style,
  textStyle,
}) => {
  const getVariantStyles = () => {
    switch (variant) {
      case 'secondary':
        return {
          container: {
            backgroundColor: 'transparent',
            borderColor: Colors.accent.blue,
            borderWidth: 1.5,
          },
          text: {
            color: Colors.accent.blue,
          },
        };
      case 'purple':
        return {
          container: {
            backgroundColor: Colors.accent.purple,
            borderWidth: 0,
          },
          text: {
            color: Colors.background.primary,
          },
        };
      case 'ghost':
        return {
          container: {
            backgroundColor: 'transparent',
            borderWidth: 0,
          },
          text: {
            color: Colors.text.secondary,
          },
        };
      case 'primary':
      default:
        return {
          container: {
            backgroundColor: Colors.accent.blue,
            borderWidth: 0,
          },
          text: {
            color: Colors.background.primary,
          },
        };
    }
  };

  const getSizeStyles = () => {
    switch (size) {
      case 'sm':
        return {
          paddingVertical: Spacing[2],
          paddingHorizontal: Spacing[3],
          fontSize: Typography.label.fontSize,
        };
      case 'lg':
        return {
          paddingVertical: Spacing[4],
          paddingHorizontal: Spacing[6],
          fontSize: Typography.button.fontSize + 1,
        };
      case 'md':
      default:
        return {
          paddingVertical: 12,
          paddingHorizontal: Spacing[4],
          fontSize: Typography.button.fontSize,
        };
    }
  };

  const vStyle = getVariantStyles();
  const sStyle = getSizeStyles();

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.button,
        vStyle.container,
        {
          paddingVertical: sStyle.paddingVertical,
          paddingHorizontal: sStyle.paddingHorizontal,
        },
        pressed && !disabled && styles.pressed,
        disabled && styles.disabled,
        style,
      ]}
    >
      {icon && iconPosition === 'left' && icon}
      <Text
        style={[
          styles.text,
          vStyle.text,
          { fontSize: sStyle.fontSize },
          textStyle,
        ]}
      >
        {title}
      </Text>
      {icon && iconPosition === 'right' && icon}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing[2],
    borderRadius: Radius.full,
  },
  pressed: {
    opacity: 0.85,
  },
  disabled: {
    opacity: 0.45,
  },
  text: {
    fontWeight: Typography.button.fontWeight,
    textAlign: 'center',
  },
});


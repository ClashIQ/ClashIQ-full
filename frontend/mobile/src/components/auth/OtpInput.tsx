import React, { useRef, useEffect } from 'react';
import {
  View,
  TextInput,
  StyleSheet,
  NativeSyntheticEvent,
} from 'react-native';
import { Colors } from '@/constants/theme';

interface OtpInputProps {
  value: string[];
  onChange: (digits: string[]) => void;
  onComplete?: (otp: string) => void;
  disabled?: boolean;
  hasError?: boolean;
  autoFocus?: boolean;
}

export const OtpInput: React.FC<OtpInputProps> = ({
  value,
  onChange,
  onComplete,
  disabled = false,
  hasError = false,
  autoFocus = true,
}) => {
  const inputRefs = useRef<Array<any>>([]);

  useEffect(() => {
    if (autoFocus && inputRefs.current[0]) {
      const timer = setTimeout(() => {
        inputRefs.current[0]?.focus();
      }, 150);
      return () => clearTimeout(timer);
    }
  }, [autoFocus]);

  const handleChangeText = (text: string, index: number) => {
    if (disabled) return;

    // Handle Paste (e.g. 6-digit code pasted into any input)
    const cleaned = text.replace(/[^0-9]/g, '');
    if (cleaned.length > 1) {
      const newDigits = [...value];
      for (let i = 0; i < 6; i++) {
        if (i < cleaned.length) {
          newDigits[i] = cleaned[i];
        }
      }
      onChange(newDigits);

      // Focus last filled box or next empty
      const nextIndex = Math.min(cleaned.length, 5);
      inputRefs.current[nextIndex]?.focus();

      if (cleaned.length >= 6 && onComplete) {
        onComplete(cleaned.slice(0, 6));
      }
      return;
    }

    // Single numeric character entry
    if (cleaned.length === 1) {
      const newDigits = [...value];
      newDigits[index] = cleaned;
      onChange(newDigits);

      // Automatically advance focus to the next input box
      if (index < 5) {
        inputRefs.current[index + 1]?.focus();
      }

      // Check if all 6 boxes are filled
      const fullOtp = newDigits.join('');
      if (fullOtp.length === 6 && onComplete) {
        onComplete(fullOtp);
      }
    } else if (text === '') {
      // Cleared current box
      const newDigits = [...value];
      newDigits[index] = '';
      onChange(newDigits);
    }
  };

  const handleKeyPress = (
    e: NativeSyntheticEvent<{ key: string }>,
    index: number
  ) => {
    if (e.nativeEvent.key === 'Backspace') {
      if (!value[index] && index > 0) {
        // Pressing Backspace on an empty box shifts focus to previous box and clears it
        const newDigits = [...value];
        newDigits[index - 1] = '';
        onChange(newDigits);
        inputRefs.current[index - 1]?.focus();
      }
    }
  };

  return (
    <View style={styles.container}>
      {Array.from({ length: 6 }).map((_, index) => {
        const isFilled = Boolean(value[index]);
        const boxStyle = [
          styles.otpBox,
          isFilled && styles.otpBoxFilled,
          hasError && styles.otpBoxError,
          disabled && styles.otpBoxDisabled,
        ];

        return (
          <TextInput
            key={index}
            ref={(ref) => {
              inputRefs.current[index] = ref;
            }}
            style={boxStyle}
            value={value[index] || ''}
            onChangeText={(text) => handleChangeText(text, index)}
            onKeyPress={(e) => handleKeyPress(e, index)}
            keyboardType="number-pad"
            maxLength={6} // Allows paste detection
            selectTextOnFocus
            textAlign="center"
            editable={!disabled}
            autoCapitalize="none"
            autoCorrect={false}
          />
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    width: '100%',
    gap: 6,
    marginVertical: 12,
  },
  // PRD 4.1: width: 48px; height: 56px; font-size: 24px; text-align: center; border-radius: 8px
  otpBox: {
    flex: 1,
    maxWidth: 48,
    height: 52,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: Colors.border.default,
    backgroundColor: Colors.background.secondary,
    color: Colors.text.primary,
    fontSize: 20,
    fontWeight: '700',
    textAlign: 'center',
  },
  otpBoxFilled: {
    borderColor: Colors.accent.blue,
    backgroundColor: Colors.background.tertiary,
  },
  otpBoxError: {
    borderColor: Colors.status.error,
    backgroundColor: 'rgba(239, 68, 68, 0.08)',
  },
  otpBoxDisabled: {
    opacity: 0.5,
  },
});


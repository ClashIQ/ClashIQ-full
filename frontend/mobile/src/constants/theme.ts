/**
 * ExamArena Mobile Design System Tokens
 * Source of Truth: docs/DESIGN_SYSTEM.md
 */

export const Colors = {
  background: {
    primary: '#150D09',
    secondary: '#22140E',
    tertiary: '#352015',
  },
  accent: {
    blue: '#F2AA60',
    blueLight: '#FFC482',
    purple: '#DE925B',
    purpleLight: '#F4BF91',
  },
  status: {
    success: '#79CA94',
    error: '#F58A80',
    warning: '#F6B76C',
  },
  text: {
    primary: '#FFF3E8',
    secondary: '#D8BCAB',
    muted: '#B89B89',
  },
  border: {
    default: '#513225',
    focus: '#F2AA60',
  },
} as const;

export const Spacing = {
  1: 4,
  2: 8,
  3: 12,
  4: 16,
  5: 20,
  6: 24,
  8: 32,
  10: 40,
  12: 48,
} as const;

export const Radius = {
  sm: 6,
  md: 10,
  lg: 14,
  xl: 20,
  full: 9999,
} as const;

export const Typography = {
  display: { fontSize: 32, fontWeight: '800' as const, lineHeight: 40 },
  h1: { fontSize: 28, fontWeight: '700' as const, lineHeight: 36 },
  h2: { fontSize: 22, fontWeight: '700' as const, lineHeight: 30 },
  h3: { fontSize: 18, fontWeight: '600' as const, lineHeight: 26 },
  bodyLg: { fontSize: 16, fontWeight: '400' as const, lineHeight: 24 },
  body: { fontSize: 14, fontWeight: '400' as const, lineHeight: 22 },
  caption: { fontSize: 12, fontWeight: '400' as const, lineHeight: 18 },
  label: { fontSize: 12, fontWeight: '600' as const, lineHeight: 16 },
  button: { fontSize: 16, fontWeight: '600' as const, lineHeight: 24 },
} as const;

export default {
  Colors,
  Spacing,
  Radius,
  Typography,
};


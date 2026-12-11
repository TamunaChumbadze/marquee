import '@/global.css';

import { Platform } from 'react-native';

const marqueeColors = {
  text: '#F2F0EA',
  background: '#0F1420',
  backgroundElement: '#171E2E',
  backgroundSelected: '#1D2538',
  textSecondary: '#8B93A6',

  surface: '#171E2E',
  surface2: '#1D2538',
  border: '#2A3348',
  accent: '#754FD6',
  accentDim: '#4A2F8A',
  teal: '#4FB3A6',
  muted: '#8B93A6',
  mutedDim: '#5C647A',
} as const;

export const Colors = {
  light: marqueeColors,
  dark: marqueeColors,
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    sans: 'system-ui',
    serif: 'ui-serif',
    rounded: 'ui-rounded',
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;

export const MaxContentWidth = 800;

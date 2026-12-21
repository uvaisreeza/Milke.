export const Colors = {
  // Electric Purple primary ramp
  purple950: '#1E0A48',
  purple900: '#2E1065',
  purple800: '#4C1D95',
  purple700: '#6D28D9',
  purple600: '#7C3AED',
  purple500: '#8B5CF6',
  purple400: '#A78BFA',
  purple200: '#DDD6FE',
  purple100: '#EDE9FE',
  purple50: '#F5F3FF',

  // Vibrant Orange accent ramp
  orange700: '#C2410C',
  orange600: '#EA580C',
  orange500: '#FF6B2B',
  orange400: '#FB923C',
  orange300: '#FDBA74',
  orange100: '#FFEDD5',
  orange50: '#FFF7ED',
  gold: '#FFB020',

  // Surfaces & neutrals
  background: '#F6F4FF',
  surface: '#FFFFFF',
  surfaceMuted: '#F1EEFC',
  border: '#E4DDF8',
  borderStrong: '#CFC4F2',

  // Ink hierarchy
  textPrimary: '#160E30',
  textSecondary: '#5A5275',
  textMuted: '#8B83A3',
  textInverse: '#FFFFFF',

  // Semantic statuses
  success: '#059669',
  successBg: '#ECFDF5',
  successBorder: '#A7F3D0',
  warning: '#D97706',
  warningBg: '#FFFBEB',
  warningBorder: '#FDE68A',
  danger: '#E11D48',
  dangerBg: '#FFF1F2',
  dangerBorder: '#FECDD3',
  info: '#6D28D9',
  infoBg: '#F3EEFF',
} as const;

export const Gradients = {
  hero: ['#1E0A48', '#4C1D95', '#7C3AED'] as const,
  heroAlt: ['#2E1065', '#6D28D9', '#9333EA'] as const,
  orange: ['#FFB020', '#FF6B2B', '#EA580C'] as const,
  purpleOrange: ['#6D28D9', '#9333EA', '#FF6B2B'] as const,
  success: ['#047857', '#059669', '#10B981'] as const,
  danger: ['#9F1239', '#E11D48', '#FB7185'] as const,
};

export const Radii = {
  xs: 8,
  sm: 12,
  md: 16,
  lg: 22,
  xl: 28,
  pill: 999,
} as const;

export const Spacing = {
  xs: 6,
  sm: 10,
  md: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
} as const;

export const Shadows = {
  card: {
    shadowColor: '#2E1065',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 4,
  },
  hero: {
    shadowColor: '#4C1D95',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.28,
    shadowRadius: 24,
    elevation: 10,
  },
  orangeButton: {
    shadowColor: '#EA580C',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.32,
    shadowRadius: 12,
    elevation: 6,
  },
} as const;

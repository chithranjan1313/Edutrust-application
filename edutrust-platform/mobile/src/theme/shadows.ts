import { Platform } from 'react-native';

// Modern crisp shadows and elevation for clean solid UI layers.
export const shadows = {
  card: Platform.select({
    ios: {
      shadowColor: '#0E3922',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.06,
      shadowRadius: 8,
    },
    android: { elevation: 2 },
    default: {},
  }),
  cardHover: Platform.select({
    ios: {
      shadowColor: '#0E3922',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.10,
      shadowRadius: 14,
    },
    android: { elevation: 4 },
    default: {},
  }),
  floating: Platform.select({
    ios: {
      shadowColor: '#166534',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.12,
      shadowRadius: 20,
    },
    android: { elevation: 6 },
    default: {},
  }),
  // Accent yellow glow — for key actions & highlights
  accentGlow: Platform.select({
    ios: {
      shadowColor: '#EAB308',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.28,
      shadowRadius: 12,
    },
    android: { elevation: 4 },
    default: {},
  }),
  // Green glow — for badges and active pills
  greenGlow: Platform.select({
    ios: {
      shadowColor: '#22C55E',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.20,
      shadowRadius: 10,
    },
    android: { elevation: 3 },
    default: {},
  }),
  glass: Platform.select({
    ios: {
      shadowColor: '#0F2E1B',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.04,
      shadowRadius: 4,
    },
    android: { elevation: 1 },
    default: {},
  }),
};

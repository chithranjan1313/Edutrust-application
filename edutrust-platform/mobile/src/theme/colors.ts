// EduTrust — Modern Solid Polymorphic Palette (Green + Yellow + Green)
// Prevalent colors: Emerald Green (#16A34A / #22C55E), Sunny Gold/Yellow (#EAB308 / #FACC15), Crisp White (#FFFFFF)
// on a fresh, clean modern canvas with smooth polymorphic color blending.

export const colors = {
  // Primary brand = vibrant emerald/forest green
  primary: '#16A34A',
  primaryDark: '#15803D',
  primaryDeep: '#0E3922',
  primaryLight: '#E8F5E9',
  primarySoft: '#F0FDF4',

  // Accent = vibrant warm sunny yellow / gold (CTAs, sparkles, highlighters, active states)
  accent: '#FACC15',
  accentDark: '#EAB308',
  accentDeep: '#CA8A04',
  accentLight: '#FEF9C3',
  accentSoft: '#FEFCE8',

  // Secondary green (bright energetic lime/emerald)
  secondary: '#22C55E',
  secondaryDark: '#16A34A',
  secondaryDeep: '#14532D',
  secondaryLight: '#DCFCE7',
  secondarySoft: '#F0FDF4',

  // AI & Brand moments: polymorphic yellow ↔ green blend
  aiStart: '#FACC15',
  aiEnd: '#22C55E',
  aiSoft: '#FEF9C3',

  // Semantic colours
  success: '#16A34A',
  successSoft: '#DCFCE7',
  warning: '#EAB308',
  warningSoft: '#FEF9C3',
  danger: '#EF4444',
  dangerSoft: '#FEE2E2',
  info: '#0EA5E9',
  infoSoft: '#E0F2FE',

  // Background & Clean Solid Surfaces
  background: '#F6FAF7',
  surface: '#FFFFFF',                          // Crisp clean solid white
  surfaceAlt: '#F9FCFA',                       // Subtle light off-white
  surfaceElevated: '#FFFFFF',                  // Solid pure white with elevation
  surfaceYellowGlass: '#FEFCE8',               // Soft yellow accent surface
  surfaceGreenGlass: '#F0FDF4',                // Soft green accent surface

  // Borders — crisp clean modern outlines
  border: '#E3EBE5',                           // Crisp modern border
  borderSubtle: '#EEF4F0',                     // Soft boundary
  borderStrong: '#CBDAD0',
  borderAccent: '#FDE047',                     // Yellow highlight border
  borderGreen: '#86EFAC',                      // Green highlight border

  // Text hierarchy on light glass
  textPrimary: '#0F2E1B',                      // Deepest rich forest slate
  textSecondary: '#2D5239',                    // Polished forest green-gray
  textMuted: '#6B8574',                        // Soft sage-gray
  textInverse: '#FFFFFF',                      // Pure white for dark/gradient buttons
  textOnYellow: '#0F2E1B',                     // Deep forest on yellow
  textOnGreen: '#FFFFFF',                      // White on green

  // Match and band scores
  bandA: '#16A34A',
  bandB: '#EAB308',
  bandC: '#EF4444',

  matchHigh: '#16A34A',
  matchMedium: '#EAB308',
  matchLow: '#6B8574',
};

export type AppColors = typeof colors;

// Polymorphic gradient stops for expo-linear-gradient.
// Luminous transitions with vibrant yellow (#FACC15 / #FDE047), energetic green (#22C55E / #16A34A), and clean surfaces.

export const gradients = {
  // Primary AI & Brand polymorphic blend (Green ↔ Yellow ↔ Green)
  ai: ['#16A34A', '#EAB308', '#22C55E'] as const,
  aiSoft: ['#FEF9C3', '#DCFCE7'] as const,

  // Hero headers — sunny yellow merging into lush emerald
  hero: ['#15803D', '#22C55E', '#EAB308'] as const,
  heroSoft: ['#F0FDF4', '#FEFCE8'] as const,

  // Pure celebration & triumph
  celebration: ['#22C55E', '#16A34A'] as const,

  // Warm sunlight tones
  sunset: ['#FDE047', '#EAB308'] as const,
  yellowSoft: ['#FEFCE8', '#FEF9C3'] as const,

  // Lush green tones
  greenSoft: ['#F0FDF4', '#DCFCE7'] as const,
  greenVibrant: ['#22C55E', '#16A34A'] as const,

  // Clean Canvas polymorphic background
  lightCanvas: ['#F8FAF8', '#FCFDF7', '#F2FAF3'] as const,
  lightHeroCanvas: ['#FCFDF7', '#F0FDF4', '#FEFCE8'] as const,

  // Button gradients
  btnPrimary: ['#16A34A', '#15803D'] as const,
  btnAccent: ['#FACC15', '#EAB308'] as const,
  btnBlend: ['#22C55E', '#EAB308'] as const,

  // Tab bar
  navBar: ['#FFFFFF', '#FFFFFF'] as const,
};


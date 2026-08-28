// Modern, sleek typography scale tailored for clean Gen-Z visual appeal.
// Features tight negative tracking on display titles, refined body weights, and uppercase editorial accents.

export const typography = {
  display: { fontSize: 32, fontWeight: '800' as const, letterSpacing: -1.0, lineHeight: 38 },
  h1:      { fontSize: 26, fontWeight: '800' as const, letterSpacing: -0.6, lineHeight: 32 },
  h2:      { fontSize: 21, fontWeight: '700' as const, letterSpacing: -0.4, lineHeight: 26 },
  h3:      { fontSize: 17, fontWeight: '700' as const, letterSpacing: -0.2, lineHeight: 22 },
  subheading: { fontSize: 15, fontWeight: '600' as const, letterSpacing: -0.1, color: undefined },
  body:    { fontSize: 15, fontWeight: '400' as const, lineHeight: 22 },
  bodyBold:{ fontSize: 15, fontWeight: '600' as const, lineHeight: 22 },
  caption: { fontSize: 13, fontWeight: '400' as const, lineHeight: 18 },
  captionBold: { fontSize: 13, fontWeight: '700' as const, lineHeight: 18 },
  small:   { fontSize: 11, fontWeight: '500' as const, lineHeight: 15 },
  // Eyebrow badges & category headers (spaced, modern editorial)
  tiny:    { fontSize: 10, fontWeight: '800' as const, letterSpacing: 1.4, lineHeight: 14 },
  micro:   { fontSize: 9,  fontWeight: '800' as const, letterSpacing: 1.0 },
};

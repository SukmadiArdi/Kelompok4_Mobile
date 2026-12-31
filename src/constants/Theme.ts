export const Colors = {
  primary: '#D95338',        // Terracotta Nusantara
  primaryDark: '#B33C24',
  primaryLight: '#FFEDE9',
  primaryBorder: '#FCD4CA',
  onPrimary: '#FFFFFF',

  secondary: '#047857',      // Forest Emerald (WCAG AA 5.48:1 on white)
  secondaryLight: '#E6F6EF',
  secondaryBorder: '#A7F3D0',
  onSecondary: '#FFFFFF',

  accent: '#D97706',         // Warm Amber / Gold (improved contrast)
  accentLight: '#FEF3C7',
  accentBorder: '#FDE68A',
  accentText: '#92400E',
  onAccent: '#FFFFFF',

  ocean: '#0284C7',          // Cerulean Blue
  oceanLight: '#E0F2FE',
  oceanBorder: '#BAE6FD',

  earth: '#78350F',
  earthLight: '#FEF2F2',

  background: '#FDFBF7',     // Cream Sand
  surface: '#FFFFFF',
  surfaceSubtle: '#F8F9FA',
  surfaceElevated: '#FFFFFF',
  border: '#E2E8F0',
  borderLight: '#F1F5F9',

  text: '#1E293B',           // Deep Slate
  textSecondary: '#475569',  // Stronger Cool Slate (WCAG AA)
  textMuted: '#64748B',      // Readable Muted Slate
  textInverse: '#FFFFFF',

  // High-contrast floating bar (inverted dark dock on light mode, elevated slate on dark mode)
  floatingBarBg: '#1E293B',
  floatingBarText: '#FFFFFF',
  floatingBarSubtext: '#CBD5E1',

  // Scrims & overlays on media
  overlayDark: 'rgba(15, 23, 42, 0.78)',
  overlayMedium: 'rgba(15, 23, 42, 0.62)',
  onOverlay: '#FFFFFF',

  // Semantic statuses
  success: '#059669',
  successLight: '#D1FAE5',
  successBorder: '#A7F3D0',
  successText: '#065F46',

  warning: '#D97706',
  warningLight: '#FEF3C7',
  warningBorder: '#FDE68A',
  warningText: '#92400E',

  danger: '#DC2626',
  dangerLight: '#FEE2E2',
  dangerBorder: '#FCA5A5',
  dangerText: '#991B1B',

  shadow: 'rgba(15, 23, 42, 0.08)',
  shadowMedium: 'rgba(15, 23, 42, 0.14)',
  shadowColor: '#0F172A',
};

export const DarkColors: typeof Colors = {
  primary: '#F06A4E',
  primaryDark: '#D95338',
  primaryLight: '#3B1F1A',
  primaryBorder: '#6B2F25',
  onPrimary: '#FFFFFF',

  secondary: '#10B981',
  secondaryLight: '#132E25',
  secondaryBorder: '#1E4D3B',
  onSecondary: '#052E20',

  accent: '#FBBF24',
  accentLight: '#362B12',
  accentBorder: '#5C4618',
  accentText: '#FDE68A',
  onAccent: '#1E1504',

  ocean: '#38BDF8',
  oceanLight: '#122C3D',
  oceanBorder: '#1E4966',

  earth: '#FDBA74',
  earthLight: '#331F19',

  background: '#0F172A',
  surface: '#1E293B',
  surfaceSubtle: '#283548',
  surfaceElevated: '#263347',
  border: '#334155',
  borderLight: '#2D3C52',

  text: '#F8FAFC',
  textSecondary: '#CBD5E1',
  textMuted: '#94A3B8',
  textInverse: '#0F172A',

  floatingBarBg: '#1E293B',
  floatingBarText: '#F8FAFC',
  floatingBarSubtext: '#94A3B8',

  overlayDark: 'rgba(15, 23, 42, 0.84)',
  overlayMedium: 'rgba(15, 23, 42, 0.68)',
  onOverlay: '#FFFFFF',

  success: '#34D399',
  successLight: '#123328',
  successBorder: '#1E523F',
  successText: '#6EE7B7',

  warning: '#FBBF24',
  warningLight: '#362B12',
  warningBorder: '#5C4618',
  warningText: '#FDE68A',

  danger: '#F87171',
  dangerLight: '#3B181A',
  dangerBorder: '#7F2327',
  dangerText: '#FCA5A5',

  shadow: 'rgba(0, 0, 0, 0.35)',
  shadowMedium: 'rgba(0, 0, 0, 0.5)',
  shadowColor: '#000000',
};

export function isDarkTheme(
  themePref: 'light' | 'dark' | 'system',
  systemScheme?: 'light' | 'dark' | null
): boolean {
  if (themePref === 'dark') return true;
  if (themePref === 'light') return false;
  return systemScheme === 'dark';
}

export function getThemeColors(
  themePref: 'light' | 'dark' | 'system',
  systemScheme?: 'light' | 'dark' | null
): typeof Colors {
  return isDarkTheme(themePref, systemScheme) ? DarkColors : Colors;
}

/**
 * Modular Type Scale (1.15–1.2 ratio, readable mobile minimums >= 12px for text)
 */
export const Typography = {
  sizes: {
    badge: 10,   // Strictly for tiny numeric count badges
    xxs: 11,     // Compact pill labels only
    xs: 12,      // Captions & metadata
    sm: 13,      // Secondary body & chips
    base: 15,    // Standard body copy
    md: 17,      // Card & section titles
    lg: 20,      // Sub-headers
    xl: 24,      // Page titles
    xxl: 30,     // Feature headlines
    hero: 34,    // Display / hero headlines
  },
  lineHeights: {
    xs: 16,
    sm: 18,
    base: 22,
    md: 24,
    lg: 28,
    xl: 32,
    xxl: 36,
    hero: 40,
  },
  letterSpacing: {
    tight: -0.5,
    snug: -0.25,
    normal: 0,
    wide: 0.2,
  },
  weights: {
    regular: '400' as const,
    medium: '500' as const,
    semiBold: '600' as const,
    bold: '700' as const,
    extraBold: '800' as const,
  },
};

/**
 * Strict 4pt/8pt Spacing System
 */
export const Spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  ms: 12,
  md: 16,
  ml: 20,
  lg: 24,
  xl: 32,
  xxl: 40,
  // Semantic layout spacing
  screenGutter: 20,
  cardPadding: 16,
  sectionGap: 24,
};

/**
 * Ergonomic Touch Target & Thumb-Zone Constants (HIG >= 44pt / Material >= 48dp)
 */
export const TouchTarget = {
  min: 44,
  comfortable: 48,
  primaryCta: 52,
  hitSlopSmall: { top: 6, bottom: 6, left: 6, right: 6 },
  hitSlopMedium: { top: 10, bottom: 10, left: 10, right: 10 },
};

export const BorderRadius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  full: 9999,
};

export default {
  Colors,
  DarkColors,
  Typography,
  Spacing,
  TouchTarget,
  BorderRadius,
};

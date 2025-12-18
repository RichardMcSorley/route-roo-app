/**
 * Design System - Neon Logistics Command Theme
 *
 * A premium dark mode design system with electric accents,
 * atmospheric gradients, and refined industrial aesthetics
 */

export const Theme = {
  // Base Colors - Deep charcoal with subtle variations
  colors: {
    // Backgrounds
    background: {
      primary: '#0A0E1A',      // Deepest background
      secondary: '#0F1419',    // Elevated surfaces
      tertiary: '#1A1F2E',     // Cards and containers
      elevated: '#252B3A',     // Hover/active states
    },

    // Accent Colors - Electric and vibrant
    accent: {
      cyan: '#00D9FF',         // Primary accent - electric cyan
      cyanGlow: '#06B6D4',     // Glow variant
      cyanDark: '#0891B2',     // Darker shade
      purple: '#A78BFA',       // Secondary accent
      purpleGlow: '#8B5CF6',   // Purple glow
    },

    // Status Colors
    status: {
      success: '#10B981',      // Emerald green
      successGlow: '#059669',
      warning: '#F59E0B',      // Amber
      warningGlow: '#D97706',
      error: '#EF4444',        // Coral red
      errorGlow: '#DC2626',
      info: '#3B82F6',         // Blue
    },

    // Convenience aliases for direct access
    success: '#10B981',
    error: '#EF4444',

    // Text Colors
    text: {
      primary: '#F8FAFC',      // Near white
      secondary: '#CBD5E1',    // Light gray
      tertiary: '#94A3B8',     // Medium gray
      muted: '#64748B',        // Muted gray
      inverse: '#0F172A',      // Dark (for light backgrounds)
    },

    // Border Colors
    border: {
      subtle: '#1E293B',
      default: '#334155',
      emphasis: '#475569',
      glow: 'rgba(0, 217, 255, 0.3)',
    },

    // Overlay Colors
    overlay: {
      dark: 'rgba(0, 0, 0, 0.75)',
      darker: 'rgba(0, 0, 0, 0.9)',
      light: 'rgba(255, 255, 255, 0.1)',
    },
  },

  // Gradients - Atmospheric backgrounds
  gradients: {
    background: 'linear-gradient(180deg, #0A0E1A 0%, #0F1419 100%)',
    card: 'linear-gradient(135deg, #1A1F2E 0%, #141925 100%)',
    cardHover: 'linear-gradient(135deg, #252B3A 0%, #1A1F2E 100%)',
    cyan: 'linear-gradient(135deg, #00D9FF 0%, #06B6D4 100%)',
    purple: 'linear-gradient(135deg, #A78BFA 0%, #8B5CF6 100%)',
    success: 'linear-gradient(135deg, #10B981 0%, #059669 100%)',
    warning: 'linear-gradient(135deg, #F59E0B 0%, #D97706 100%)',
    error: 'linear-gradient(135deg, #EF4444 0%, #DC2626 100%)',
  },

  // Shadows - Depth and glow effects
  shadows: {
    small: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.25,
      shadowRadius: 4,
      elevation: 2,
    },
    medium: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.3,
      shadowRadius: 8,
      elevation: 4,
    },
    large: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.35,
      shadowRadius: 16,
      elevation: 8,
    },
    glow: {
      shadowColor: '#00D9FF',
      shadowOffset: { width: 0, height: 0 },
      shadowOpacity: 0.6,
      shadowRadius: 12,
      elevation: 6,
    },
    glowStrong: {
      shadowColor: '#00D9FF',
      shadowOffset: { width: 0, height: 0 },
      shadowOpacity: 0.8,
      shadowRadius: 20,
      elevation: 8,
    },
  },

  // Typography
  typography: {
    // Font sizes
    fontSize: {
      xs: 11,
      sm: 13,
      base: 15,
      lg: 17,
      xl: 20,
      '2xl': 24,
      '3xl': 28,
      '4xl': 32,
      '5xl': 40,
    },

    // Font weights
    fontWeight: {
      normal: '400' as const,
      medium: '500' as const,
      semibold: '600' as const,
      bold: '700' as const,
      extrabold: '800' as const,
    },

    // Line heights
    lineHeight: {
      tight: 1.2,
      normal: 1.5,
      relaxed: 1.75,
    },

    // Letter spacing
    letterSpacing: {
      tight: -0.5,
      normal: 0,
      wide: 0.5,
      wider: 1,
      widest: 1.5,
    },
  },

  // Spacing
  spacing: {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 20,
    '2xl': 24,
    '3xl': 32,
    '4xl': 40,
    '5xl': 48,
  },

  // Border Radius
  borderRadius: {
    sm: 6,
    md: 10,
    lg: 14,
    xl: 18,
    '2xl': 24,
    full: 9999,
  },

  // Animation Timing
  animation: {
    fast: 150,
    normal: 250,
    slow: 350,
    slower: 500,
  },
};

// Helper function to create glow style
export const createGlowStyle = (color: string, intensity: number = 0.6) => ({
  shadowColor: color,
  shadowOffset: { width: 0, height: 0 },
  shadowOpacity: intensity,
  shadowRadius: 12,
  elevation: 6,
});

// Helper to create gradient background (for web - React Native needs different approach)
export const createGradientColors = (colors: string[]) => colors;

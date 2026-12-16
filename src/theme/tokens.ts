import { Platform, StyleSheet } from 'react-native';
import type { MemoColor } from '../types';

export type ThemeColors = {
  background: string;
  surface: string;
  surfaceElevated: string;
  surfaceSoft: string;
  primary: string;
  primaryStrong: string;
  primarySoft: string;
  onPrimary: string;
  text: string;
  muted: string;
  border: string;
  borderSubtle: string;
  input: string;
  tag: string;
  accentWarm: string;
  accentLavender: string;
  accentSky: string;
  success: string;
  danger: string;
  warning: string;
  shadow: string;
};

/**
 * Memoa Tonal Design System — Warm Botanical Paper (Light) & Deep Forest Velvet (Dark).
 * Relies on surface luminance layering and diffused ambient shadows instead of heavy outlines.
 */
export const lightColors: ThemeColors = {
  background: '#F4EFE6',
  surface: '#FFFFFF',
  surfaceElevated: '#FFFDF9',
  surfaceSoft: '#EAE3D5',
  primary: '#4E745E',
  primaryStrong: '#243C2E',
  primarySoft: '#DCE7DF',
  onPrimary: '#FFFFFF',
  text: '#1E3126',
  muted: '#6E7469',
  border: '#E5DEC9',
  borderSubtle: '#EFE9DC',
  input: '#EAE3D5',
  tag: '#E1ECE4',
  accentWarm: '#CE7E4D',
  accentLavender: '#826FA8',
  accentSky: '#527991',
  success: '#447A5A',
  danger: '#CF4E36',
  warning: '#CC841A',
  shadow: '#22362A',
};

export const darkColors: ThemeColors = {
  background: '#0D1511',
  surface: '#16221C',
  surfaceElevated: '#1D2D25',
  surfaceSoft: '#121C17',
  primary: '#79A68A',
  primaryStrong: '#DCEEE2',
  primarySoft: '#1E3127',
  onPrimary: '#0D1812',
  text: '#EAF1EC',
  muted: '#8DA295',
  border: '#25382E',
  borderSubtle: '#1C2C24',
  input: '#121C17',
  tag: '#1F3328',
  accentWarm: '#DF9B70',
  accentLavender: '#AE9CD4',
  accentSky: '#7DA5BF',
  success: '#85BF98',
  danger: '#EE7F66',
  warning: '#ECBA5C',
  shadow: '#000000',
};

export function memoColorTone(color: MemoColor, isDark: boolean) {
  const lightMap: Record<MemoColor, { bg: string; tint: string; swatch: string; border: string }> = {
    sage: { bg: '#FFFFFF', tint: '#E1ECE4', swatch: '#4E745E', border: 'transparent' },
    cream: { bg: '#FCF8EE', tint: '#F0E6CE', swatch: '#BFA670', border: 'transparent' },
    peach: { bg: '#FDF6F0', tint: '#F8E3D4', swatch: '#CE7E4D', border: 'transparent' },
    lavender: { bg: '#F7F4FC', tint: '#E8E0F5', swatch: '#826FA8', border: 'transparent' },
    sky: { bg: '#F3F8FB', tint: '#DCECF4', swatch: '#527991', border: 'transparent' },
    rose: { bg: '#FCF4F6', tint: '#F5DFE4', swatch: '#BE6476', border: 'transparent' },
  };
  const darkMap: Record<MemoColor, { bg: string; tint: string; swatch: string; border: string }> = {
    sage: { bg: '#16221C', tint: '#1F3328', swatch: '#79A68A', border: 'transparent' },
    cream: { bg: '#1C2018', tint: '#2D3022', swatch: '#CEB98B', border: 'transparent' },
    peach: { bg: '#211B18', tint: '#382A22', swatch: '#DF9B70', border: 'transparent' },
    lavender: { bg: '#1A1923', tint: '#2D2940', swatch: '#AE9CD4', border: 'transparent' },
    sky: { bg: '#141E24', tint: '#21333E', swatch: '#7DA5BF', border: 'transparent' },
    rose: { bg: '#21191D', tint: '#3A2730', swatch: '#D68393', border: 'transparent' },
  };
  const map = isDark ? darkMap : lightMap;
  return map[color] ?? map.sage;
}

export const cardElevation = (isDark: boolean, shadowColor: string) =>
  isDark
    ? { elevation: 0 }
    : Platform.OS === 'android'
      ? {
          elevation: 0,
          borderWidth: StyleSheet.hairlineWidth,
          borderColor: 'rgba(30, 49, 38, 0.08)',
        }
      : {
          shadowColor,
          shadowOpacity: 0.055,
          shadowRadius: 16,
          shadowOffset: { width: 0, height: 6 },
        };

export const layout = {
  horizontal: 24,
  tabBarHeight: 66,
  tabIcon: 44,
  radiusCard: 24,
  radiusPill: 20,
};

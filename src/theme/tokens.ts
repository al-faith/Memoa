export type ThemeColors = {
  background: string;
  surface: string;
  surfaceSoft: string;
  primary: string;
  primaryStrong: string;
  onPrimary: string;
  text: string;
  muted: string;
  border: string;
  input: string;
  tag: string;
  success: string;
  danger: string;
  warning: string;
  shadow: string;
};

export const lightColors: ThemeColors = {
  background: '#FFFCF7',
  surface: '#FFFFFF',
  surfaceSoft: '#F1EBE0',
  primary: '#719780',
  primaryStrong: '#395546',
  onPrimary: '#FFFFFF',
  text: '#395546',
  muted: '#8D8879',
  border: '#DED5C3',
  input: '#FFFCF7',
  tag: '#DCE7DD',
  success: '#6F947D',
  danger: '#F05C2D',
  warning: '#F3A31C',
  shadow: '#21352A',
};

export const darkColors: ThemeColors = {
  background: '#14231B',
  surface: '#1D3025',
  surfaceSoft: '#273A2E',
  primary: '#83A990',
  primaryStrong: '#E0F0E3',
  onPrimary: '#16251B',
  text: '#E5F0E7',
  muted: '#B2C1B4',
  border: '#486151',
  input: '#20352A',
  tag: '#365143',
  success: '#9BC5A5',
  danger: '#FF8C68',
  warning: '#F8C56A',
  shadow: '#000000',
};

export const layout = {
  horizontal: 31,
  tabBarHeight: 67,
  tabIcon: 42,
  radiusCard: 30,
  radiusPill: 24,
};

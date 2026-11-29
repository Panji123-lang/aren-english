export type ThemeMode = 'day' | 'night';

export interface ArenPalette {
  bg: string;
  card: string;
  cardAlt: string;
  border: string;
  text: string;
  subtext: string;
  dockBg: string;
  dockBorder: string;
  inputBg: string;
  primary: string;
  primaryDark: string;
  sky: string;
  orange: string;
  emerald: string;
  pink: string;
  rose: string;
  amber: string;
}

export const DAY_PALETTE: ArenPalette = {
  bg: '#FFF8F0',
  card: '#FFFFFF',
  cardAlt: '#FEF3C7',
  border: '#FDE68A',
  text: '#2B2533',
  subtext: '#655E70',
  dockBg: '#FFFFFF',
  dockBorder: '#FDE68A',
  inputBg: '#FFFBEB',
  primary: '#7C3AED',
  primaryDark: '#5B21B6',
  sky: '#0EA5E9',
  orange: '#F97316',
  emerald: '#10B981',
  pink: '#EC4899',
  rose: '#F43F5E',
  amber: '#F59E0B',
};

export const NIGHT_PALETTE: ArenPalette = {
  bg: '#0F0F23',
  card: '#1B1936',
  cardAlt: '#231F46',
  border: '#3730A3',
  text: '#F8FAFC',
  subtext: '#A5B4FC',
  dockBg: '#1B1936',
  dockBorder: '#6D28D9',
  inputBg: '#0F172A',
  primary: '#8B5CF6',
  primaryDark: '#6D28D9',
  sky: '#38BDF8',
  orange: '#FB923C',
  emerald: '#34D399',
  pink: '#F472B6',
  rose: '#FB7185',
  amber: '#FBBF24',
};

export function getPalette(mode: ThemeMode): ArenPalette {
  return mode === 'night' ? NIGHT_PALETTE : DAY_PALETTE;
}

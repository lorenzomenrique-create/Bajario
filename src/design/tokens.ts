export const palette = {
  atlantic: '#102E39', tidal: '#086F78', foam: '#D4EAE5', sand: '#D5A05A',
  mist: '#F5F8F7', ink: '#0C1A22', muted: '#52666F', white: '#FFFFFF',
  qualityControlText: '#102E39',
  qualityPastel: { perfecta: '#BDE5D0', buena: '#D7EEDB', moderada: '#F5E7BD', mala: '#F5D6BD', no_funciona: '#F0C9CC' },
  quality: { perfecta: '#1E9E63', buena: '#58B77A', moderada: '#D9A441', mala: '#D67A36', no_funciona: '#C94C4C' },
} as const;
export const themes = {
  light: { background: palette.mist, surface: palette.white, text: palette.atlantic, secondaryText: palette.muted, action: palette.tidal, actionText: palette.white, border: '#DDE6E4', soft: palette.foam, danger: '#A72F2F' },
  dark: { background: palette.ink, surface: palette.atlantic, text: palette.mist, secondaryText: '#C5D8D5', action: '#78D9CF', actionText: palette.ink, border: '#34515B', soft: '#183E46', danger: '#FFAAAA' },
};
export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };
export const radius = { input: 12, button: 14, card: 16, pill: 999 };
export type ThemePreference = 'light' | 'dark' | 'system';

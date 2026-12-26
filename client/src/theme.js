import { Platform } from 'react-native';

export const c = {
  bg: '#0F1012',
  side: '#15161A',
  card: '#1A1C20',
  raised: '#24272C',
  border: '#2E3238',
  strong: '#3F444C',
  text: '#F4F4F5',
  muted: '#A1A1AA',
  faint: '#8B8B94',
  lime: '#D4F25A',
  onLime: '#15170F',
  error: '#FF9B8A',
  limeSoft: '#23281A', // a done set, or anything highlighted
};

// Mixes two colours: mix('#fff', '#000', 0.2) is mostly black
export const mix = (a, b, amount) => {
  const part = (hex, i) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16);
  return `#${[0, 1, 2].map((i) => Math.round(part(a, i) * amount + part(b, i) * (1 - amount)).toString(16).padStart(2, '0')).join('')}`;
};

// A gradient, written like in CSS. The last colour is used where gradients aren't supported.
export const gradient = (css, fallback) => ({
  backgroundColor: fallback,
  ...(Platform.OS === 'web' ? { backgroundImage: css } : { experimental_backgroundImage: css }),
});

// Raised surfaces: lighter at the top, with a thin highlight along the edge
export const surface = { ...gradient('linear-gradient(180deg, #212429, #191B1F)', '#1C1F23'), boxShadow: 'inset 0px 1px 0px rgba(255,255,255,0.07)' };

// Each kind of workout gets its own colour
export const accentFor = (name = '') => {
  if (/push|chest|upper/i.test(name)) return '#D4F25A';
  if (/pull|back/i.test(name)) return '#7CC7FF';
  if (/leg|lower|squat/i.test(name)) return '#FFB05C';
  return '#C4A5FF';
};

// Small boxes for one number, lightly tinted
export const tint = (accent) => ({ gap: 1, paddingVertical: 10, paddingHorizontal: 12, borderRadius: 13,
  ...gradient(`linear-gradient(160deg, ${mix(accent, c.raised, 0.15)}, ${c.raised} 70%)`, c.raised) });

// The tab you're on
export const tabOn = mix(c.lime, '#202328', 0.15);

// Exercises use the same colours, by category
export const categoryAccent = (category) => ({ Push: '#D4F25A', Pull: '#7CC7FF', Legs: '#FFB05C' })[category] ?? '#C4A5FF';

export const font = {
  400: 'Inter_400Regular',
  500: 'Inter_500Medium',
  600: 'Inter_600SemiBold',
  d600: 'SpaceGrotesk_600SemiBold',
  d700: 'SpaceGrotesk_700Bold',
};

// Screens at least this wide get the sidebar layout
export const WIDE = 860;

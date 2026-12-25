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
  limeLine: '#4A5628',
};

// Each kind of workout gets its own colour
export const accentFor = (name = '') => {
  if (/push|chest|upper/i.test(name)) return '#D4F25A';
  if (/pull|back/i.test(name)) return '#7CC7FF';
  if (/leg|lower|squat/i.test(name)) return '#FFB05C';
  return '#C4A5FF';
};

export const font = {
  400: 'Inter_400Regular',
  500: 'Inter_500Medium',
  600: 'Inter_600SemiBold',
  d600: 'SpaceGrotesk_600SemiBold',
  d700: 'SpaceGrotesk_700Bold',
};

// Screens at least this wide get the sidebar layout
export const WIDE = 860;

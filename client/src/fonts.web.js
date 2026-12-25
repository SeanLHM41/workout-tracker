// Much smaller copies of the same fonts, with only Latin letters, so the site loads faster.
// Other alphabets use the device's own font.
import Inter_400Regular from '@fontsource/inter/files/inter-latin-400-normal.woff2';
import Inter_500Medium from '@fontsource/inter/files/inter-latin-500-normal.woff2';
import Inter_600SemiBold from '@fontsource/inter/files/inter-latin-600-normal.woff2';
import SpaceGrotesk_600SemiBold from '@fontsource/space-grotesk/files/space-grotesk-latin-600-normal.woff2';
import SpaceGrotesk_700Bold from '@fontsource/space-grotesk/files/space-grotesk-latin-700-normal.woff2';

export const fonts = { Inter_400Regular, Inter_500Medium, Inter_600SemiBold, SpaceGrotesk_600SemiBold, SpaceGrotesk_700Bold };
// Browsers can show the page and load data while the fonts are still arriving
export const waitForFonts = false;

export type ThemeMode = 'dark' | 'light';
export type ColorVariant = 'mint' | 'cyber' | 'solar' | 'royal';

export interface ColorVariantConfig {
  id: ColorVariant;
  name: string;
  tagline: string;
  code: string;
  swatchA: string;
  swatchB: string;
  swatchC: string;
  primaryHex: string;
  secondaryHex: string;
  tertiaryHex: string;
  lightPrimaryHex: string;
}

export const COLOR_VARIANTS: Record<ColorVariant, ColorVariantConfig> = {
  mint: {
    id: 'mint',
    name: 'Byotōne Mint',
    tagline: 'Somatic Mint · Warm Ivory · Obsidian',
    code: 'ALPHA · 8.0 HZ',
    swatchA: '#98f5c7',
    swatchB: '#34d399',
    swatchC: '#e8e5dc',
    primaryHex: '#98f5c7',
    secondaryHex: '#34d399',
    tertiaryHex: '#e8e5dc',
    lightPrimaryHex: '#059669',
  },
  cyber: {
    id: 'cyber',
    name: 'Glacier Cyan',
    tagline: 'Ice Cyan · Cobalt · Silver',
    code: 'BETA · 14.0 HZ',
    swatchA: '#7dd3fc',
    swatchB: '#818cf8',
    swatchC: '#e2e8f0',
    primaryHex: '#7dd3fc',
    secondaryHex: '#818cf8',
    tertiaryHex: '#e2e8f0',
    lightPrimaryHex: '#0284c7',
  },
  solar: {
    id: 'solar',
    name: 'Solar Amber',
    tagline: 'Warm Amber · Coral · Cream',
    code: 'THETA · 6.5 HZ',
    swatchA: '#fcd34d',
    swatchB: '#fb7185',
    swatchC: '#fef3c7',
    primaryHex: '#fcd34d',
    secondaryHex: '#fb7185',
    tertiaryHex: '#fef3c7',
    lightPrimaryHex: '#d97706',
  },
  royal: {
    id: 'royal',
    name: 'Velvet Orchid',
    tagline: 'Orchid · Violet · Mist',
    code: 'GAMMA · 40 HZ',
    swatchA: '#f0abfc',
    swatchB: '#a78bfa',
    swatchC: '#e0e7ff',
    primaryHex: '#f0abfc',
    secondaryHex: '#a78bfa',
    tertiaryHex: '#e0e7ff',
    lightPrimaryHex: '#9333ea',
  },
};

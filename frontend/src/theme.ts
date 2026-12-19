export type ThemeMode = 'dark' | 'light';
export type ColorVariant = 'cyber' | 'aurora' | 'solar' | 'royal';

export interface ColorVariantConfig {
  id: ColorVariant;
  name: string;
  tagline: string;
  swatchA: string;
  swatchB: string;
  swatchC: string;
  primaryHex: string;
  secondaryHex: string;
  tertiaryHex: string;
}

export const COLOR_VARIANTS: Record<ColorVariant, ColorVariantConfig> = {
  cyber: {
    id: 'cyber',
    name: 'Cyber Electric',
    tagline: 'Neon Cyan · Cobalt · Emerald',
    swatchA: '#22d3ee',
    swatchB: '#6366f1',
    swatchC: '#10b981',
    primaryHex: '#22d3ee',
    secondaryHex: '#6366f1',
    tertiaryHex: '#10b981',
  },
  aurora: {
    id: 'aurora',
    name: 'Aurora Borealis',
    tagline: 'Mint · Teal · Electric Violet',
    swatchA: '#2dd4bf',
    swatchB: '#34d399',
    swatchC: '#a855f7',
    primaryHex: '#2dd4bf',
    secondaryHex: '#a855f7',
    tertiaryHex: '#34d399',
  },
  solar: {
    id: 'solar',
    name: 'Solar Prism',
    tagline: 'Amber Gold · Coral · Crimson',
    swatchA: '#f59e0b',
    swatchB: '#fb7185',
    swatchC: '#f97316',
    primaryHex: '#f59e0b',
    secondaryHex: '#f43f5e',
    tertiaryHex: '#fb923c',
  },
  royal: {
    id: 'royal',
    name: 'Royal Nebula',
    tagline: 'Fuchsia · Violet · Sky',
    swatchA: '#e879f9',
    swatchB: '#8b5cf6',
    swatchC: '#38bdf8',
    primaryHex: '#e879f9',
    secondaryHex: '#8b5cf6',
    tertiaryHex: '#38bdf8',
  },
};

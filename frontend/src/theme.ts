export type ThemeMode = 'dark' | 'light';
export type ColorVariant = 'cyber' | 'aurora' | 'solar' | 'royal';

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
}

export const COLOR_VARIANTS: Record<ColorVariant, ColorVariantConfig> = {
  cyber: {
    id: 'cyber',
    name: 'Glacier Mist',
    tagline: 'Ice Cyan · Slate Indigo · Sage',
    code: '01·GLACIER',
    swatchA: '#38bdf8',
    swatchB: '#818cf8',
    swatchC: '#34d399',
    primaryHex: '#38bdf8',
    secondaryHex: '#818cf8',
    tertiaryHex: '#34d399',
  },
  aurora: {
    id: 'aurora',
    name: 'Somatic Sage',
    tagline: 'Eucalyptus · Seafoam · Dusk Plum',
    code: '02·SAGE',
    swatchA: '#2dd4bf',
    swatchB: '#a78bfa',
    swatchC: '#6ee7b7',
    primaryHex: '#2dd4bf',
    secondaryHex: '#a78bfa',
    tertiaryHex: '#6ee7b7',
  },
  solar: {
    id: 'solar',
    name: 'Warm Amber',
    tagline: 'Saffron · Terracotta · Rose',
    code: '03·AMBER',
    swatchA: '#f59e0b',
    swatchB: '#f43f5e',
    swatchC: '#fb923c',
    primaryHex: '#f59e0b',
    secondaryHex: '#f43f5e',
    tertiaryHex: '#fb923c',
  },
  royal: {
    id: 'royal',
    name: 'Velvet Dusk',
    tagline: 'Orchid · Iris · Mist Blue',
    code: '04·DUSK',
    swatchA: '#e879f9',
    swatchB: '#7c3aed',
    swatchC: '#38bdf8',
    primaryHex: '#e879f9',
    secondaryHex: '#7c3aed',
    tertiaryHex: '#38bdf8',
  },
};

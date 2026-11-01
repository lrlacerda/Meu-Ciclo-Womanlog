import type { Palette } from './storage';

export const PALETTE_INFO: { id: Palette; label: string; c1: string; c2: string }[] = [
  { id: 'rose', label: 'Framboesa', c1: '#d6336c', c2: '#f06595' },
  { id: 'lilac', label: 'Lavanda', c1: '#7048e8', c2: '#9775fa' },
  { id: 'mint', label: 'Menta', c1: '#0b8a66', c2: '#38d9a9' },
  { id: 'ocean', label: 'Oceano', c1: '#1971c2', c2: '#4dabf7' },
  { id: 'sunset', label: 'Pôr do sol', c1: '#d9480f', c2: '#ff922b' },
];

export const paletteColor = (id: Palette) => PALETTE_INFO.find((p) => p.id === id)!.c1;

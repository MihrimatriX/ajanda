/**
 * Kartvizitin ölçüsü, hazır renkleri ve yazı hesapları. Çizim `card-faces.tsx`tedir; ayrı dosya
 * olmasının nedeni Fast Refresh: bileşen dosyası bileşenden başka bir şey dışa açmaz.
 */
import type { BusinessCard } from '@/db/schema';
import { contrast } from '@/lib/color';

/** Yaygın kartvizit ölçüsü, milimetre. Banka kartına (85,6 × 54) çok yakındır, cüzdana sığar. */
export const CARD = { width: 85, height: 55 } as const;

export const patterns = [
  { value: 'plain', label: 'Düz' },
  { value: 'gradient', label: 'Geçiş' },
  { value: 'stripes', label: 'Çizgi' },
  { value: 'dots', label: 'Nokta' },
  { value: 'grid', label: 'Kareli' },
] as const satisfies readonly { value: BusinessCard['pattern']; label: string }[];

/**
 * Hazır renkler; hepsinin üstünde yazı en az 4,5:1 karşıtlıkla okunur (`career.test.ts` denetler).
 */
export const pairs: readonly { name: string; from: string; to: string }[] = [
  { name: 'Çam', from: '#1d4d3f', to: '#0d2a22' },
  { name: 'Gece', from: '#1f3a68', to: '#101d38' },
  { name: 'Vişne', from: '#7a1f35', to: '#46101f' },
  { name: 'Bal', from: '#f2c14e', to: '#e59a2f' },
  { name: 'Kâğıt', from: '#f4f1ea', to: '#dcd5c6' },
  { name: 'Deniz', from: '#0f6e78', to: '#0a3f52' },
];

/** Geçişin iki ucunda da en okunur kalan yazı rengi ve oradaki en düşük karşıtlık. */
export function textOn({ pattern, from, to }: Pick<BusinessCard, 'pattern' | 'from' | 'to'>): {
  color: string;
  contrast: number;
} {
  const backgrounds = pattern === 'plain' ? [from] : [from, to];
  const worst = (color: string) =>
    Math.min(...backgrounds.map((background) => contrast(color, background)));
  const [light, dark] = [worst('#ffffff'), worst('#14181a')];
  return light >= dark
    ? { color: '#ffffff', contrast: light }
    : { color: '#14181a', contrast: dark };
}

/**
 * SVG'de satır kırma yok: uzun yazı, sığacağı boya iner. Yazı ölçülmez, genişliği tahmin edilir:
 * harf sayısı * boy * `narrow`. `narrow`, ortalama harf genişliğinin yazı boyuna oranıdır.
 */
export const fitSize = (text: string, size: number, width: number, narrow = 0.52): number =>
  Math.min(size, width / Math.max(1, text.length * narrow));

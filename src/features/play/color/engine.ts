/**
 * Renk oyununun soruları. Önce birbirine benzeyen bir renk takımı üretilir, doğru renk sonra
 * içinden seçilir. Yanlışlar doğrunun çevresine dizilseydi doğru renk hep ortada kalır, kodu
 * okumayan biri de onu bulurdu.
 */
import type { Rgb } from '@/lib/color';
import { randomInt } from '@/lib/random';
import { distance, oklabToRgb, type Lab } from './oklab';

type Int = (max: number) => number;

export type Level = 'easy' | 'medium' | 'hard';

/** `near` ve `far`: aynı sorudaki herhangi iki rengin OKLab uzaklığı bu ikisinin arasındadır. */
export const levels = {
  easy: { label: 'Kolay', about: 'Üç seçenek, uzak renkler.', options: 3, near: 0.2, far: 0.5 },
  medium: { label: 'Orta', about: 'Altı seçenek.', options: 6, near: 0.12, far: 0.32 },
  hard: { label: 'Zor', about: 'Altı seçenek, yakın renkler.', options: 6, near: 0.06, far: 0.16 },
} as const satisfies Record<
  Level,
  { label: string; about: string; options: number; near: number; far: number }
>;

export const QUESTION_COUNT = 10;

export interface Question {
  options: readonly Rgb[];
  /** Doğru rengin `options` içindeki sırası. */
  answer: number;
}

/** 0 ile 1 arası, bin adımda. */
const fraction = (int: Int): number => int(1001) / 1000;
const between = (min: number, max: number, int: Int): number => min + (max - min) * fraction(int);

/** OKLCH'te parlaklığı, canlılığı ve tonu rastgele; ekranın gösteremediği renkse `null`. */
function randomColor(int: Int): Lab | null {
  const chroma = between(0.03, 0.25, int);
  const hue = 2 * Math.PI * fraction(int);
  const lab: Lab = [between(0.35, 0.85, int), chroma * Math.cos(hue), chroma * Math.sin(hue)];
  return oklabToRgb(lab) && lab;
}

/** `from`dan `near` ile `far` arası uzaklıkta, yönü rastgele bir renk. */
function neighbour(from: Lab, near: number, far: number, int: Int): Rgb | null {
  // Kürede eşit dağılan yön: yükseklik ve açı.
  const height = between(-1, 1, int);
  const angle = 2 * Math.PI * fraction(int);
  const flat = Math.sqrt(1 - height * height);
  const length = between(near, far, int);
  return oklabToRgb([
    from[0] + length * height,
    from[1] + length * flat * Math.cos(angle),
    from[2] + length * flat * Math.sin(angle),
  ]);
}

/** Bir takım için denenecek renk sayısı; tutmazsa başka bir renkten baştan başlanır. */
const TRIES = 120;

/** Birbirine `near` ile `far` arası uzaklıkta renkler; tamamlanamazsa `null`. */
function family({ options, near, far }: (typeof levels)[Level], int: Int): Rgb[] | null {
  const start = randomColor(int);
  const first = start && oklabToRgb(start);
  if (!start || !first) return null;
  const colors = [first];
  for (let i = 0; i < TRIES && colors.length < options; i += 1) {
    const color = neighbour(start, near, far, int);
    // Uzaklık, ekrana yazılacak yuvarlanmış renkte yeniden ölçülür.
    if (color && colors.every((old) => within(distance(old, color), near, far))) colors.push(color);
  }
  return colors.length === options ? colors : null;
}

const within = (value: number, min: number, max: number): boolean => value >= min && value <= max;

export function makeQuestion(level: Level, int: Int = randomInt): Question {
  for (;;) {
    const options = family(levels[level], int);
    // İlk renk ötekilerin çıkış noktasıdır; doğruyu rastgele seçmek onun hep doğru olmasını önler.
    if (options) return { options, answer: int(options.length) };
  }
}

export const makeGame = (level: Level, int: Int = randomInt): Question[] =>
  Array.from({ length: QUESTION_COUNT }, () => makeQuestion(level, int));

export type Format = 'hex' | 'rgb';

/** Ekranda yazan kod: `#D45722` ya da `212, 87, 34`. */
export const codeOf = (rgb: Rgb, format: Format): string =>
  format === 'rgb'
    ? rgb.join(', ')
    : `#${rgb.map((channel) => channel.toString(16).padStart(2, '0').toUpperCase()).join('')}`;

export const cssOf = (rgb: Rgb): string => `rgb(${rgb.join(', ')})`;

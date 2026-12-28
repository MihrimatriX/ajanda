/**
 * Davulun kuralları: sesler, on altı adımlık kalıp, hazır ritimler ve adımların saniyeye yerleşmesi.
 * React ve ses bilmez; zaman dışarıdan sayı olarak gelir, bu yüzden dizicinin zamanlaması testte
 * hoparlör olmadan sınanır.
 */
import type { Documents } from '@/db/schema';

export const STEPS = 16;
export const MIN_BPM = 60;
export const MAX_BPM = 180;

/** Pedlerin ve satırların sırası; pedin tuşu da bu sıradaki rakamdır (1-8). */
export const voices = [
  { id: 'kick', name: 'Bas davul' },
  { id: 'snare', name: 'Trampet' },
  { id: 'hat', name: 'Kapalı zil' },
  { id: 'openHat', name: 'Açık zil' },
  { id: 'lowTom', name: 'Kalın tom' },
  { id: 'highTom', name: 'İnce tom' },
  { id: 'clap', name: 'El çırpma' },
  { id: 'crash', name: 'Büyük zil' },
] as const;
export type VoiceId = (typeof voices)[number]['id'];

export type Pattern = Documents['drums'];
type Steps = Pattern['steps'];

/** Bir sesin satırı, hep on altı adım: hiç dokunulmamış ses kayıtta yoktur. */
export const rowOf = (steps: Steps, voice: VoiceId): boolean[] =>
  Array.from({ length: STEPS }, (_, step) => steps[voice]?.[step] ?? false);

export const toggleStep = (pattern: Pattern, voice: VoiceId, step: number): Pattern => ({
  ...pattern,
  steps: {
    ...pattern.steps,
    [voice]: rowOf(pattern.steps, voice).map((on, i) => (i === step ? !on : on)),
  },
});

export const isEmpty = (steps: Steps): boolean =>
  voices.every(({ id }) => !rowOf(steps, id).includes(true));

const sameSteps = (a: Steps, b: Steps): boolean =>
  voices.every(({ id }) => String(rowOf(a, id)) === String(rowOf(b, id)));

export interface Preset extends Pattern {
  name: string;
}

/** `x` vurur, nokta susar; boşluk yalnız dörtlükleri ayırır. */
const row = (text: string): boolean[] => [...text.replaceAll(' ', '')].map((c) => c === 'x');

export const presets: readonly Preset[] = [
  {
    name: 'Düz ritim',
    bpm: 92,
    steps: {
      kick: row('x... ..x. x... ....'),
      snare: row('.... x... .... x...'),
      hat: row('x.x. x.x. x.x. x.x.'),
    },
  },
  {
    name: 'Her vuruşta bas',
    bpm: 122,
    steps: {
      kick: row('x... x... x... x...'),
      openHat: row('..x. ..x. ..x. ..x.'),
      clap: row('.... x... .... x...'),
    },
  },
  {
    name: 'Yavaş ve boşluklu',
    bpm: 72,
    steps: {
      kick: row('x..x .... ..x. ....'),
      snare: row('.... .... x... ...x'),
      hat: row('x.xx x.x. x.x. xxx.'),
    },
  },
  {
    name: 'Tomlu yürüyüş',
    bpm: 108,
    steps: {
      kick: row('x... .... x... ....'),
      snare: row('..x. x.xx ..x. ....'),
      lowTom: row('.... .... .... ..xx'),
      highTom: row('.... .... .... xx..'),
      crash: row('x... .... .... ....'),
    },
  },
];

/** Kalıp hangi hazır ritim; hiçbiri değilse `undefined`. Tempoyu değiştirmek ritmi değiştirmez. */
export const presetOf = (steps: Steps): Preset | undefined =>
  presets.find((preset) => sameSteps(preset.steps, steps));

/** Bir adım on altılık notadır, dörtlük vuruşun dörtte biri. */
export const stepSeconds = (bpm: number): number => 60 / bpm / 4;

export interface Beat {
  step: number;
  /** Ses saatine göre saniye. */
  time: number;
}

/**
 * Adımların ne kadar önceden planlandığı, saniye. Zamanlayıcı sık çalışır (use-sequencer.ts) ama
 * gecikebilir; pay, gecikmeyi kulağa duyurmadan yutar. Büyüdükçe değişiklikler geç duyulur.
 */
export const LOOKAHEAD = 0.12;

/**
 * Şimdi planlanacak adımlar ve sıradaki. Tarayıcı takılıp paydan uzun durursa kaçan adımlar üst üste
 * çalınmaz, atlanır; ritim yerinde sürer.
 */
export function plan(next: Beat, now: number, bpm: number): { due: Beat[]; next: Beat } {
  const due: Beat[] = [];
  let { step, time } = next;
  while (time < now + LOOKAHEAD) {
    if (time >= now) due.push({ step, time });
    step = (step + 1) % STEPS;
    time += stepSeconds(bpm);
  }
  return { due, next: { step, time } };
}

/** Planlanmış adımlardan zamanı gelenler; ekrandaki işaret sonuncusundadır. */
export function reached(
  queue: readonly Beat[],
  now: number,
): { step: number | null; rest: Beat[] } {
  const passed = queue.filter(({ time }) => time <= now);
  return { step: passed.at(-1)?.step ?? null, rest: queue.filter(({ time }) => time > now) };
}

export interface Cell {
  /** `voices` içindeki sıra. */
  voice: number;
  step: number;
}

/** Ok tuşlarıyla gidilen hücre; kenarda kalır, başka tuşta `null`. */
export function moveCell({ voice, step }: Cell, key: string): Cell | null {
  switch (key) {
    case 'ArrowLeft':
      return { voice, step: Math.max(0, step - 1) };
    case 'ArrowRight':
      return { voice, step: Math.min(STEPS - 1, step + 1) };
    case 'ArrowUp':
      return { voice: Math.max(0, voice - 1), step };
    case 'ArrowDown':
      return { voice: Math.min(voices.length - 1, voice + 1), step };
    case 'Home':
      return { voice, step: 0 };
    case 'End':
      return { voice, step: STEPS - 1 };
    default:
      return null;
  }
}

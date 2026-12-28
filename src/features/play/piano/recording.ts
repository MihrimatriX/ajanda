/**
 * Piyano kaydının kuralları: basılan ve bırakılan tuşlardan nota listesi, listeden çalma sırası. Saat
 * dışarıdan verilir (saniye); ses ve React burada yoktur.
 *
 * Süre kayıt düğmesiyle değil ilk notayla başlar: düğmeden klavyeye geçerken doğan sessizlik kayda
 * girmez.
 */
import type { Documents } from '@/db/schema';
import { noteId, parseNote } from './notes';

export type Notes = Documents['piano']['notes'];

/** En uzun kayıt, saniye. Kayıt tek belgedir ve her yedekte taşınır, sınırsız büyümemeli. */
export const MAX_SECONDS = 120;

export interface Take {
  /** İlk notanın anı; henüz çalınmadıysa `null`. */
  startedAt: number | null;
  /** Basılı tuşlar. `source` parmağı ya da klavye tuşunu ayırır; aynı nota iki yerden basılabilir. */
  open: readonly { source: string; midi: number; at: number }[];
  notes: Notes;
}

export const newTake: Take = { startedAt: null, open: [], notes: [] };

/** Milisaniyeye yuvarlar; yedekte on beş ondalık taşınmasın. */
const round = (seconds: number) => Math.round(seconds * 1000) / 1000;

export function noteOn(take: Take, source: string, midi: number, now: number): Take {
  const startedAt = take.startedAt ?? now;
  return { ...take, startedAt, open: [...take.open, { source, midi, at: now - startedAt }] };
}

export function noteOff(take: Take, source: string, now: number): Take {
  const { startedAt } = take;
  if (startedAt === null) return take;
  const closed = take.open
    .filter((press) => press.source === source)
    .map(({ midi, at }) => ({
      note: noteId(midi),
      at: round(at),
      length: round(now - startedAt - at),
    }));
  return {
    ...take,
    open: take.open.filter((press) => press.source !== source),
    notes: [...take.notes, ...closed],
  };
}

export const elapsed = ({ startedAt }: Take, now: number): number =>
  startedAt === null ? 0 : now - startedAt;

/** Kaydı kapatır: basılı kalanlar şimdi bırakılmış sayılır, sınırı aşan kısım kesilir. */
export function finish(take: Take, now: number): Notes {
  const sources = new Set(take.open.map(({ source }) => source));
  const end = Math.min(now, (take.startedAt ?? now) + MAX_SECONDS);
  let result = take;
  for (const source of sources) result = noteOff(result, source, end);
  return result.notes.filter(({ at }) => at < MAX_SECONDS).toSorted((a, b) => a.at - b.at);
}

export const durationOf = (notes: readonly Pick<Tone, 'at' | 'length'>[]): number =>
  notes.reduce((end, { at, length }) => Math.max(end, at + length), 0);

export interface Tone {
  midi: number;
  at: number;
  length: number;
}

/** Çalınabilir notalar; tanınmayan ad (elle değiştirilmiş yedek) atlanır. */
export const tonesOf = (notes: Notes): Tone[] =>
  notes.flatMap(({ note, at, length }) => {
    const midi = parseNote(note);
    return midi === null ? [] : [{ midi, at, length }];
  });

/** Başlangıcı `from` ile `to` arasında olanlar; `to` dahil değildir, art arda aralıklar çakışmaz. */
export const startingIn = (tones: readonly Tone[], from: number, to: number): Tone[] =>
  tones.filter(({ at }) => at >= from && at < to);

/** O anda duyulan notalar. */
export const soundingAt = (tones: readonly Tone[], now: number): number[] =>
  tones.filter(({ at, length }) => at <= now && now < at + length).map(({ midi }) => midi);

/** “1:05” */
export const formatClock = (seconds: number): string =>
  `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

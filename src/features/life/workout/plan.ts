/**
 * Antrenmanın hesapları: programdan setleri çıkarmak, geçen seferki kiloyu bulmak, geçmişi okumak.
 *
 * Aynı hareket iki programda ayrı kimlik taşır; kullanıcı için ise tek harekettir. Bu yüzden geçmişe
 * kimlikle değil adla bakılır. Adı değiştirilen hareketin eski kilosu da bulunsun diye, sıradaki
 * setler hazırlanırken kimliği tutanlar da sayılır.
 */
import type { Exercise, Program, Workout, WorkoutSet } from '@/db/schema';
import type { DayKey } from '@/lib/dates';
import { formatNumber } from '@/lib/numbers';
import { fold } from '@/lib/text';

const sameName = (a: string, b: string) => fold(a.trim()) === fold(b.trim());
const newestFirst = (workouts: readonly Workout[]) =>
  workouts.toSorted((a, b) => b.startedAt - a.startedAt);

/** Adı yazılmış hareketler; boş satırla antrenman başlamaz. */
export const readyExercises = (program: Program): Exercise[] =>
  program.exercises.filter(({ name }) => name.trim());

/** Hareketin en son yapıldığı antrenmandaki bitmiş setleri; hiç yapılmadıysa boş. */
export function lastSets(
  history: readonly Workout[],
  { id, name }: Pick<Exercise, 'id' | 'name'>,
): WorkoutSet[] {
  for (const { sets } of newestFirst(history)) {
    const done = sets.filter(
      (set) => set.done && (set.exerciseId === id || sameName(set.exercise, name)),
    );
    if (done.length > 0) return done;
  }
  return [];
}

/**
 * Yeni antrenmanın setleri. Tekrar programdan, kilo geçen seferki aynı sıradaki setten gelir;
 * bu kez daha çok set varsa fazlası sonuncunun kilosunu alır.
 */
export function plannedSets(
  program: Program,
  history: readonly Workout[],
  id: () => string,
): WorkoutSet[] {
  return readyExercises(program).flatMap((exercise) => {
    const last = lastSets(history, exercise);
    return Array.from({ length: exercise.sets }, (_, index) => ({
      id: id(),
      exerciseId: exercise.id,
      exercise: exercise.name.trim(),
      weight: (last[index] ?? last.at(-1))?.weight ?? null,
      reps: exercise.reps,
      done: false,
    }));
  });
}

export interface ExerciseGroup {
  id: string;
  name: string;
  sets: WorkoutSet[];
}

/** Setler tek listede durur; ekranda harekete göre bölünür, sıra korunur. */
export function groupSets(sets: readonly WorkoutSet[]): ExerciseGroup[] {
  return [...Map.groupBy(sets, ({ exerciseId }) => exerciseId)].map(([id, group]) => ({
    id,
    name: group[0]?.exercise ?? '',
    sets: group,
  }));
}

export const doneCount = (sets: readonly WorkoutSet[]): number =>
  sets.filter(({ done }) => done).length;

/** Yarım kalan antrenmana dönünce açılacak hareket: bitmemiş seti olan ilki, yoksa sonuncusu. */
export const firstUnfinished = (groups: readonly ExerciseGroup[]): ExerciseGroup | undefined =>
  groups.find(({ sets }) => doneCount(sets) < sets.length) ?? groups.at(-1);

/**
 * Bir setin kilosu değişince aynı değişikliği alacak setler: aynı hareketin sonraki, daha
 * yapılmamış ve eski kiloyu taşıyan setleri. Kademeli yazılmış kilolar (60, 70, 80) böylece
 * bozulmaz.
 */
export function setsToFollow(
  sets: readonly WorkoutSet[],
  id: string,
  from: number | null,
): string[] {
  const index = sets.findIndex((set) => set.id === id);
  const exerciseId = sets[index]?.exerciseId;
  return sets
    .slice(index + 1)
    .filter((set) => set.exerciseId === exerciseId && !set.done && set.weight === from)
    .map((set) => set.id);
}

/** “60 kg × 8” ya da ağırlıksızsa “12 tekrar”. */
export const setText = ({ weight, reps }: Pick<WorkoutSet, 'weight' | 'reps'>): string =>
  weight === null ? `${reps} tekrar` : `${formatNumber(weight)} kg × ${reps}`;

/**
 * Dakika. Bitirmeyi unutup ertesi gün basan birinde “26 saat” yazmasın: beş saatten uzunu
 * antrenmanın süresi değildir, gösterilmez.
 */
export function durationMinutes({ startedAt, finishedAt }: Workout): number | null {
  if (finishedAt === null) return null;
  const minutes = Math.round((finishedAt - startedAt) / 60_000);
  return minutes >= 1 && minutes <= 300 ? minutes : null;
}

/** Yapılmış hareketlerin adları, en son yapılan önce. */
export function exerciseNames(history: readonly Workout[]): string[] {
  const names = new Map<string, string>();
  for (const { sets } of newestFirst(history))
    for (const { exercise, done } of sets) {
      const key = fold(exercise.trim());
      if (done && !names.has(key)) names.set(key, exercise);
    }
  return [...names.values()];
}

export interface Progress {
  /** Hiç kilo yazılmadıysa grafik en çok tekrarı gösterir; boş grafik bir şey söylemez. */
  measure: 'weight' | 'reps';
  points: { day: DayKey; value: number }[];
}

/** Hareketin gün gün en ağır seti, eskiden yeniye. Aynı gündeki iki antrenman tek noktadır. */
export function progressOf(history: readonly Workout[], name: string): Progress {
  const done = history.flatMap(({ day, sets }) =>
    sets.filter((set) => set.done && sameName(set.exercise, name)).map((set) => ({ day, set })),
  );
  const weighted = done.filter(({ set }) => set.weight !== null && set.weight > 0);
  const measure = weighted.length > 0 ? 'weight' : 'reps';
  const best = new Map<DayKey, number>();
  for (const { day, set } of measure === 'weight' ? weighted : done) {
    const value = measure === 'weight' ? (set.weight ?? 0) : set.reps;
    best.set(day, Math.max(best.get(day) ?? 0, value));
  }
  return {
    measure,
    points: [...best]
      .map(([day, value]) => ({ day, value }))
      .toSorted((a, b) => a.day.localeCompare(b.day)),
  };
}

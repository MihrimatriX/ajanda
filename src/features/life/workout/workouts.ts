/**
 * Antrenmanın veri katmanı: `programs` ve `workouts` tabloları.
 *
 * Süren antrenman ayrı bir yerde tutulmaz, `finishedAt`i boş olan kayıttır. Her dokunuş hemen
 * yazılır; sayfa yenilense, telefon kapansa da kalınan setten sürer.
 */
import { useSuspendingLiveQuery } from 'dexie-react-hooks';
import { db } from '@/db/db';
import type { Program, Workout, WorkoutSet } from '@/db/schema';
import type { DayKey } from '@/lib/dates';
import { byOrder, nextOrder } from '@/lib/order';
import { newId } from '@/lib/random';
import { toast } from '@/ui/toast';
import { doneCount, plannedSets } from './plan';

export const usePrograms = (): Program[] =>
  useSuspendingLiveQuery(async () => (await db.programs.toArray()).toSorted(byOrder), ['programs']);

/** Silinmişse `null`. */
export const useProgram = (id: string): Program | null =>
  useSuspendingLiveQuery(async () => (await db.programs.get(id)) ?? null, ['program', id]);

/** Bütün antrenmanlar, en yenisi önce. */
export const useWorkouts = (): Workout[] =>
  useSuspendingLiveQuery(
    async () => (await db.workouts.toArray()).toSorted((a, b) => b.startedAt - a.startedAt),
    ['workouts'],
  );

export const useWorkout = (id: string): Workout | null =>
  useSuspendingLiveQuery(async () => (await db.workouts.get(id)) ?? null, ['workout', id]);

export async function addProgram(title: string): Promise<string> {
  const id = newId();
  await db.transaction('rw', db.programs, async () => {
    const order = nextOrder(await db.programs.toArray());
    await db.programs.add({ id, title, order, exercises: [] });
  });
  return id;
}

/** Değişiklik veritabanındaki son hâle uygulanır; hızlı yazarken önceki harf kaybolmaz. */
export const changeProgram = (id: string, next: (program: Program) => Partial<Program>) =>
  db.programs
    .where('id')
    .equals(id)
    .modify((program) => {
      Object.assign(program, next(program));
    });

/** Yapılmış antrenmanlar kalır; adları kendilerinde yazılıdır. */
export async function deleteProgram(program: Program): Promise<void> {
  await db.programs.delete(program.id);
  toast('Program silindi.', () => db.programs.put(program));
}

/**
 * Programdan yeni antrenman açar. Bu programın bugün açılmış ama hiç seti yapılmamış antrenmanı
 * varsa ona döner: “Başla”ya iki kez basmak geride boş kayıt bırakmaz.
 */
export async function startWorkout(program: Program, today: DayKey): Promise<string> {
  return db.transaction('rw', db.workouts, async () => {
    const history = await db.workouts.toArray();
    const untouched = history.find(
      ({ programId, day, finishedAt, sets }) =>
        programId === program.id && day === today && finishedAt === null && doneCount(sets) === 0,
    );
    if (untouched) return untouched.id;
    const id = newId();
    await db.workouts.add({
      id,
      programId: program.id,
      title: program.title.trim() || 'Adsız program',
      day: today,
      startedAt: Date.now(),
      finishedAt: null,
      sets: plannedSets(program, history, newId),
    });
    return id;
  });
}

const changeSets = (workoutId: string, next: (sets: WorkoutSet[]) => WorkoutSet[]) =>
  db.workouts
    .where('id')
    .equals(workoutId)
    .modify((workout) => {
      workout.sets = next(workout.sets);
    });

/** Verilen setlerin hepsine aynı değişikliği yazar. */
export const updateSets = (
  workoutId: string,
  ids: readonly string[],
  part: Partial<Pick<WorkoutSet, 'weight' | 'reps' | 'done'>>,
) =>
  changeSets(workoutId, (sets) =>
    sets.map((set) => (ids.includes(set.id) ? { ...set, ...part } : set)),
  );

/** Hareketin son setinin arkasına, ondan kopyalanmış bir set koyar. */
export const addSet = (workoutId: string, exerciseId: string) =>
  changeSets(workoutId, (sets) => {
    const index = sets.findLastIndex((set) => set.exerciseId === exerciseId);
    const last = sets[index];
    return last ? sets.toSpliced(index + 1, 0, { ...last, id: newId(), done: false }) : sets;
  });

export async function finishWorkout(id: string): Promise<void> {
  await db.workouts.update(id, { finishedAt: Date.now() });
  toast('Antrenman bitti.', () => db.workouts.update(id, { finishedAt: null }));
}

export async function deleteWorkout(workout: Workout): Promise<void> {
  await db.workouts.delete(workout.id);
  toast('Antrenman silindi.', () => db.workouts.put(workout));
}

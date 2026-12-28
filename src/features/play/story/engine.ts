/**
 * Hikâyenin kuralları: hangi seçenek görünür, seçince nereye gidilir, bir adım geri neresidir,
 * hangi sahnelere ulaşılabilir. Aynı kuralların sade JavaScript'le yazılmış ikinci kopyası, indirilen
 * dosyanın içindedir (story-file.html); biri değişince öbürü de değişir.
 */
import type { Choice, Scene, Story, StorySave } from '@/db/schema';

/** Okurun yeri; kaydın hikâye kimliği ve tarihi dışındaki kısmı. */
export type Position = Pick<StorySave, 'sceneId' | 'flags' | 'path'>;

export const sceneOf = (story: Story, id: string): Scene | undefined =>
  story.scenes.find((scene) => scene.id === id);
export const isEnding = (scene: Scene): boolean => scene.choices.length === 0;

export const startOf = (story: Story): Position => ({
  sceneId: story.startId,
  flags: [],
  path: [story.startId],
});

const isShown = ({ needs, lacks }: Choice, flags: readonly string[]) =>
  (!needs || flags.includes(needs)) && (!lacks || !flags.includes(lacks));

/** Eldeki işaretlerle görünen seçenekler. */
export const choicesOf = (scene: Scene, flags: readonly string[]): Choice[] =>
  scene.choices.filter((choice) => isShown(choice, flags));

const withFlag = (flags: readonly string[], flag: string): string[] =>
  !flag || flags.includes(flag) ? [...flags] : [...flags, flag];

/** Seçeneği uygular. Görünmeyen ya da gidecek yeri olmayan seçenek hiçbir şeyi değiştirmez. */
export function choose(story: Story, position: Position, choiceId: string): Position {
  const scene = sceneOf(story, position.sceneId);
  const choice = scene && choicesOf(scene, position.flags).find(({ id }) => id === choiceId);
  if (!choice || !sceneOf(story, choice.to)) return position;
  return {
    sceneId: choice.to,
    flags: withFlag(position.flags, choice.gives),
    path: [...position.path, choice.to],
  };
}

const keyOf = (flags: readonly string[]) => JSON.stringify(flags.toSorted());

interface Step {
  flags: string[];
  before: Step | null;
}

/**
 * Geçilen yolu baştan yürür ve her adımdaki yeri verir. Kayıtta yalnız sahneler ve son işaretler
 * durur; hangi seçeneğin seçildiği buradan çıkar. İki seçenek aynı sahneye götürüyorsa, sondaki
 * işaretlere varan yol seçilir. Hikâye sonradan değişip yol tutmaz olduysa `null`.
 */
export function replay(story: Story, { path, flags }: Position): Position[] | null {
  let steps = new Map<string, Step>([[keyOf([]), { flags: [], before: null }]]);
  for (const [i, to] of path.entries()) {
    if (i === 0) continue;
    const scene = sceneOf(story, path[i - 1] ?? '');
    const next = new Map<string, Step>();
    for (const step of steps.values()) {
      for (const choice of scene ? choicesOf(scene, step.flags) : []) {
        // İşaret geri alınmaz: sonda olmayan bir işareti veren seçenek seçilmiş olamaz.
        if (choice.to !== to || (choice.gives && !flags.includes(choice.gives))) continue;
        const gained = withFlag(step.flags, choice.gives);
        const key = keyOf(gained);
        if (!next.has(key)) next.set(key, { flags: gained, before: step });
      }
    }
    steps = next;
  }
  const last = steps.get(keyOf(flags));
  if (!last) return null;
  const all: Step[] = [];
  for (let step: Step | null = last; step; step = step.before) all.unshift(step);
  return all.map((step, i) => ({
    sceneId: path[i] ?? '',
    flags: step.flags,
    path: path.slice(0, i + 1),
  }));
}

/** Bir adım öncesi; baştaysa ya da yol artık yürünemiyorsa `null`. */
export const back = (story: Story, position: Position): Position | null =>
  replay(story, position)?.at(-2) ?? null;

export interface Exploration {
  /** Ulaşılan sahne ve oraya en kısa yoldan varınca bulunulan yer. */
  first: Map<string, Position>;
  /** En az bir kez görünen seçeneklerin kimlikleri. */
  shown: Set<string>;
  /** Seçeneği olduğu hâlde hiçbiri görünmeden kalınabilen sahneler. */
  stuck: Set<string>;
  /** Bütün durumlar gezildi mi? Çok işaretli hikâyede sınırda durulur. */
  complete: boolean;
}

/**
 * Hikâyeyi bütün yollardan gezer. Durum, sahne ve eldeki işaretlerdir; yalnız bir koşulda geçen
 * işaretler sayılır, öbürleri hiçbir seçeneği değiştirmez ve durumları boşuna çoğaltırdı.
 */
export function explore(story: Story, limit = 5000): Exploration {
  const tested = new Set(
    story.scenes.flatMap(({ choices }) => choices.flatMap(({ needs, lacks }) => [needs, lacks])),
  );
  const stateOf = ({ sceneId, flags }: Position) =>
    `${sceneId} ${keyOf(flags.filter((flag) => tested.has(flag)))}`;
  const start = startOf(story);
  const queue: Position[] = sceneOf(story, story.startId) ? [start] : [];
  const seen = new Set(queue.map(stateOf));
  const result: Exploration = {
    first: new Map(),
    shown: new Set(),
    stuck: new Set(),
    complete: true,
  };
  // Dizi gezilirken büyür; `for…of` sona eklenenleri de gezer.
  for (const position of queue) {
    const scene = sceneOf(story, position.sceneId);
    if (!scene) continue;
    if (!result.first.has(scene.id)) result.first.set(scene.id, position);
    const choices = choicesOf(scene, position.flags);
    if (choices.length === 0 && !isEnding(scene)) result.stuck.add(scene.id);
    for (const choice of choices) {
      result.shown.add(choice.id);
      const next = choose(story, position, choice.id);
      if (next === position || seen.has(stateOf(next))) continue;
      if (seen.size >= limit) return { ...result, complete: false };
      seen.add(stateOf(next));
      queue.push(next);
    }
  }
  return result;
}

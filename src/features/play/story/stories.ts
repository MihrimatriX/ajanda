/**
 * Hikâyelerin veri katmanı: `stories` ve okurun yerini tutan `storySaves`. Hazır macera `stories`te
 * durmaz, kodla gelir (adventure.ts); yeri yine `storySaves`tedir.
 *
 * Hikâye tek satırdır, sahneleri içindedir. Değişiklik, kaydın son hâli işlemin içinde yeniden
 * okunarak uygulanır; arka arkaya iki tuş birbirinin üstüne yazmaz.
 */
import { useSuspendingLiveQuery } from 'dexie-react-hooks';
import { db } from '@/db/db';
import type { Story, StorySave } from '@/db/schema';
import { toast } from '@/ui/toast';
import { newStory } from './edit';
import type { Position } from './engine';

/** Son düzenlenen önce. */
export const useStories = (): Story[] =>
  useSuspendingLiveQuery(() => db.stories.orderBy('updatedAt').reverse().toArray(), ['stories']);

/** Hikâye silinmişse ya da adres yanlışsa `null`. */
export const useStory = (id: string): Story | null =>
  useSuspendingLiveQuery(async () => (await db.stories.get(id)) ?? null, ['story', id]);

export const useSaves = (): StorySave[] =>
  useSuspendingLiveQuery(() => db.storySaves.toArray(), ['story-saves']);

/** Hiç başlanmadıysa `null`. */
export const useSave = (storyId: string): StorySave | null =>
  useSuspendingLiveQuery(
    async () => (await db.storySaves.get(storyId)) ?? null,
    ['story-save', storyId],
  );

export async function addStory(title: string): Promise<string> {
  const story = { ...newStory(title), updatedAt: Date.now() };
  await db.stories.add(story);
  return story.id;
}

export async function importStory(story: Story): Promise<void> {
  await db.stories.add(story);
  toast(`“${story.title || 'Adsız hikâye'}” eklendi.`, () => db.stories.delete(story.id));
}

export const editStory = (id: string, change: (story: Story) => Story): Promise<void> =>
  db.transaction('rw', db.stories, async () => {
    const story = await db.stories.get(id);
    if (story) await db.stories.put({ ...change(story), updatedAt: Date.now() });
  });

/** Kalınan yer de gider; geri alınca ikisi birlikte döner. */
export async function deleteStory(story: Story): Promise<void> {
  const save = await db.storySaves.get(story.id);
  const tables = [db.stories, db.storySaves];
  await db.transaction('rw', tables, async () => {
    await db.stories.delete(story.id);
    await db.storySaves.delete(story.id);
  });
  toast('Hikâye silindi.', () =>
    db.transaction('rw', tables, async () => {
      await db.stories.put(story);
      if (save) await db.storySaves.put(save);
    }),
  );
}

export const savePosition = (storyId: string, position: Position): Promise<unknown> =>
  db.storySaves.put({ storyId, ...position, updatedAt: Date.now() });

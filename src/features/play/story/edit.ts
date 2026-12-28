/** Hikâye düzenleyicisinin değişiklikleri: `(hikâye) => yeni hikâye`. Kaydetme stories.ts'dedir. */
import type { Choice, Scene, Story } from '@/db/schema';
import { newId } from '@/lib/random';
import { excerpt, lower } from '@/lib/text';
import { removeById, replaceById } from '../quiz/maker';

export const newScene = (title = ''): Scene => ({ id: newId(), title, text: '', choices: [] });
const newChoice = (): Choice => ({
  id: newId(),
  text: '',
  to: '',
  gives: '',
  needs: '',
  lacks: '',
});

export function newStory(title: string): Omit<Story, 'updatedAt'> {
  const scene = newScene();
  return { id: newId(), title, intro: '', startId: scene.id, scenes: [scene] };
}

/** Listede ve seçicide görünen ad: başlık, yoksa metnin başı, o da yoksa sırası. */
export function sceneName(story: Pick<Story, 'scenes'>, id: string): string {
  const index = story.scenes.findIndex((scene) => scene.id === id);
  const scene = story.scenes[index];
  if (!scene) return '';
  return scene.title.trim() || excerpt(scene.text, 32) || `${index + 1}. sahne`;
}

/** Yazılan işaretler, alfabetik. */
export const flagsOf = (story: Story): string[] =>
  [
    ...new Set(
      story.scenes
        .flatMap(({ choices }) =>
          choices.flatMap(({ gives, needs, lacks }) => [gives, needs, lacks]),
        )
        .filter(Boolean),
    ),
  ].toSorted((a, b) => a.localeCompare(b, 'tr'));

/** “Anahtar” ile “anahtar ” iki ayrı işaret olmasın. */
export const cleanFlag = (text: string): string => lower(text.trim());

export const addScene = (story: Story, scene: Scene): Story => ({
  ...story,
  scenes: [...story.scenes, scene],
});

export const editScene = (story: Story, id: string, change: (scene: Scene) => Scene): Story => ({
  ...story,
  scenes: replaceById(story.scenes, id, change),
});

export const addChoice = (story: Story, sceneId: string): Story =>
  editScene(story, sceneId, (scene) => ({ ...scene, choices: [...scene.choices, newChoice()] }));

export const editChoice = (
  story: Story,
  sceneId: string,
  choiceId: string,
  change: Partial<Omit<Choice, 'id'>>,
): Story =>
  editScene(story, sceneId, (scene) => ({
    ...scene,
    choices: replaceById(scene.choices, choiceId, (choice) => ({ ...choice, ...change })),
  }));

/** Yeni bir sahne açıp seçeneği oraya bağlar. Sahnenin adı seçeneğin metninden gelir. */
export function branch(story: Story, sceneId: string, choiceId: string): Story {
  const text = story.scenes
    .find(({ id }) => id === sceneId)
    ?.choices.find(({ id }) => id === choiceId)?.text;
  const scene = newScene(excerpt(text ?? '', 40));
  return editChoice(addScene(story, scene), sceneId, choiceId, { to: scene.id });
}

/** Sahneye giden seçenekler hedefsiz kalır; denetim onları gösterir. */
export const removeScene = (story: Story, id: string): Story => ({
  ...story,
  scenes: removeById(story.scenes, id).map((scene) => ({
    ...scene,
    choices: scene.choices.map((choice) => (choice.to === id ? { ...choice, to: '' } : choice)),
  })),
});

/** Silinen sahneyi yerine koyar ve hâlâ hedefsiz duran seçenekleri yeniden ona bağlar. */
export function restoreScene(story: Story, before: Story, id: string): Story {
  const index = before.scenes.findIndex((scene) => scene.id === id);
  const scene = before.scenes[index];
  if (!scene) return story;
  const linked = new Set(
    before.scenes.flatMap(({ choices }) => choices.filter(({ to }) => to === id).map((c) => c.id)),
  );
  return {
    ...story,
    scenes: story.scenes
      .map((other) => ({
        ...other,
        choices: other.choices.map((choice) =>
          choice.to === '' && linked.has(choice.id) ? { ...choice, to: id } : choice,
        ),
      }))
      .toSpliced(index, 0, scene),
  };
}

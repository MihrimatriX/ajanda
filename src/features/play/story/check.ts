/**
 * Hikâyenin eksikleri. Seçeneklerin görünürlüğü tek tek koşula bakarak değil, hikâye bütün
 * yollardan gezilerek bulunur: “anahtar varsa” ile “anahtar yoksa” yan yanaysa okur takılmaz ve
 * uyarı çıkmaz.
 */
import type { Scene, Story } from '@/db/schema';
import type { Issue } from '../quiz/maker';
import { sceneName } from './edit';
import { explore, isEnding, sceneOf } from './engine';

export interface StoryIssue extends Issue {
  /** Alanın bulunduğu sahne; düzenleyici önce onu açar. `null` ise kapak. */
  sceneId: string | null;
}

/** Koşullara bakmadan, yalnız bağlantılarla ulaşılan sahneler. */
function linkedScenes(story: Story): Set<string> {
  const seen = new Set([story.startId]);
  for (const id of seen)
    for (const { to } of sceneOf(story, id)?.choices ?? []) if (to) seen.add(to);
  return seen;
}

export function checkStory(story: Story): StoryIssue[] {
  const { first, shown, stuck, complete } = explore(story);
  // Gezi yarıda kaldıysa kesin konuşulmaz; koşullar yok sayılır, sınama gevşer.
  const reached = complete ? new Set(first.keys()) : linkedScenes(story);
  const isStuck = ({ id, choices }: Scene) =>
    complete
      ? stuck.has(id)
      : choices.length > 0 && choices.every(({ needs, lacks }) => needs || lacks);

  const issues: StoryIssue[] = [];
  if (!story.title.trim())
    issues.push({ sceneId: null, place: 'title', message: 'Hikâyenin adı boş.' });
  if (!story.scenes.some((scene) => isEnding(scene) && reached.has(scene.id)))
    issues.push({
      sceneId: story.startId,
      place: `scene:${story.startId}`,
      message: 'Ulaşılan bir son yok. Seçeneği olmayan sahne sondur.',
    });

  for (const scene of story.scenes) {
    const name = `“${sceneName(story, scene.id)}”`;
    const add = (place: string, message: string) =>
      issues.push({ sceneId: scene.id, place, message });
    if (!reached.has(scene.id))
      add(`scene:${scene.id}`, `${name} sahnesine hiçbir yoldan ulaşılmıyor.`);
    if (!scene.text.trim()) add(`text:${scene.id}`, `${name} sahnesinin metni boş.`);
    if (isStuck(scene))
      add(
        `choice:${scene.choices[0]?.id ?? ''}`,
        `${name} sahnesinde bütün seçenekler gizlenebilir, okur orada kalır.`,
      );
    for (const [i, choice] of scene.choices.entries()) {
      const label = `${name} sahnesinin ${i + 1}. seçeneği`;
      if (!choice.text.trim()) add(`choice:${choice.id}`, `${label} boş.`);
      if (!sceneOf(story, choice.to)) add(`to:${choice.id}`, `${label} hiçbir sahneye gitmiyor.`);
      if (complete && reached.has(scene.id) && !shown.has(choice.id))
        add(`condition:${choice.id}`, `${label} hiç görünmüyor; koşuluna bak.`);
    }
  }
  return issues;
}

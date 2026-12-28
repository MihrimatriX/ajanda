/**
 * Hikâyeyi dosyaya çevirir ve dosyadan alır. İki biçim var: okur için tek başına açılan bir web
 * sayfası, başka bir Ajanda için JSON.
 *
 * Web sayfasında kullanıcının yazdığı hiçbir metin HTML olarak birleştirilmez. Hikâye, sayfanın içine
 * JSON olarak konur ve oynatıcı onu yalnız `textContent` ile yazar. JSON'daki her `<` kaçışlıdır;
 * metinde `</script>` geçse de betik kapanmaz.
 */
import { z } from 'zod';
import { storySchema, type Story } from '@/db/schema';
import { newId } from '@/lib/random';
import template from './story-file.html?raw';

const escapeHtml = (text: string) =>
  text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');

export function exportHtml({ title, intro, startId, scenes }: Story): string {
  const name = title.trim() || 'Adsız hikâye';
  const data = JSON.stringify({ title: name, intro, startId, scenes }).replaceAll('<', '\\u003c');
  // Tek geçiş ve işlev: metindeki `$&` ya da yer tutucunun kendisi yeniden işlenmez.
  return template.replace(/"%%HIKAYE%%"|%%BASLIK%%/g, (token) =>
    token === '%%BASLIK%%' ? escapeHtml(name) : data,
  );
}

const fileSchema = z.object({
  app: z.literal('ajanda'),
  kind: z.literal('hikaye'),
  version: z.literal(1),
  story: storySchema,
});

export const exportJson = (story: Story): string =>
  JSON.stringify({ app: 'ajanda', kind: 'hikaye', version: 1, story }, null, 2);

export type ImportResult =
  { readonly ok: true; readonly story: Story } | { readonly ok: false; readonly message: string };

/**
 * Dosyayı denetler, kaydetmez. Bütün kimlikler yenilenir: aynı dosya iki kez alınırsa ikinci bir
 * hikâye olur, var olanın üstüne yazılmaz. Boşta kalan bağlantı hedefsiz sayılır.
 */
export function readStory(text: string, now: number): ImportResult {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, message: 'Bu dosya okunamadı. Ajanda’dan indirilen .json dosyasını seç.' };
  }
  const result = fileSchema.safeParse(raw);
  if (!result.success)
    return { ok: false, message: 'Bu dosya bir hikâye değil. Ajanda’dan indirilen dosyayı seç.' };
  const { story } = result.data;
  const [firstScene] = story.scenes;
  if (!firstScene) return { ok: false, message: 'Bu dosyadaki hikâyede hiç sahne yok.' };

  const ids = new Map(story.scenes.map(({ id }) => [id, newId()]));
  const idOf = (id: string) => ids.get(id) ?? '';
  return {
    ok: true,
    story: {
      ...story,
      id: newId(),
      startId: idOf(story.startId) || idOf(firstScene.id),
      scenes: story.scenes.map((scene) => ({
        ...scene,
        id: idOf(scene.id),
        choices: scene.choices.map((choice) => ({
          ...choice,
          id: newId(),
          to: idOf(choice.to),
        })),
      })),
      updatedAt: now,
    },
  };
}

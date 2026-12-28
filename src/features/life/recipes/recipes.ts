/**
 * Tariflerin veri katmanı: okuma, arama, yazma ve malzemeleri Bugün'e görev olarak ekleme.
 *
 * Malzemeler ve adımlar ayrı tablo değil, tarifin içindeki listelerdir: hep birlikte okunur,
 * birlikte silinir. Bedeli, tek alan değişince bütün tarifin yazılmasıdır; tarifler küçük.
 */
import { useSuspendingLiveQuery } from 'dexie-react-hooks';
import { db } from '@/db/db';
import type { Recipe } from '@/db/schema';
import type { DayKey } from '@/lib/dates';
import { newId } from '@/lib/random';
import { matches } from '@/lib/text';
import { toast } from '@/ui/toast';
import { addTask } from '@/features/today/tasks';

/** Ada göre; veritabanı dizini Türkçe sıra bilmediği için burada sıralanır. */
export const useRecipes = (): Recipe[] =>
  useSuspendingLiveQuery(
    async () =>
      (await db.recipes.toArray()).toSorted((a, b) => a.title.localeCompare(b.title, 'tr')),
    ['recipes'],
  );

/** Silinmişse ya da adres yanlışsa `null`. */
export const useRecipe = (id: string): Recipe | null =>
  useSuspendingLiveQuery(async () => (await db.recipes.get(id)) ?? null, ['recipe', id]);

/** Adı ya da bir malzemesi uyan tarifler; malzemeden bulunduysa hangisi olduğu da döner. */
export function searchRecipes(
  recipes: readonly Recipe[],
  query: string,
): { recipe: Recipe; found: string | undefined }[] {
  return recipes.flatMap((recipe) => {
    if (matches(recipe.title, query)) return { recipe, found: undefined };
    const found = recipe.ingredients.find(({ name }) => matches(name, query))?.name;
    return found === undefined ? [] : { recipe, found };
  });
}

export async function addRecipe(title: string): Promise<string> {
  const id = newId();
  await db.recipes.add({
    id,
    title,
    servings: 4,
    minutes: null,
    ingredients: [],
    steps: [],
    notes: '',
    createdAt: Date.now(),
  });
  return id;
}

/** Değişiklik veritabanındaki son hâle uygulanır; hızlı yazarken önceki harf kaybolmaz. */
export const changeRecipe = (id: string, next: (recipe: Recipe) => Partial<Recipe>) =>
  db.recipes
    .where('id')
    .equals(id)
    .modify((recipe) => {
      Object.assign(recipe, next(recipe));
    });

export async function deleteRecipe(recipe: Recipe): Promise<void> {
  await db.recipes.delete(recipe.id);
  toast('Tarif silindi.', () => db.recipes.put(recipe));
}

/**
 * Her satır bugüne ayrı bir görev olur. Bugün'de aynı adla bekleyen görev varsa yenisi açılmaz;
 * düğmeye iki kez basmak listeyi ikilemez.
 *
 * `addTask` kimlik döndürmez. Geri alınabilsin diye eklenenler, önceki ve sonraki anahtarların
 * farkından bulunur; hepsi tek işlemdedir, araya başka görev girmez.
 */
export async function addToShopping(lines: readonly string[], today: DayKey): Promise<void> {
  const added = await db.transaction('rw', db.tasks, async () => {
    const before = await db.tasks.toArray();
    const waiting = new Set(
      before
        .filter(({ day, doneAt }) => day !== null && day <= today && doneAt === null)
        .map(({ title }) => title),
    );
    for (const line of lines) if (!waiting.has(line)) await addTask(line, today);
    const known = new Set(before.map(({ id }) => id));
    return (await db.tasks.toCollection().primaryKeys()).filter((id) => !known.has(id));
  });
  if (added.length === 0) toast('Bu malzemeler zaten Bugün’de duruyor.');
  else toast(`${added.length} malzeme Bugün’e eklendi.`, () => db.tasks.bulkDelete(added));
}

/**
 * İş başvurularının veri katmanı: `applications` tablosu, aşamalar ve panodaki sıra. Pano, başvuru
 * sayfası ve CV sayfasındaki ilan seçici buradan okur.
 *
 * `order` her aşamanın kendi içinde anlamlıdır ve sürükleme bitince bütün pano yeniden numaralanır.
 * İki kart arasına ara değer yazan kesirli sıra yerine bu yol seçildi: yazılacak kayıt, bir kişinin
 * başvuruları kadardır ve sayılar hiç sıkışmaz.
 */
import { useSuspendingLiveQuery } from 'dexie-react-hooks';
import { db } from '@/db/db';
import { stages, type Application, type Stage } from '@/db/schema';
import type { DayKey } from '@/lib/dates';
import { byOrder, nextOrder } from '@/lib/order';
import { newId } from '@/lib/random';
import type { Lists } from '@/ui/sortable-lists';
import { toast } from '@/ui/toast';
import type { Tone } from '@/ui/tone';

/** Aşamaların ekrandaki adı. Sütun sırası `stages` dizisinden gelir, buradan değil. */
export const stageNames: Record<Stage, string> = {
  wish: 'Başvuracağım',
  applied: 'Başvurdum',
  interview: 'Görüşme',
  offer: 'Teklif',
  closed: 'Kapandı',
};

/** Panodaki sütunların rengi: görüşme öne çıkar, teklif yeşil, kapanan geri plandadır. */
export const stageTones: Record<Stage, Tone> = {
  wish: 'blue',
  applied: 'violet',
  interview: 'orange',
  offer: 'green',
  closed: 'slate',
};

export const useApplications = (): Application[] =>
  useSuspendingLiveQuery(() => db.applications.toArray(), ['applications']);

/** Başvuru silinmişse ya da adres yanlışsa `null`. */
export const useApplication = (id: string): Application | null =>
  useSuspendingLiveQuery(async () => (await db.applications.get(id)) ?? null, ['application', id]);

/**
 * Panonun sütunları: aşama başına, sırasıyla başvuru kimlikleri. Boş aşama da boş liste olarak
 * gelir.
 */
export function groupByStage(applications: readonly Application[]): Lists<Stage> {
  const groups: Record<Stage, string[]> = {
    wish: [],
    applied: [],
    interview: [],
    offer: [],
    closed: [],
  };
  for (const { id, stage } of applications.toSorted(byOrder)) groups[stage].push(id);
  return groups;
}

/**
 * Başvuru günü elle yazılmadıysa, kart ilk kez “Başvuracağım”dan çıktığında bugün olur. Doğrudan
 * “Kapandı”ya giden ilana gün yazılmaz, çünkü başvurulmamıştır.
 */
export const moveTo = (application: Application, stage: Stage, today: DayKey): Application => ({
  ...application,
  stage,
  appliedOn: application.appliedOn ?? (stage === 'wish' || stage === 'closed' ? null : today),
});

/**
 * Sürüklemeden sonra bütün panoyu yazar. Kayıtlar işlemin içinde yeniden okunur; ekrandaki kopya
 * eskimişse ilan metni gibi alanların üstüne eski hâli yazılmaz.
 */
export async function saveBoard(lists: Lists<Stage>, today: DayKey): Promise<void> {
  await db.transaction('rw', db.applications, async () => {
    const byId = new Map((await db.applications.toArray()).map((item) => [item.id, item]));
    const changed: Application[] = [];
    for (const stage of stages) {
      for (const [order, id] of lists[stage].entries()) {
        const item = byId.get(id);
        if (!item) continue;
        // Yerinde kalan kart yalnız sırasını alır; elle silinen başvuru günü geri gelmesin.
        changed.push({ ...(item.stage === stage ? item : moveTo(item, stage, today)), order });
      }
    }
    await db.applications.bulkPut(changed);
  });
}

/** Yeni ilanı “Başvuracağım”ın sonuna ekler, kimliğini döner. */
export async function addApplication(
  data: Pick<Application, 'company' | 'role' | 'url'>,
): Promise<string> {
  const id = newId();
  await db.transaction('rw', db.applications, async () => {
    const order = nextOrder(await db.applications.toArray());
    await db.applications.add({
      id,
      ...data,
      stage: 'wish',
      order,
      email: '',
      ad: '',
      notes: '',
      appliedOn: null,
      interviewOn: null,
    });
  });
  return id;
}

/** Menüden ya da seçiciden aşama değişimi; kart yeni sütunun sonuna gider. */
export async function changeStage(
  application: Application,
  stage: Stage,
  today: DayKey,
): Promise<void> {
  await db.transaction('rw', db.applications, async () => {
    const item = await db.applications.get(application.id);
    if (!item || item.stage === stage) return;
    const order = nextOrder(await db.applications.where('stage').equals(stage).toArray());
    await db.applications.put({ ...moveTo(item, stage, today), order });
  });
}

export const updateApplication = (id: string, change: Partial<Omit<Application, 'id'>>) =>
  db.applications.update(id, change);

/**
 * Mülakat destesi silinmez, içindeki cevaplar kullanıcınındır. Geri alınca aradaki bağ da döner.
 */
export async function deleteApplication(application: Application): Promise<void> {
  await db.applications.delete(application.id);
  toast('Başvuru silindi. Mülakat destesi Kartlar’da duruyor.', () =>
    db.applications.put(application),
  );
}

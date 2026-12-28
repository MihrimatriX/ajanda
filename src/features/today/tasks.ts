/**
 * Görevlerin veri katmanı: okuma, ekleme, bitirme, silme ve sıralama. Bugün sayfası, “Ekle” menüsü,
 * hesap çubuğu ve Odak buradan geçer.
 *
 * “Bugün” ve “Sonra” kayıtta bir alan değildir; görevin günü bugünle karşılaştırılarak bulunur.
 * Alan olsaydı her gece kayıtları güncelleyen bir iş gerekirdi. Böyle, günü gelen görev
 * kendiliğinden Bugün'e geçer, bitmeyen görev de orada gecikmiş olarak kalır.
 */
import { useSuspendingLiveQuery } from 'dexie-react-hooks';
import { db } from '@/db/db';
import type { Task } from '@/db/schema';
import type { DayKey } from '@/lib/dates';
import { byOrder, nextOrder } from '@/lib/order';
import { newId } from '@/lib/random';
import { toast } from '@/ui/toast';
import type { Lists } from '@/ui/sortable-lists';

export interface TaskGroups {
  today: Task[];
  later: Task[];
  done: Task[];
}

/**
 * Günü gelen ve geciken işler “Bugün”de, gerisi “Sonra”da durur. Önceki günlerde bitenler hiçbir
 * gruba girmez; kayıtları Özet için saklanır.
 */
export function groupTasks(tasks: readonly Task[], today: DayKey): TaskGroups {
  const groups: TaskGroups = { today: [], later: [], done: [] };
  for (const task of tasks.toSorted(byOrder)) {
    if (task.doneAt !== null) {
      if (task.doneDay === today) groups.done.push(task);
    } else if (task.day !== null && task.day <= today) groups.today.push(task);
    else groups.later.push(task);
  }
  return groups;
}

/** Sorgu anahtarı uygulama genelinde tektir: Bugün ve Odak aynı aboneliği paylaşır. */
export const useTasks = (): Task[] => useSuspendingLiveQuery(() => db.tasks.toArray(), ['tasks']);

/** Seçicilerde kullanılır: bitmemiş görevler, bugünküler önce. */
export function useOpenTasks(today: DayKey): Task[] {
  const groups = groupTasks(useTasks(), today);
  return [...groups.today, ...groups.later];
}

/** Görevi sona ekler. Sıra işlemin içinde okunur; iki sekme aynı sırayı alamaz. */
export async function addTask(title: string, day: DayKey | null): Promise<void> {
  await db.transaction('rw', db.tasks, async () => {
    const order = nextOrder(await db.tasks.toArray());
    await db.tasks.add({ id: newId(), title, day, order, doneAt: null, doneDay: null });
  });
}

export const updateTask = (id: string, change: Partial<Pick<Task, 'title' | 'day'>>) =>
  db.tasks.update(id, change);

export async function setTaskDone(task: Task, done: boolean, today: DayKey): Promise<void> {
  await db.tasks.update(task.id, {
    doneAt: done ? Date.now() : null,
    doneDay: done ? today : null,
    // Günsüz görev geri açılınca bugüne döner. Günü olan görev gününü korur; ileri tarihli bir
    // görev bu yüzden Sonra'ya geri gider.
    ...(!done && { day: task.day ?? today }),
  });
}

export async function deleteTask(task: Task): Promise<void> {
  await db.tasks.delete(task.id);
  toast('Görev silindi.', () => db.tasks.put(task));
}

export type TaskLists = Lists<'today' | 'later'>;

/**
 * Sürükleme sonucunu yazar: sıra ve listeye göre gün. Günü yalnız liste değiştiren görevde değişir:
 * geciken görev Bugün içinde taşınınca gecikmiş kalır, ileri tarihli olan Sonra'da tarihini korur.
 * Bugün'den Sonra'ya giden görev günsüz olur, çünkü hangi güne ertelendiği bilinmez.
 */
export async function saveTaskLists(lists: TaskLists, today: DayKey): Promise<void> {
  await db.transaction('rw', db.tasks, async () => {
    // Kayıtlar yeniden okunur: sürükleme sürerken başka yerde silinen görev geri yazılmaz.
    const tasks = new Map((await db.tasks.toArray()).map((task) => [task.id, task]));
    let order = 0;
    const changed: Task[] = [];
    for (const [list, ids] of Object.entries(lists)) {
      for (const id of ids) {
        const task = tasks.get(id);
        if (!task) continue;
        const isDue = task.day !== null && task.day <= today;
        let { day } = task;
        if (list === 'today' && !isDue) day = today;
        if (list === 'later' && isDue) day = null;
        changed.push({ ...task, day, order });
        order += 1;
      }
    }
    await db.tasks.bulkPut(changed);
  });
}

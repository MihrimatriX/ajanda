/**
 * Görevler bölümü: hızlı ekleme satırı, sürüklenebilen “Bugün” ve “Sonra” listeleri, bugün
 * bitenler. Sürüklemenin kendisi `ui/sortable-lists.tsx`te, veri `tasks.ts`tedir.
 *
 * Sürüklemeyle yapılan her iş satırın “Seçenekler” düğmesinde de vardır: yukarı, aşağı, öbür liste.
 * Sürükleyemeyen biri de sıralayabilsin (WCAG 2.5.7).
 */
import { useActionState, useState } from 'react';
import { useNavigate } from 'react-router';
import { updateDocument } from '@/db/db';
import type { Task } from '@/db/schema';
import { formatDay, formatMinutes, type DayKey } from '@/lib/dates';
import { shifted } from '@/lib/order';
import { useToday } from '@/lib/time';
import { Button } from '@/ui/button';
import { Disclosure } from '@/ui/disclosure';
import { Icon } from '@/ui/icon';
import { Section } from '@/ui/page';
import { SortableColumn, SortableItem, SortableLists, type DragHandle } from '@/ui/sortable-lists';
import { useFocusByTask } from '../focus/sessions';
import { TaskDialog } from './task-form';
import {
  addTask,
  deleteTask,
  groupTasks,
  saveTaskLists,
  setTaskDone,
  useTasks,
  type TaskLists,
} from './tasks';
import styles from './task-list.module.css';

const listNames = { today: 'Bugün', later: 'Sonra' };

/**
 * Boş satır burada hata sayılmaz, sessizce geçilir; bu yüzden `useFormAction` ve Zod yerine yalın
 * `useActionState` var. Action bitince React formu sıfırlar, alan yeni göreve hazır olur.
 */
function AddLine({ day }: { day: DayKey }) {
  const [, action, pending] = useActionState(async (_: null, formData: FormData) => {
    const title = formData.get('title');
    if (typeof title === 'string' && title.trim()) await addTask(title.trim(), day);
    return null;
  }, null);
  return (
    <form action={action} className={styles.add}>
      <Icon name="add" />
      <input
        name="title"
        aria-label="Yeni görev"
        placeholder="Görev yaz, Enter’a bas"
        autoComplete="off"
        maxLength={200}
      />
      <Button type="submit" size="s" disabled={pending}>
        Ekle
      </Button>
    </form>
  );
}

/** Bugünün ve günsüz görevin etiketi yoktur; durduğu liste zaten söyler. */
function dayLabel(day: DayKey | null, today: DayKey): { text: string; late: boolean } | null {
  if (day === null || day === today) return null;
  return { text: formatDay(day, 'short'), late: day < today };
}

function TaskRow({
  task,
  today,
  list,
  lists,
  minutes,
  handle,
  onEdit,
}: {
  task: Task;
  today: DayKey;
  list: 'today' | 'later';
  lists: TaskLists;
  minutes: number;
  handle: DragHandle;
  onEdit: () => void;
}) {
  const navigate = useNavigate();
  const label = dayLabel(task.day, today);
  const ids = lists[list];
  const other = list === 'today' ? 'later' : 'today';

  const shift = (by: -1 | 1) =>
    saveTaskLists({ ...lists, [list]: shifted(ids, task.id, by) }, today);
  const sendToOther = () =>
    saveTaskLists(
      { ...lists, [list]: ids.filter((id) => id !== task.id), [other]: [...lists[other], task.id] },
      today,
    );

  return (
    <>
      {/* Sürükleme yalnız tutamaktan başlar; satırın gerisinde parmak sayfayı kaydırabilir. */}
      <button {...handle} type="button" className={styles.grip} aria-label={`Taşı: ${task.title}`}>
        <Icon name="grip" />
      </button>
      {/* `label` kutunun çevresini de basılır yapar; adı yine `aria-label` verir. */}
      <label className={styles.check}>
        <input
          type="checkbox"
          aria-label={`Bitti: ${task.title}`}
          // Satır yalnız açık görev için çizilir; işaretlenince kayıt değişir, görev bitenlere geçer.
          checked={false}
          onChange={() => setTaskDone(task, true, today)}
        />
      </label>
      <button type="button" className={styles.title} onClick={onEdit}>
        {task.title}
      </button>
      {(minutes > 0 || label) && (
        <span className={styles.meta}>
          {minutes > 0 && <span className="muted small tabular">{formatMinutes(minutes)}</span>}
          {label && (
            <span className={label.late ? styles.late : 'muted small'}>
              {label.late ? `${label.text}, gecikti` : label.text}
            </span>
          )}
        </span>
      )}
      <Disclosure label={`Seçenekler: ${task.title}`} icon="more" className={styles.more}>
        {(close) => {
          const item = (text: string, run: () => unknown, disabled = false) => (
            <button
              type="button"
              disabled={disabled}
              onClick={() => {
                close();
                void run();
              }}
            >
              {text}
            </button>
          );
          return (
            <>
              {item('Düzenle', onEdit)}
              {item('Buna odaklan', async () => {
                // Sayacı başlatmaz, yalnız görevi seçer.
                await updateDocument('timer', (timer) => ({ ...timer, taskId: task.id }));
                await navigate('/odak');
              })}
              {item('Yukarı taşı', () => shift(-1), ids[0] === task.id)}
              {item('Aşağı taşı', () => shift(1), ids.at(-1) === task.id)}
              {item(list === 'today' ? 'Sonraya bırak' : 'Bugüne al', sendToOther)}
              {item('Sil', () => deleteTask(task))}
            </>
          );
        }}
      </Disclosure>
    </>
  );
}

export function TaskList() {
  const today = useToday();
  const tasks = useTasks();
  const minutes = useFocusByTask();
  const [editing, setEditing] = useState<Task | null>(null);
  // Bunlar her çizimde yeniden kurulmaz: React Compiler önbelleğe alır, elle `useMemo` gerekmez.
  const groups = groupTasks(tasks, today);
  const byId = new Map(tasks.map((task) => [task.id, task]));
  const lists: TaskLists = {
    today: groups.today.map((task) => task.id),
    later: groups.later.map((task) => task.id),
  };

  return (
    <Section title="Görevler">
      <AddLine day={today} />
      <SortableLists
        lists={lists}
        listNames={listNames}
        nameOf={(id) => byId.get(id)?.title ?? 'Görev'}
        onSave={(next) => saveTaskLists(next, today)}
      >
        {/* `current`, sürükleme sürerken geçici sıradır; `lists` ise kayıttaki sıra. */}
        {(current) =>
          (['today', 'later'] as const).map((list) => (
            <div key={list} className={styles.list}>
              <h3 id={`gorev-${list}`}>
                {listNames[list]} <span className="muted tabular">{current[list].length}</span>
              </h3>
              <SortableColumn id={list} aria-labelledby={`gorev-${list}`}>
                {current[list].map((id, index) => {
                  const task = byId.get(id);
                  if (!task) return null;
                  return (
                    <SortableItem key={id} id={id} index={index} list={list} className={styles.row}>
                      {(handle) => (
                        <TaskRow
                          task={task}
                          today={today}
                          list={list}
                          lists={current}
                          minutes={minutes.get(id) ?? 0}
                          handle={handle}
                          onEdit={() => setEditing(task)}
                        />
                      )}
                    </SortableItem>
                  );
                })}
              </SortableColumn>
              {/* Yazı boş listenin üstüne biner, tıklamayı almaz (CSS); bırakma alanı küçülmez. */}
              {current[list].length === 0 && (
                <p className={`muted ${styles.none}`}>
                  {list === 'today'
                    ? 'Bugüne görev yok. Yukarı yaz ya da Sonra’dan buraya sürükle.'
                    : 'Günü belli olmayan ve ileri tarihli görevler burada bekler.'}
                </p>
              )}
            </div>
          ))
        }
      </SortableLists>
      {groups.done.length > 0 && (
        <details className={styles.done}>
          <summary>Bugün bitenler: {groups.done.length}</summary>
          <ul>
            {groups.done.map((task) => (
              <li key={task.id} className={styles.row}>
                <label className={styles.check}>
                  <input
                    type="checkbox"
                    aria-label={`Bitti: ${task.title}`}
                    checked
                    onChange={() => setTaskDone(task, false, today)}
                  />
                </label>
                <s className={styles.title}>{task.title}</s>
              </li>
            ))}
          </ul>
        </details>
      )}
      {editing && <TaskDialog task={editing} onClose={() => setEditing(null)} />}
    </Section>
  );
}

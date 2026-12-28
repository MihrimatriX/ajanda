/**
 * Alışkanlıklar bölümü: içinde bulunulan hafta, gün gün işaret kutuları ve zincir sayısı.
 * Gerçek bir `<table>`dır; satırı alışkanlık, sütunu gün. Kutular da yerel onay kutusudur: kutu CSS
 * ile saydam yapılır, görünen kareyi yanındaki `<span>` çizer. Klavye ve ekran okuyucu hazır gelir.
 */
import { useSuspendingLiveQuery } from 'dexie-react-hooks';
import { useState } from 'react';
import { z } from 'zod';
import { db } from '@/db/db';
import type { Habit } from '@/db/schema';
import { addDays, formatDay, weekDays, type DayKey } from '@/lib/dates';
import { useFormAction } from '@/lib/form';
import { byOrder, nextOrder } from '@/lib/order';
import { newId } from '@/lib/random';
import { useToday } from '@/lib/time';
import { Button, IconButton } from '@/ui/button';
import { Dialog } from '@/ui/dialog';
import { TextField } from '@/ui/field';
import { Form } from '@/ui/form';
import { Icon } from '@/ui/icon';
import { Empty, Section } from '@/ui/page';
import { deleteHabit, streak, toggleHabit } from './habit-store';
import styles from './habits.module.css';

/** `Intl`in kısa adları üç harflidir; telefonda yedi sütun sığsın diye iki harf. */
const WEEKDAYS = ['Pt', 'Sa', 'Ça', 'Pe', 'Cu', 'Ct', 'Pz'];
const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];

const schema = z.object({ title: z.string().trim().min(1, 'Alışkanlığa bir ad ver.').max(60) });

function HabitDialog({ habit, onClose }: { habit?: Habit; onClose: () => void }) {
  const today = useToday();
  // Günler state'te: `useFormAction` her alan adı için tek değer taşır, yedi kutu ona sığmaz.
  const [weekdays, setWeekdays] = useState(habit?.weekdays ?? ALL_DAYS);
  const [state, action, pending] = useFormAction(schema, async ({ title }) => {
    if (weekdays.length === 0) return;
    if (habit) await db.habits.update(habit.id, { title, weekdays });
    else {
      await db.transaction('rw', db.habits, async () => {
        const order = nextOrder(await db.habits.toArray());
        await db.habits.add({ id: newId(), title, weekdays, createdOn: today, order });
      });
    }
    onClose();
  });
  return (
    <Dialog title={habit ? 'Alışkanlığı düzenle' : 'Yeni alışkanlık'} onClose={onClose}>
      <Form action={action} errors={state.errors} className="stack">
        <TextField
          label="Alışkanlık"
          name="title"
          defaultValue={state.values.title ?? habit?.title ?? ''}
          error={state.errors.title}
        />
        <fieldset>
          <legend className="small">
            <strong>Hangi günler</strong>
          </legend>
          <div className={styles.days}>
            {WEEKDAYS.map((name, index) => (
              <label key={name}>
                <input
                  type="checkbox"
                  // 2024-01-01 pazartesidir; yalnız günün tam adını üretmek için kullanılır.
                  aria-label={formatDay(addDays('2024-01-01', index), 'weekday')}
                  checked={weekdays.includes(index)}
                  onChange={(event) =>
                    setWeekdays(
                      event.target.checked
                        ? [...weekdays, index].toSorted((a, b) => a - b)
                        : weekdays.filter((d) => d !== index),
                    )
                  }
                />
                <span aria-hidden="true">{name}</span>
              </label>
            ))}
          </div>
          {weekdays.length === 0 && <p className={styles.error}>En az bir gün seç.</p>}
        </fieldset>
        <div className="row">
          <Button type="submit" variant="primary" disabled={pending || weekdays.length === 0}>
            {habit ? 'Kaydet' : 'Ekle'}
          </Button>
          {habit && (
            <Button
              variant="danger"
              onClick={() => {
                onClose();
                void deleteHabit(habit);
              }}
            >
              Sil
            </Button>
          )}
        </div>
      </Form>
    </Dialog>
  );
}

export function Habits() {
  const today = useToday();
  const week = weekDays(today);
  // Yalnız bu hafta değil bütün kayıtlar okunur: zincir geriye doğru sınırsız sayılır.
  const { habits, logs } = useSuspendingLiveQuery(async () => {
    const byHabit = new Map<string, Set<DayKey>>();
    await db.habitLogs.each(({ habitId, day }) => {
      byHabit.set(habitId, (byHabit.get(habitId) ?? new Set()).add(day));
    });
    return { habits: (await db.habits.toArray()).toSorted(byOrder), logs: byHabit };
  }, ['habits']);
  const [dialog, setDialog] = useState<Habit | 'new' | null>(null);

  return (
    <Section
      title="Alışkanlıklar"
      tone="green"
      actions={
        <IconButton icon="add" size="s" label="Alışkanlık ekle" onClick={() => setDialog('new')} />
      }
    >
      {habits.length === 0 ? (
        <Empty
          action={
            <Button size="s" onClick={() => setDialog('new')}>
              Alışkanlık ekle
            </Button>
          }
        >
          Yapıldı ya da yapılmadı diye işaretlenen işler. Haftayı bir satırda görürsün.
        </Empty>
      ) : (
        <div className={styles.scroll}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th scope="col">
                  <span className="sr-only">Alışkanlık</span>
                </th>
                {week.map((day, index) => (
                  <th
                    key={day}
                    scope="col"
                    data-today={day === today || undefined}
                    data-sunday={index === 6 || undefined}
                  >
                    <abbr title={formatDay(day, 'long')}>{WEEKDAYS[index]}</abbr>
                    <span className="numeral">{Number(day.slice(8))}</span>
                  </th>
                ))}
                <th scope="col">Zincir</th>
              </tr>
            </thead>
            <tbody className="tones">
              {habits.map((habit) => {
                const days = logs.get(habit.id) ?? new Set<DayKey>();
                return (
                  <tr key={habit.id}>
                    <th scope="row">
                      <button
                        type="button"
                        className={styles.name}
                        onClick={() => setDialog(habit)}
                      >
                        {habit.title}
                      </button>
                    </th>
                    {week.map((day, index) => {
                      // Plan dışı gün de işaretlenebilir; yalnız karesinin çerçevesi görünmez.
                      const planned = habit.weekdays.includes(index);
                      const done = days.has(day);
                      return (
                        <td key={day}>
                          <label className={styles.cell} data-planned={planned || undefined}>
                            <input
                              type="checkbox"
                              aria-label={`${habit.title}, ${formatDay(day, 'long')}`}
                              checked={done}
                              disabled={day > today}
                              onChange={(event) => toggleHabit(habit.id, day, event.target.checked)}
                            />
                            <span>
                              <Icon name="check" size={18} />
                            </span>
                          </label>
                        </td>
                      );
                    })}
                    <td className="tabular">{streak(habit.weekdays, days, today)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {dialog && (
        <HabitDialog {...(dialog !== 'new' && { habit: dialog })} onClose={() => setDialog(null)} />
      )}
    </Section>
  );
}

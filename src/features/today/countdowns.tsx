/**
 * “Geri sayım” bölümü ve penceresi. Liste iki kaynaktan gelir: elle eklenen günler ve kariyer
 * başvurularındaki görüşme günleri. Görüşme buraya kopyalanmaz, her okumada başvurudan alınır;
 * tarihi başvuruda değişince burada da değişir ve satırı düzenleme penceresi yerine başvuruyu açar.
 */
import { useSuspendingLiveQuery } from 'dexie-react-hooks';
import { useState } from 'react';
import { Link } from 'react-router';
import { z } from 'zod';
import { db } from '@/db/db';
import type { Countdown } from '@/db/schema';
import { addDays, diffDays, formatDay, isDayKey, type DayKey } from '@/lib/dates';
import { useFormAction } from '@/lib/form';
import { newId } from '@/lib/random';
import { useToday } from '@/lib/time';
import { Button, IconButton } from '@/ui/button';
import { Dialog } from '@/ui/dialog';
import { TextField } from '@/ui/field';
import { Form } from '@/ui/form';
import { Empty, Section } from '@/ui/page';
import { toast } from '@/ui/toast';
import { upcoming, type Item } from './countdown-items';
import styles from './countdowns.module.css';

/** `min` yalnız tarih seçiciyi sınırlar, `noValidate` onu denetlemez; geçmiş gün burada elenir. */
const countdownSchema = (today: DayKey) =>
  z.object({
    title: z.string().trim().min(1, 'Neye sayıyoruz?').max(60),
    day: z
      .string()
      .refine(isDayKey, 'Bir gün seç.')
      .refine((day) => day >= today, 'Bugün ya da ileri bir gün seç.'),
  });

/** Üst çubuktaki “Ekle” menüsünden de açılır. */
export function CountdownDialog({ item, onClose }: { item?: Countdown; onClose: () => void }) {
  const today = useToday();
  const [state, action, pending] = useFormAction(countdownSchema(today), async (data) => {
    if (item) await db.countdowns.update(item.id, data);
    else await db.countdowns.add({ id: newId(), ...data });
    onClose();
  });
  return (
    <Dialog title={item ? 'Geri sayımı düzenle' : 'Yeni geri sayım'} onClose={onClose}>
      <Form action={action} errors={state.errors} className="stack">
        <TextField
          label="Ne"
          name="title"
          placeholder="Tatil, sınav, taşınma…"
          defaultValue={state.values.title ?? item?.title ?? ''}
          error={state.errors.title}
        />
        <TextField
          label="Gün"
          name="day"
          type="date"
          min={today}
          defaultValue={state.values.day ?? item?.day ?? addDays(today, 7)}
          error={state.errors.day}
        />
        <div className="row">
          <Button type="submit" variant="primary" disabled={pending}>
            {item ? 'Kaydet' : 'Ekle'}
          </Button>
          {item && (
            <Button
              variant="danger"
              onClick={async () => {
                onClose();
                await db.countdowns.delete(item.id);
                toast('Geri sayım silindi.', () => db.countdowns.put(item));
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

export function Countdowns() {
  const today = useToday();
  // Dexie sorgunun okuduğu iki tabloyu da izler; biri değişince liste tazelenir.
  const all = useSuspendingLiveQuery(async (): Promise<Item[]> => {
    const [countdowns, applications] = await Promise.all([
      db.countdowns.toArray(),
      db.applications.toArray(),
    ]);
    return [
      ...countdowns.map((countdown) => ({ ...countdown, countdown })),
      ...applications.flatMap(({ id, company, interviewOn }) =>
        interviewOn ? [{ id, title: `${company} görüşmesi`, day: interviewOn }] : [],
      ),
    ];
  }, ['countdowns']);
  const items = upcoming(all, today);
  const [dialog, setDialog] = useState<Countdown | 'new' | null>(null);

  return (
    <Section
      title="Geri sayım"
      tone="orange"
      actions={
        <IconButton icon="add" size="s" label="Geri sayım ekle" onClick={() => setDialog('new')} />
      }
    >
      {items.length === 0 ? (
        <Empty
          action={
            <Button size="s" onClick={() => setDialog('new')}>
              Gün ekle
            </Button>
          }
        >
          Beklediğin bir gün ekle. Başvurulardaki görüşme günleri buraya kendiliğinden gelir.
        </Empty>
      ) : (
        <ul className={styles.list}>
          {items.map((item) => {
            const left = diffDays(today, item.day);
            const { countdown } = item;
            return (
              <li key={item.id}>
                <span className={styles.left}>
                  <span className="numeral">{left}</span>
                  <span className="small">gün</span>
                </span>
                <span>
                  {countdown ? (
                    <button
                      type="button"
                      className={styles.name}
                      onClick={() => setDialog(countdown)}
                    >
                      {item.title}
                    </button>
                  ) : (
                    <Link to={`/kariyer/basvuru/${item.id}`} className={styles.name}>
                      {item.title}
                    </Link>
                  )}
                  <span className="muted small">
                    {left === 0 ? 'Bugün' : formatDay(item.day, 'long')}
                  </span>
                </span>
              </li>
            );
          })}
        </ul>
      )}
      {dialog && (
        <CountdownDialog
          {...(dialog !== 'new' && { item: dialog })}
          onClose={() => setDialog(null)}
        />
      )}
    </Section>
  );
}

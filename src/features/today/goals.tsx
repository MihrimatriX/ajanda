/**
 * “Günün hedefleri” bölümü: her hedefin bugünkü sayımı, çubuğu ve artırıp azaltan düğmeler.
 * Alışkanlıktan farkı sayılmasıdır: alışkanlık yapıldı ya da yapılmadı, hedef 5 / 8 bardaktır.
 */
import { useSuspendingLiveQuery } from 'dexie-react-hooks';
import { useState } from 'react';
import { z } from 'zod';
import { db } from '@/db/db';
import type { Goal } from '@/db/schema';
import { useFormAction } from '@/lib/form';
import { clamp, formatNumber, parseNumber } from '@/lib/numbers';
import { byOrder, nextOrder } from '@/lib/order';
import { newId } from '@/lib/random';
import { useToday } from '@/lib/time';
import { Button, IconButton } from '@/ui/button';
import { Dialog } from '@/ui/dialog';
import { TextField } from '@/ui/field';
import { Form } from '@/ui/form';
import { Empty, Section } from '@/ui/page';
import { addToGoal, deleteGoal, stepFor } from './goal-store';
import styles from './goals.module.css';

const schema = z.object({
  title: z.string().trim().min(1, 'Hedefe bir ad ver.').max(60),
  // `z.coerce.number()` değil: “1.250,5” gibi Türkçe yazımı `parseNumber` okur.
  target: z.string().transform((text, ctx) => {
    const value = parseNumber(text);
    if (value === null || value <= 0 || value > 1_000_000) {
      ctx.addIssue({ code: 'custom', message: '0’dan büyük bir sayı yaz.' });
      return z.NEVER;
    }
    return value;
  }),
  unit: z.string().trim().max(20),
});

function GoalDialog({ goal, onClose }: { goal?: Goal; onClose: () => void }) {
  const [state, action, pending] = useFormAction(schema, async (data) => {
    if (goal) await db.goals.update(goal.id, data);
    else {
      await db.transaction('rw', db.goals, async () => {
        const order = nextOrder(await db.goals.toArray());
        await db.goals.add({ id: newId(), order, ...data });
      });
    }
    onClose();
  });
  return (
    <Dialog title={goal ? 'Hedefi düzenle' : 'Yeni günlük hedef'} onClose={onClose}>
      <Form action={action} errors={state.errors} className="stack">
        <TextField
          label="Hedef"
          name="title"
          placeholder="Su, okuma, yürüyüş…"
          defaultValue={state.values.title ?? goal?.title ?? ''}
          error={state.errors.title}
        />
        <div className={styles.pair}>
          <TextField
            label="Günde ne kadar"
            name="target"
            inputMode="decimal"
            defaultValue={state.values.target ?? goal?.target ?? ''}
            error={state.errors.target}
          />
          <TextField
            label="Birim"
            name="unit"
            placeholder="bardak"
            defaultValue={state.values.unit ?? goal?.unit ?? ''}
            error={state.errors.unit}
          />
        </div>
        <div className="row">
          <Button type="submit" variant="primary" disabled={pending}>
            {goal ? 'Kaydet' : 'Ekle'}
          </Button>
          {goal && (
            <Button
              variant="danger"
              onClick={() => {
                onClose();
                void deleteGoal(goal);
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

export function Goals() {
  const today = useToday();
  const goals = useSuspendingLiveQuery(
    async () => (await db.goals.toArray()).toSorted(byOrder),
    ['goals'],
  );
  const values = useSuspendingLiveQuery(
    async () =>
      new Map(
        (await db.goalLogs.where('day').equals(today).toArray()).map((l) => [l.goalId, l.value]),
      ),
    // Gün anahtarın parçası: gece yarısı yeni günün sorgusu açılır, eski sayım görünmez.
    ['goalLogs', today],
  );
  const [dialog, setDialog] = useState<Goal | 'new' | null>(null);

  return (
    <Section
      title="Günün hedefleri"
      actions={
        <IconButton icon="add" size="s" label="Hedef ekle" onClick={() => setDialog('new')} />
      }
    >
      {goals.length === 0 ? (
        <Empty
          action={
            <Button size="s" onClick={() => setDialog('new')}>
              Hedef ekle
            </Button>
          }
        >
          Her gün tekrar eden, sayılabilen hedefler: 8 bardak su, 20 sayfa kitap. Sayaç gece yarısı
          sıfırlanır.
        </Empty>
      ) : (
        <ul className={styles.list}>
          {goals.map((goal) => {
            const value = values.get(goal.id) ?? 0;
            const step = stepFor(goal.target);
            const amount =
              `${formatNumber(value)} / ${formatNumber(goal.target)} ${goal.unit}`.trim();
            return (
              <li key={goal.id}>
                <button type="button" className={styles.name} onClick={() => setDialog(goal)}>
                  {goal.title}
                </button>
                <span className="tabular small">{amount}</span>
                <progress
                  aria-label={goal.title}
                  max={goal.target}
                  // Hedef aşılınca sayı büyümeyi sürdürür, çubuk dolu kalır.
                  value={clamp(value, 0, goal.target)}
                />
                <IconButton
                  size="s"
                  icon="minus"
                  label={`${goal.title}: ${formatNumber(step)} azalt`}
                  disabled={value <= 0}
                  onClick={() => addToGoal(goal.id, today, -step)}
                />
                <IconButton
                  size="s"
                  variant="plain"
                  icon="add"
                  label={`${goal.title}: ${formatNumber(step)} ekle`}
                  onClick={() => addToGoal(goal.id, today, step)}
                />
              </li>
            );
          })}
        </ul>
      )}
      {dialog && (
        <GoalDialog {...(dialog !== 'new' && { goal: dialog })} onClose={() => setDialog(null)} />
      )}
    </Section>
  );
}

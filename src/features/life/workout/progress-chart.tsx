/** Seçilen hareketin gün gün en ağır seti. Yalnız gösterir; iyi ya da kötü demez, hedef koymaz. */
import { useState } from 'react';
import type { Workout } from '@/db/schema';
import { formatDay } from '@/lib/dates';
import { formatNumber } from '@/lib/numbers';
import { lower } from '@/lib/text';
import { Columns } from '@/ui/charts/columns';
import { SelectField } from '@/ui/field';
import { Section } from '@/ui/page';
import { exerciseNames, progressOf } from './plan';

/** Dar ekranda sütunlar ince çizgiye dönmesin. */
const MAX_POINTS = 12;

export function ProgressChart({ workouts }: { workouts: readonly Workout[] }) {
  const names = exerciseNames(workouts);
  const [chosen, setChosen] = useState('');
  const name = names.find((item) => item === chosen) ?? names[0];
  if (name === undefined) return null;

  const { measure, points } = progressOf(workouts, name);
  const shown = points.slice(-MAX_POINTS);
  // Altıdan çok sütunda gün etiketleri üst üste biner; sondan başlayarak birer atlanır.
  const every = shown.length > 6 ? 2 : 1;
  const text = measure === 'weight' ? 'En ağır set' : 'En çok tekrar';
  return (
    <Section title="Gelişim">
      <SelectField label="Hareket" value={name} onChange={(event) => setChosen(event.target.value)}>
        {names.map((item) => (
          <option key={item}>{item}</option>
        ))}
      </SelectField>
      <p className="muted small">
        {text}, {points.length > MAX_POINTS ? `son ${MAX_POINTS} antrenman` : 'antrenman başına'}.
        Sayılar senin yazdıkların; burada hedef ya da öneri yok.
      </p>
      <Columns
        title={`${name}: ${lower(text)}`}
        series={[{ name: text, color: 'var(--accent)' }]}
        data={shown.map(({ day, value }, index) => ({
          tick: (shown.length - 1 - index) % every === 0 ? formatDay(day, 'short') : '',
          label: formatDay(day, 'full'),
          values: [value],
        }))}
        format={(value) =>
          measure === 'weight' ? `${formatNumber(value)} kg` : formatNumber(value)
        }
      />
    </Section>
  );
}

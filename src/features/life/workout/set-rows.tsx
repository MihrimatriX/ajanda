/**
 * Bir hareketin setleri: kilo, tekrar, “Tamam”. Süren antrenmanda ve bitmişi düzeltirken aynı satır
 * kullanılır.
 *
 * İlk sette değişen kilo, eski kiloyu taşıyan sonraki setlere de geçer (plan.ts, `setsToFollow`);
 * yoksa her antrenmanda aynı sayı üç kez yazılırdı. Alanlar denetimsiz olduğu için değişen satırın
 * kilo alanı yeni bir `key` ile baştan kurulur.
 */
import { useRef, useState } from 'react';
import type { WorkoutSet } from '@/db/schema';
import { formatNumber, parseNumber } from '@/lib/numbers';
import { Icon } from '@/ui/icon';
import { readCount } from '../recipes/rows';
import { SavedField } from '../recipes/saved-field';
import { setsToFollow } from './plan';
import { updateSets } from './workouts';
import styles from './set-rows.module.css';

const readReps = readCount(0, 999);

/** Boş alan “ağırlıksız” demektir. */
function readWeight(text: string): number | null | undefined {
  if (!text.trim()) return null;
  const value = parseNumber(text);
  return value !== null && value >= 0 && value <= 999 ? value : undefined;
}

export function SetRows({
  workoutId,
  sets,
  onDone,
}: {
  workoutId: string;
  sets: readonly WorkoutSet[];
  /** Set tamamlanınca; işaret geri alınınca çağrılmaz. */
  onDone?: (set: WorkoutSet) => void;
}) {
  /** Öbür satırdan gelen kilolar. `turn` aynı kilo ikinci kez gelse de alanı tazeler. */
  const [followed, setFollowed] = useState<
    ReadonlyMap<string, { weight: number | null; turn: number }>
  >(new Map());
  const before = useRef<number | null>(null);

  const passOn = (id: string, weight: number | null) => {
    if (weight === before.current) return;
    const ids = setsToFollow(sets, id, before.current);
    if (ids.length === 0) return;
    setFollowed((current) => {
      const next = new Map(current);
      for (const key of ids) next.set(key, { weight, turn: (current.get(key)?.turn ?? 0) + 1 });
      return next;
    });
    void updateSets(workoutId, ids, { weight });
  };

  return (
    <div className={styles.sets}>
      <p aria-hidden="true" className={`${styles.row} ${styles.names}`}>
        <span>Set</span>
        <span>Kilo</span>
        <span>Tekrar</span>
      </p>
      <ol>
        {sets.map((set, index) => {
          const name = `${index + 1}. set`;
          const follow = followed.get(set.id);
          const weight = follow ? follow.weight : set.weight;
          return (
            <li key={set.id}>
              <fieldset className={styles.row} data-done={set.done || undefined}>
                <legend className="sr-only">{name}</legend>
                <span aria-hidden="true" className="numeral">
                  {index + 1}
                </span>
                <SavedField
                  key={follow?.turn ?? 0}
                  label="Kilo"
                  hideLabel
                  inputMode="decimal"
                  placeholder="–"
                  initial={weight === null ? '' : formatNumber(weight)}
                  read={readWeight}
                  problem="Sayı yaz."
                  onSave={(value) => updateSets(workoutId, [set.id], { weight: value })}
                  onFocus={() => {
                    before.current = set.weight;
                  }}
                  onBlur={(event) => {
                    const value = readWeight(event.target.value);
                    if (value !== undefined) passOn(set.id, value);
                  }}
                />
                <SavedField
                  label="Tekrar"
                  hideLabel
                  inputMode="numeric"
                  initial={String(set.reps)}
                  read={readReps}
                  problem="Sayı yaz."
                  onSave={(reps) => updateSets(workoutId, [set.id], { reps })}
                />
                <label className={styles.done}>
                  <input
                    type="checkbox"
                    aria-label={`Tamam: ${name}`}
                    checked={set.done}
                    onChange={(event) => {
                      const done = event.target.checked;
                      void updateSets(workoutId, [set.id], { done });
                      if (done) onDone?.(set);
                    }}
                  />
                  <span>
                    {set.done && <Icon name="check" size={18} />}
                    Tamam
                  </span>
                </label>
              </fieldset>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/**
 * Programın düzenleme ekranı (`/yasam/antrenman?program=…`). Tarif gibi yazıldıkça kaydeder.
 * Değişiklik yapılmış antrenmanlara dokunmaz; onlar adlarını ve sayılarını kendilerinde taşır.
 */
import { useId, useState } from 'react';
import { useNavigate } from 'react-router';
import type { Program } from '@/db/schema';
import { focusOnMount } from '@/lib/focus';
import { newId } from '@/lib/random';
import { Button, ButtonLink } from '@/ui/button';
import { TextField } from '@/ui/field';
import { Empty, Section } from '@/ui/page';
import { toast } from '@/ui/toast';
import { RowActions } from '../recipes/row-actions';
import { moveRow, patchRow, readCount } from '../recipes/rows';
import { SavedField } from '../recipes/saved-field';
import { exerciseNames } from './plan';
import { changeProgram, deleteProgram, useWorkouts } from './workouts';
import styles from './workouts-page.module.css';

/** Yalnız ilk satırın başlangıcı; sonraki hareket bir öncekinin sayılarıyla gelir. */
const firstRow = { sets: 3, reps: 10, rest: 60 };

const numbers = [
  { key: 'sets', label: 'Set', read: readCount(1, 20), problem: '1–20' },
  { key: 'reps', label: 'Tekrar', read: readCount(1, 999), problem: '1–999' },
  { key: 'rest', label: 'Dinlenme, sn', read: readCount(0, 900), problem: '0–900' },
] as const;

export function ProgramEditor({ program }: { program: Program }) {
  const navigate = useNavigate();
  const nameList = useId();
  const names = exerciseNames(useWorkouts());
  /** Yeni eklenen hareket; imleç ona gider. */
  const [added, setAdded] = useState<string | null>(null);
  const { id, exercises } = program;
  const change = (next: (current: Program) => Partial<Program>) => void changeProgram(id, next);

  return (
    <article className={styles.editor} aria-label={`${program.title}, düzenleme`}>
      <header className={styles.editing}>
        <h2>Programı düzenle</h2>
        <ButtonLink to="/yasam/antrenman" replace variant="primary" icon="check">
          Bitti
        </ButtonLink>
      </header>
      <TextField
        label="Programın adı"
        autoComplete="off"
        maxLength={60}
        defaultValue={program.title}
        onChange={(event) => {
          const { value } = event.target;
          change(() => ({ title: value }));
        }}
      />
      <Section title="Hareketler">
        {exercises.length === 0 ? (
          <Empty>Yapacağın hareketleri sırayla ekle. Adları kendi kullandığın gibi yaz.</Empty>
        ) : (
          <ol>
            {exercises.map((exercise, index) => {
              const name = exercise.name || `${index + 1}. hareket`;
              return (
                <li key={exercise.id}>
                  <fieldset className={styles.exercise}>
                    <legend className="sr-only">{name}</legend>
                    <TextField
                      label={`${index + 1}. hareket`}
                      autoComplete="off"
                      list={nameList}
                      maxLength={60}
                      defaultValue={exercise.name}
                      ref={exercise.id === added ? focusOnMount : undefined}
                      onChange={(event) => {
                        const { value } = event.target;
                        change((p) => ({
                          exercises: patchRow(p.exercises, exercise.id, { name: value }),
                        }));
                      }}
                    />
                    <div className={styles.numbers}>
                      {numbers.map(({ key, label, read, problem }) => (
                        <SavedField
                          key={key}
                          label={label}
                          inputMode="numeric"
                          initial={String(exercise[key])}
                          read={read}
                          problem={`${problem} arası yaz.`}
                          onSave={(value) =>
                            change((p) => ({
                              exercises: patchRow(p.exercises, exercise.id, { [key]: value }),
                            }))
                          }
                        />
                      ))}
                    </div>
                    <div className={styles.rowActions}>
                      <RowActions
                        name={name}
                        index={index}
                        count={exercises.length}
                        onMove={(by) =>
                          change((p) => ({ exercises: moveRow(p.exercises, exercise.id, by) }))
                        }
                        onDelete={() => {
                          change((p) => ({
                            exercises: p.exercises.filter((row) => row.id !== exercise.id),
                          }));
                          toast(`Silindi: ${name}`, () =>
                            change((p) => ({
                              exercises: p.exercises.toSpliced(index, 0, exercise),
                            })),
                          );
                        }}
                      />
                    </div>
                  </fieldset>
                </li>
              );
            })}
          </ol>
        )}
        <datalist id={nameList}>
          {names.map((name) => (
            <option key={name}>{name}</option>
          ))}
        </datalist>
        <div className="row">
          <Button
            icon="add"
            onClick={() => {
              const row = newId();
              setAdded(row);
              change((p) => {
                const { sets, reps, rest } = p.exercises.at(-1) ?? firstRow;
                return { exercises: [...p.exercises, { id: row, name: '', sets, reps, rest }] };
              });
            }}
          >
            Hareket ekle
          </Button>
        </div>
      </Section>
      <footer className={styles.bottom}>
        <Button
          variant="quiet"
          icon="trash"
          onClick={async () => {
            await navigate('/yasam/antrenman', { replace: true });
            await deleteProgram(program);
          }}
        >
          Programı sil
        </Button>
      </footer>
    </article>
  );
}

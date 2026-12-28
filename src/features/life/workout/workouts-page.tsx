/**
 * `/yasam/antrenman`: yarım kalan antrenman, programlar, gelişim ve geçmiş. Yarım kalan en üsttedir;
 * salonda telefonu yeniden açan kişinin aradığı odur.
 */
import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { z } from 'zod';
import type { Program, Workout } from '@/db/schema';
import { formatDay, formatMinutes, formatMonth, monthOf, relativeDay } from '@/lib/dates';
import { useFormAction } from '@/lib/form';
import { useToday } from '@/lib/time';
import { Button, ButtonLink, IconButton } from '@/ui/button';
import { Dialog } from '@/ui/dialog';
import { TextField } from '@/ui/field';
import { Form } from '@/ui/form';
import { Empty, Section } from '@/ui/page';
import { doneCount, durationMinutes, readyExercises } from './plan';
import { ProgramEditor } from './program-editor';
import { ProgressChart } from './progress-chart';
import { addProgram, startWorkout, usePrograms, useWorkouts } from './workouts';
import styles from './workouts-page.module.css';

const schema = z.object({ title: z.string().trim().min(1, 'Programa bir ad ver.').max(60) });

/** Yalnız adı sorar; hareketler, açılan düzenleme ekranında eklenir. */
function ProgramDialog({ onClose }: { onClose: () => void }) {
  const navigate = useNavigate();
  const [state, action, pending] = useFormAction(schema, async ({ title }) => {
    const id = await addProgram(title);
    onClose();
    await navigate(`/yasam/antrenman?program=${id}`);
  });
  return (
    <Dialog title="Yeni program" onClose={onClose}>
      <Form action={action} errors={state.errors} className="stack">
        <TextField
          label="Programın adı"
          name="title"
          placeholder="Tüm vücut, pazartesi…"
          autoComplete="off"
          defaultValue={state.values.title ?? ''}
          error={state.errors.title}
        />
        <div className="row">
          <Button type="submit" variant="primary" disabled={pending}>
            Oluştur
          </Button>
        </div>
      </Form>
    </Dialog>
  );
}

function Unfinished({ workouts }: { workouts: readonly Workout[] }) {
  const today = useToday();
  return (
    <Section title="Yarım kalan" className={styles.unfinished}>
      <ul className={styles.rows}>
        {workouts.map(({ id, title, day, sets }, index) => (
          <li key={id}>
            <span>
              <strong>{title}</strong>
              <span className="muted small">
                {relativeDay(day, today)} başladın, {doneCount(sets)} / {sets.length} set tamam
              </span>
            </span>
            <ButtonLink
              to={`/yasam/antrenman/${id}`}
              variant={index === 0 ? 'primary' : 'plain'}
              icon="play"
              aria-label={`Devam et: ${title}`}
            >
              Devam et
            </ButtonLink>
          </li>
        ))}
      </ul>
    </Section>
  );
}

function ProgramRow({ program }: { program: Program }) {
  const navigate = useNavigate();
  const today = useToday();
  const exercises = readyExercises(program);
  const title = program.title || 'Adsız program';
  return (
    <li>
      <span>
        <strong>{title}</strong>
        <span className="muted small">
          {exercises.map(({ name }) => name).join(', ') || 'Henüz hareketi yok'}
        </span>
      </span>
      <span className={styles.programActions}>
        <IconButton
          icon="edit"
          label={`Düzenle: ${title}`}
          onClick={() => navigate(`?program=${program.id}`)}
        />
        <Button
          icon="play"
          aria-label={`Başla: ${title}`}
          disabled={exercises.length === 0}
          onClick={async () => {
            await navigate(`/yasam/antrenman/${await startWorkout(program, today)}`);
          }}
        >
          Başla
        </Button>
      </span>
    </li>
  );
}

/** İlk açılışta gösterilen antrenman sayısı; hepsi istenince açılır. */
const SHORT_HISTORY = 12;

function History({ workouts }: { workouts: readonly Workout[] }) {
  const [all, setAll] = useState(false);
  const shown = all ? workouts : workouts.slice(0, SHORT_HISTORY);
  return (
    <Section title="Geçmiş">
      {[...Map.groupBy(shown, ({ day }) => monthOf(day))].map(([month, items]) => (
        <div key={month} className={styles.month}>
          <h3>{formatMonth(month)}</h3>
          <ul>
            {items.map((workout) => {
              const minutes = durationMinutes(workout);
              return (
                <li key={workout.id}>
                  <Link to={`/yasam/antrenman/${workout.id}`}>
                    <span className={styles.day}>
                      <span className="numeral">{Number(workout.day.slice(8))}</span>
                      <span className="small">{formatDay(workout.day, 'weekdayShort')}</span>
                    </span>
                    <span>
                      <strong>{workout.title}</strong>
                      <span className="muted small">
                        {doneCount(workout.sets)} set
                        {minutes !== null && `, ${formatMinutes(minutes)}`}
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
      {!all && workouts.length > SHORT_HISTORY && (
        <div className="row">
          <Button onClick={() => setAll(true)}>
            Öbür {workouts.length - SHORT_HISTORY} antrenmanı göster
          </Button>
        </div>
      )}
    </Section>
  );
}

export function WorkoutsPage() {
  const programs = usePrograms();
  const workouts = useWorkouts();
  const [params] = useSearchParams();
  const [adding, setAdding] = useState(false);

  const edited = programs.find(({ id }) => id === params.get('program'));
  if (edited) return <ProgramEditor key={edited.id} program={edited} />;

  const unfinished = workouts.filter(({ finishedAt }) => finishedAt === null);
  const finished = workouts.filter(({ finishedAt }) => finishedAt !== null);
  return (
    <div className={styles.page} data-single={finished.length === 0 || undefined}>
      <div className={styles.main}>
        {unfinished.length > 0 && <Unfinished workouts={unfinished} />}
        <Section
          title="Programlar"
          actions={
            programs.length > 0 && (
              <Button icon="add" onClick={() => setAdding(true)}>
                Yeni program
              </Button>
            )
          }
        >
          {programs.length === 0 ? (
            <Empty
              action={
                <Button
                  variant={unfinished.length > 0 ? 'plain' : 'primary'}
                  onClick={() => setAdding(true)}
                >
                  İlk programı kur
                </Button>
              }
            >
              Hareketlerini, set ve tekrarlarını bir kez yaz. Antrenmanda her seti işaretlersin,
              dinlenme kendiliğinden sayar, geçen seferki kilon hazır gelir.
            </Empty>
          ) : (
            <ul className={styles.rows}>
              {programs.map((program) => (
                <ProgramRow key={program.id} program={program} />
              ))}
            </ul>
          )}
        </Section>
        <ProgressChart workouts={finished} />
      </div>
      {finished.length > 0 && <History workouts={finished} />}
      {adding && <ProgramDialog onClose={() => setAdding(false)} />}
    </div>
  );
}

/**
 * `/yasam/antrenman/:workoutId`: süren antrenman ve bitmiş antrenmanın özeti.
 *
 * Sürerken ekranda tek hareket durur; altındaki liste kalanları gösterir ve alet doluysa sırayı
 * değiştirmeye yarar. Hareketin son seti bitince sayfa kendiliğinden ilerlemez: son tekrar sayısı
 * çoğu kez o an düzeltilir, satır elin altından kaymamalı.
 */
import { useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import type { Workout } from '@/db/schema';
import { formatClock, formatDay } from '@/lib/dates';
import { Button, ButtonLink } from '@/ui/button';
import { Icon } from '@/ui/icon';
import { Empty, Section } from '@/ui/page';
import { useCountdown } from '../shared/countdown';
import { CountdownPanel } from '../shared/countdown-panel';
import { doneCount, durationMinutes, firstUnfinished, groupSets, setText } from './plan';
import { SetRows } from './set-rows';
import { addSet, deleteWorkout, finishWorkout, useProgram, useWorkout } from './workouts';
import styles from './workout-page.module.css';

/** Programı ya da hareketi silinmiş antrenmanda kullanılan dinlenme, saniye. */
const DEFAULT_REST = 60;

function Header({ workout }: { workout: Workout }) {
  const navigate = useNavigate();
  return (
    <header className={styles.head}>
      <ButtonLink to="/yasam/antrenman" variant="quiet" icon="left">
        Antrenman
      </ButtonLink>
      <Button
        variant="quiet"
        icon="trash"
        onClick={async () => {
          // Önce sayfadan çıkılır; yoksa bir an “Böyle bir antrenman yok” görünürdü.
          await navigate('/yasam/antrenman', { replace: true });
          await deleteWorkout(workout);
        }}
      >
        Sil
      </Button>
    </header>
  );
}

function Running({ workout }: { workout: Workout }) {
  const program = useProgram(workout.programId);
  const groups = groupSets(workout.sets);
  const [currentId, setCurrentId] = useState(() => firstUnfinished(groups)?.id);
  const countdown = useCountdown(`dinlenme:${workout.id}`);
  const top = useRef<HTMLParagraphElement>(null);

  const index = Math.max(
    0,
    groups.findIndex(({ id }) => id === currentId),
  );
  const current = groups[index];
  const next = groups[index + 1];
  const done = doneCount(workout.sets);
  const open = (id: string) => {
    setCurrentId(id);
    // Telefonda liste setlerin altındadır; seçilen hareket ekranın dışında açılmasın.
    top.current?.scrollIntoView({ block: 'nearest' });
  };
  const finish = async () => {
    countdown.stop();
    await finishWorkout(workout.id);
  };

  return (
    <article className={styles.page} aria-label={workout.title}>
      <Header workout={workout} />
      <div className={styles.now}>
        <p ref={top} className="muted">
          {workout.title}, başlangıç{' '}
          <span className="tabular">
            {formatClock(new Date(workout.startedAt))}, {done} / {workout.sets.length} set
          </span>
        </p>
        <p role="status" className="sr-only">
          {current && `${index + 1}. hareket: ${current.name}`}
        </p>
        {current && (
          <Section
            title={current.name}
            actions={
              <span className="muted tabular">
                {index + 1} / {groups.length}
              </span>
            }
          >
            <SetRows
              // Harekete göre: öbür hareketten kalan alanlar ve hatalar taşınmasın.
              key={current.id}
              workoutId={workout.id}
              sets={current.sets}
              onDone={() => {
                const rest =
                  program?.exercises.find(({ id }) => id === current.id)?.rest ?? DEFAULT_REST;
                // Son setten sonra dinlenmeye gerek yok. `done` bu dokunuştan önceki sayıdır.
                if (rest > 0 && done + 1 < workout.sets.length) countdown.start(rest);
                else countdown.stop();
              }}
            />
            <div className="row">
              <Button variant="quiet" icon="add" onClick={() => addSet(workout.id, current.id)}>
                Set ekle
              </Button>
            </div>
          </Section>
        )}

        {countdown.end === null ? (
          <p className={`muted ${styles.idle}`}>
            {done === 0
              ? 'Seti bitirince Tamam’a bas, dinlenme kendiliğinden saymaya başlar. Kilo boşsa ağırlıksız sayılır.'
              : done === workout.sets.length
                ? 'Bütün setler tamam.'
                : ''}
          </p>
        ) : (
          <div className={styles.rest}>
            <CountdownPanel
              countdown={countdown}
              end={countdown.end}
              label="Dinlenme"
              done="Dinlenme bitti."
              extra={15}
              stop="Geç"
            />
          </div>
        )}

        <div className={styles.buttons}>
          {next ? (
            <Button variant="primary" onClick={() => open(next.id)}>
              Sıradaki: {next.name}
            </Button>
          ) : (
            <Button variant="primary" icon="check" disabled={done === 0} onClick={finish}>
              Antrenmanı bitir
            </Button>
          )}
        </div>
      </div>

      <Section title="Hareketler">
        <ol className={styles.exercises}>
          {groups.map((group) => (
            <li key={group.id}>
              <button
                type="button"
                aria-current={group.id === current?.id ? 'step' : undefined}
                onClick={() => open(group.id)}
              >
                <span>{group.name}</span>
                <span className="tabular">
                  {doneCount(group.sets)} / {group.sets.length}
                </span>
                {doneCount(group.sets) === group.sets.length && <Icon name="check" />}
              </button>
            </li>
          ))}
        </ol>
        {next && (
          <div className="row">
            <Button disabled={done === 0} onClick={finish}>
              Burada bitir
            </Button>
          </div>
        )}
      </Section>
    </article>
  );
}

function Finished({ workout }: { workout: Workout }) {
  const [editing, setEditing] = useState(false);
  const minutes = durationMinutes(workout);
  return (
    <article className={styles.page} aria-label={workout.title}>
      <Header workout={workout} />
      <div className={styles.now}>
        <header>
          <h2 className={styles.title}>{workout.title}</h2>
          <p className="muted">
            {formatDay(workout.day, 'full')}, {formatDay(workout.day, 'weekday')}
          </p>
        </header>
        <div className={styles.facts}>
          <p>
            <span className="numeral">{doneCount(workout.sets)}</span> set
          </p>
          {minutes !== null && (
            <p>
              <span className="numeral">{minutes}</span> dakika
            </p>
          )}
        </div>
      </div>

      <Section
        title="Yapılanlar"
        actions={
          <Button
            variant={editing ? 'primary' : 'plain'}
            icon={editing ? 'check' : 'edit'}
            onClick={() => setEditing(!editing)}
          >
            {editing ? 'Bitti' : 'Düzelt'}
          </Button>
        }
      >
        {groupSets(workout.sets).map(({ id, name, sets }) => {
          const done = sets.filter((set) => set.done);
          return (
            <div key={id} className={styles.result}>
              <h3>{name}</h3>
              {editing ? (
                <SetRows workoutId={workout.id} sets={sets} />
              ) : done.length === 0 ? (
                <p className="muted">Yapılmadı</p>
              ) : (
                <ol className="tabular">
                  {done.map((set) => (
                    <li key={set.id}>{setText(set)}</li>
                  ))}
                </ol>
              )}
            </div>
          );
        })}
      </Section>
    </article>
  );
}

export function WorkoutPage() {
  const { workoutId = '' } = useParams();
  const workout = useWorkout(workoutId);
  if (!workout)
    return (
      <Empty action={<ButtonLink to="/yasam/antrenman">Antrenmanlara dön</ButtonLink>}>
        Böyle bir antrenman yok. Silinmiş olabilir.
      </Empty>
    );
  return (
    <>
      <title>{`${workout.title} · Ajanda`}</title>
      {workout.finishedAt === null ? (
        <Running key={workout.id} workout={workout} />
      ) : (
        <Finished key={workout.id} workout={workout} />
      )}
    </>
  );
}

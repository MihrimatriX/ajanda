/**
 * Odak sayfası (`/odak`): sayaç, cetvel, saat ve pil, bugünün kayıtları, süre ayarları.
 *
 * Bileşende sayaç durumu yoktur; düğmeler veritabanındaki `timer` kaydını `timer.ts`in işlevleriyle
 * değiştirir, ekran canlı sorgudan döner. `useSecond` sayfayı her saniye yeniden çizer; değişmeyen
 * bölümleri React Compiler önbellekten verdiği için elle `memo` ya da `useMemo` yazılmadı.
 */
import type { CSSProperties } from 'react';
import { updateDocument, useStoredDocument } from '@/db/db';
import type { Timer } from '@/db/schema';
import { formatClock, formatDuration, formatMinutes } from '@/lib/dates';
import { sum } from '@/lib/numbers';
import { useSecond, useToday } from '@/lib/time';
import { Button } from '@/ui/button';
import { Segmented, SelectField } from '@/ui/field';
import { Icon } from '@/ui/icon';
import { Empty, Page, Section } from '@/ui/page';
import { Slider } from '@/ui/slider';
import { useOpenTasks, useTasks } from '../today/tasks';
import { useSessionsOn } from './sessions';
import {
  goToPhase,
  pauseTimer,
  phaseNames,
  phaseSeconds,
  remainingSeconds,
  setMinutes,
  skipPhase,
  startTimer,
  type Phase,
} from './timer';
import { useBattery } from './use-battery';
import styles from './focus-page.module.css';

const phases = (['focus', 'short', 'long'] as const).map((value) => ({
  value,
  label: phaseNames[value],
}));
const limits: Record<Phase, { min: number; max: number }> = {
  focus: { min: 5, max: 90 },
  short: { min: 1, max: 30 },
  long: { min: 5, max: 60 },
};

/** Yeni hâl, okunduğu işlemin içinde hesaplanır; ekrandaki bayat kopyadan değil. */
const change = (next: (timer: Timer) => Timer) => updateDocument('timer', next);

/** Sürenin cetveli: her çizgi bir dakika, dolan kısım geçen süre. */
function Ruler({ minutes, progress }: { minutes: number; progress: number }) {
  return (
    <div
      aria-hidden="true"
      className={styles.ruler}
      style={{ '--minutes': minutes, '--progress': `${progress * 100}%` } as CSSProperties}
    >
      <div className={styles.elapsed} />
      <div className={styles.numbers}>
        {Array.from({ length: Math.floor(minutes / 5) + 1 }, (_, i) => (
          <span key={i} style={{ insetInlineStart: `${((i * 5) / minutes) * 100}%` }}>
            {i * 5}
          </span>
        ))}
      </div>
    </div>
  );
}

function Status({ timer, now }: { timer: Timer; now: number }) {
  const battery = useBattery();
  const clock = new Date(now);
  const seconds = String(clock.getSeconds()).padStart(2, '0');
  const end = new Date(now + remainingSeconds(timer, now) * 1000);
  return (
    <dl className={styles.status}>
      <div>
        <dt>Saat</dt>
        <dd className="tabular">
          {formatClock(clock)}
          <span className="muted">:{seconds}</span>
        </dd>
      </div>
      <div>
        <dt>{timer.endsAt === null ? 'Şimdi başlarsan biter' : 'Bitiş'}</dt>
        <dd className="tabular">{formatClock(end)}</dd>
      </div>
      {battery && (
        <div>
          <dt>Pil</dt>
          <dd className="tabular">
            %{battery.percent}
            {battery.charging && <span className="muted">, şarjda</span>}
          </dd>
        </div>
      )}
    </dl>
  );
}

export function FocusPage() {
  const timer = useStoredDocument('timer');
  const now = useSecond() * 1000;
  const today = useToday();
  const openTasks = useOpenTasks(today);
  const tasks = useTasks();
  const sessions = useSessionsOn(today);

  const running = timer.endsAt !== null;
  const remaining = remainingSeconds(timer, now);
  const total = phaseSeconds(timer);
  // Cihazın saati geri alınırsa kalan, toplamdan büyük olabilir; dolgu eksiye düşmesin.
  const progress = total === 0 ? 0 : Math.min(1, Math.max(0, 1 - remaining / total));
  const started = running || remaining < total;
  const titleOf = (id: string | null) =>
    id === null ? 'Görevsiz' : (tasks.find((task) => task.id === id)?.title ?? 'Silinmiş görev');

  return (
    <Page title="Odak">
      {/* React son eklenen `<title>`ı öne koyar; süre durunca `Page`in başlığı geri gelir. */}
      {running && (
        <title>{`${formatDuration(remaining)} ${phaseNames[timer.phase]} · Ajanda`}</title>
      )}
      <div className={styles.page}>
        {/* Mola başka renktedir: uzaktan bakınca hangi aşamada olduğun anlaşılır. */}
        <section
          aria-label="Süre"
          data-tone={timer.phase === 'focus' ? undefined : 'green'}
          className={styles.timer}
        >
          <Segmented
            label="Aşama"
            options={phases}
            value={timer.phase}
            onChange={(phase) => change((t) => goToPhase(t, phase))}
          />
          {/* `timer` rolü kendiliğinden okunmaz; ekran okuyucu her saniye konuşmaz. */}
          <p role="timer" className={`numeral ${styles.digits}`}>
            {formatDuration(remaining)}
          </p>
          <Ruler minutes={total / 60} progress={progress} />
          <div className="row">
            {running ? (
              <Button
                variant="primary"
                icon="pause"
                onClick={() => change((t) => pauseTimer(t, Date.now()))}
              >
                Duraklat
              </Button>
            ) : (
              <Button
                variant="primary"
                icon="play"
                onClick={() => change((t) => startTimer(t, Date.now()))}
              >
                {started ? 'Sürdür' : 'Başlat'}
              </Button>
            )}
            <Button icon="skip" onClick={() => skipPhase(Date.now())}>
              {timer.phase === 'focus' ? 'Bitir, molaya geç' : 'Molayı bitir'}
            </Button>
            {started && (
              <Button
                variant="quiet"
                icon="reset"
                onClick={() => change((t) => goToPhase(t, t.phase))}
              >
                Başa al
              </Button>
            )}
          </div>
          <Status timer={timer} now={now} />
        </section>

        <div className={styles.side}>
          <SelectField
            label="Süre hangi göreve yazılsın"
            value={timer.taskId ?? ''}
            onChange={(event) => {
              const { value } = event.target;
              void change((t) => ({ ...t, taskId: value || null }));
            }}
          >
            <option value="">Görevsiz</option>
            {/* Seçili görev bu arada bittiyse ya da silindiyse de görünür; süre hâlâ ona yazılır. */}
            {timer.taskId !== null && !openTasks.some(({ id }) => id === timer.taskId) && (
              <option value={timer.taskId}>{titleOf(timer.taskId)}</option>
            )}
            {openTasks.map((task) => (
              <option key={task.id} value={task.id}>
                {task.title}
              </option>
            ))}
          </SelectField>

          <Section title={`Bugün ${formatMinutes(sum(sessions.map((s) => s.minutes)))}`}>
            {sessions.length === 0 ? (
              <Empty>Biten her odak buraya ve seçtiğin göreve yazılır.</Empty>
            ) : (
              <ol className={styles.sessions}>
                {sessions.map((session) => (
                  <li key={session.id}>
                    <span className="tabular muted">
                      {formatClock(new Date(session.startedAt))}
                    </span>
                    <span>{titleOf(session.taskId)}</span>
                    <span className="tabular">{formatMinutes(session.minutes)}</span>
                  </li>
                ))}
              </ol>
            )}
          </Section>

          <details className={styles.settings}>
            <summary>
              <Icon name="settings" size={18} /> Süreler
            </summary>
            {phases.map(({ value, label }) => (
              <Slider
                key={value}
                label={label}
                {...limits[value]}
                value={timer.minutes[value]}
                format={(minutes) => `${minutes} dakika`}
                onChange={(minutes) => change((t) => setMinutes(t, value, minutes))}
              />
            ))}
          </details>
        </div>
      </div>
    </Page>
  );
}

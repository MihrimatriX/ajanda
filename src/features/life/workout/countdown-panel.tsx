/** Sayacın ekrandaki hâli: büyük rakam, süre ekleme ve kapatma. */
import { formatDuration } from '@/lib/dates';
import { Button } from '@/ui/button';
import { useWakeLock } from '../recipes/wake-lock';
import { useSecondsLeft, type Countdown } from './countdown';
import styles from './countdown-panel.module.css';

export function CountdownPanel({
  countdown,
  end,
  label,
  done,
  extra,
  stop,
}: {
  countdown: Countdown;
  /** `countdown.end`in dolu hâli; panel yalnız sayaç varken çizilir. */
  end: number;
  label: string;
  /** Bitince yazılan ve ekran okuyucuya okunan cümle. */
  done: string;
  /** Bir dokunuşla eklenen süre, saniye. */
  extra: number;
  /** Bitmeden kapatan düğmenin adı. */
  stop: string;
}) {
  const left = useSecondsLeft(end);
  const running = left > 0;
  // Ekran kilitlenirse tarayıcı zili çalamaz.
  useWakeLock(running);
  return (
    <section aria-label={label} className={styles.panel}>
      <div>
        {running && (
          <>
            <span className="muted small">{label}</span>
            <p role="timer" aria-label={label} className={`numeral ${styles.digits}`}>
              {formatDuration(left)}
            </p>
          </>
        )}
        <p role="status" className={styles.done}>
          {!running && done}
        </p>
      </div>
      <div className={styles.actions}>
        <Button onClick={() => countdown.extend(extra)}>
          +{extra < 60 ? `${extra} sn` : `${extra / 60} dk`}
        </Button>
        <Button onClick={countdown.stop}>{running ? stop : 'Kapat'}</Button>
      </div>
    </section>
  );
}

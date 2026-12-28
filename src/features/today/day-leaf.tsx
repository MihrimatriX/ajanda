/** Bugün sayfasının köşesindeki takvim yaprağı. Veri okumaz; günü üst bileşenden alır. */
import { dayOfYear, daysInYear, formatDay, isoWeek, weekdayIndex, type DayKey } from '@/lib/dates';
import styles from './day-leaf.module.css';

/** Duvar takviminin yaprağı: günün numarası, ayı, haftası. Pazar kırmızıdır. */
export function DayLeaf({ day }: { day: DayKey }) {
  const left = daysInYear(day) - dayOfYear(day);
  return (
    // `|| undefined`: React `false`u "false" diye yazar ve CSS'teki [data-sunday] her gün tutardı.
    <div className={styles.leaf} data-sunday={weekdayIndex(day) === 6 || undefined}>
      <h1>
        <span className={styles.month}>{formatDay(day, 'monthYear')}</span>
        <span className={`numeral ${styles.number}`}>{Number(day.slice(8))}</span>
        <span className={styles.weekday}>{formatDay(day, 'weekday')}</span>
      </h1>
      <p className="small muted tabular">
        {isoWeek(day)}. hafta, yılın {dayOfYear(day)}. günü
        <br />
        {left === 0 ? 'Yılın son günü' : `Yıl sonuna ${left} gün`}
      </p>
    </div>
  );
}

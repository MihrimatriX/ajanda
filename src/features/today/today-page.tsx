/**
 * Bugün sayfası; uygulamanın açılış adresi (`/`). Yalnız yerleşimi kurar: gün yaprağı, ortada
 * görevler ve alışkanlıklar, yanda hedefler, geri sayım ve alıntı.
 *
 * Bölümler verilerini buradan almaz, her biri kendi canlı sorgusunu açar. Tek bir sorguda
 * toplansaydı bir bardak su saymak bütün sayfayı yeniden çizerdi.
 */
import { useToday } from '@/lib/time';
import { formatDay } from '@/lib/dates';
import { Countdowns } from './countdowns';
import { DayLeaf } from './day-leaf';
import { Goals } from './goals';
import { Habits } from './habits';
import { Quote } from './quote';
import { TaskList } from './task-list';
import { WeatherLine } from './weather-line';
import styles from './today-page.module.css';

export function TodayPage() {
  const today = useToday();
  return (
    <div className={styles.page}>
      {/* Ortak `Page` kullanılmadı: h1 yaprağın içindedir, belge başlığı da burada yazılır. */}
      <title>{`${formatDay(today, 'long')} · Ajanda`}</title>
      <div className={styles.leaf}>
        <DayLeaf day={today} />
        <WeatherLine />
      </div>
      <div className={styles.main}>
        <TaskList />
        <Habits />
      </div>
      <aside className={styles.side} aria-label="Günün geri kalanı">
        <Goals />
        <Countdowns />
        <Quote />
      </aside>
    </div>
  );
}

/**
 * `/ozet`: kullanıcının kendi kayıtlarından dört sayı ve altı grafik. Dönem adrestedir
 * (`?donem=7`); sayfa yenilenince kalır, varsayılan 30 gün adrese yazılmaz.
 *
 * Dönem değişince sorgu anahtarı da değişir ve `Summary` yeni veriyi beklerken askıya alınır. React
 * Router adresi transition içinde değiştirdiği için bu sırada eski grafikler ekranda kalır.
 */
import { useSuspendingLiveQuery } from 'dexie-react-hooks';
import type { ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router';
import { formatMinutes, type DayKey } from '@/lib/dates';
import { formatMoneyShort, formatNumber, percent } from '@/lib/numbers';
import { useToday } from '@/lib/time';
import { Bars } from '@/ui/charts/bars';
import { Columns } from '@/ui/charts/columns';
import { Segmented } from '@/ui/field';
import { Empty, Page, Section } from '@/ui/page';
import type { Tone } from '@/ui/tone';
import { byCategory } from '../money/entries';
import {
  bucketsOf,
  focusByTask,
  habitRate,
  lastMonths,
  loadSummary,
  periods,
  previousRange,
  total,
  type Bucket,
  type Dated,
  type Period,
} from './summary';
import styles from './summary-page.module.css';

const options = [
  { value: '7', label: '7 gün' },
  { value: '30', label: '30 gün' },
  { value: '90', label: '3 ay' },
] as const;
const isPeriod = (value: string | null): value is Period =>
  periods.some((period) => period === value);

/**
 * Tek dizili grafik, konusunun rengindedir: odak gül, görev mor. Gelir ve gider yan yana durduğu için iki sabit renk alır.
 */
const ACCENT = 'var(--accent)';

/** Önceki dönem sıfırsa yüzde yazılmaz; sıfıra göre artışın yüzdesi yoktur. */
function change(now: number, before: number): string {
  if (before === 0) return now === 0 ? 'Kayıt yok' : 'Önceki dönemde kayıt yok';
  const difference = Math.round(((now - before) / before) * 100);
  if (difference === 0) return 'Önceki dönemle aynı';
  return `Önceki döneme göre %${formatNumber(Math.abs(difference))} ${difference > 0 ? 'fazla' : 'az'}`;
}

function Fact({
  tone,
  label,
  value,
  note,
}: {
  tone: Tone;
  label: string;
  value: string;
  note: string;
}) {
  return (
    <div data-tone={tone}>
      <dt>{label}</dt>
      <dd>
        <strong className="numeral">{value}</strong>
        <span className="muted small">{note}</span>
      </dd>
    </div>
  );
}

/** Tek dizili sütun grafik. Dönemde hiç değer yoksa boş eksen yerine ne yapılacağını yazar. */
function History({
  tone,
  title,
  name,
  rows,
  buckets,
  format,
  empty,
}: {
  tone: Tone;
  title: string;
  name: string;
  rows: readonly Dated[];
  buckets: readonly Bucket[];
  format: (value: number) => string;
  empty: ReactNode;
}) {
  const data = buckets.map(({ from, to, tick, label }) => ({
    tick,
    label,
    values: [total(rows, from, to)],
  }));
  return (
    <Section title={title} tone={tone}>
      {data.some(({ values }) => (values[0] ?? 0) > 0) ? (
        <Columns title={title} data={data} series={[{ name, color: ACCENT }]} format={format} />
      ) : (
        <Empty>{empty}</Empty>
      )}
    </Section>
  );
}

function Summary({ period, today }: { period: Period; today: DayKey }) {
  const buckets = bucketsOf(period, today);
  const from = buckets[0]?.from ?? today;
  const before = previousRange(from, today);
  const data = useSuspendingLiveQuery(
    () => loadSummary(before.from, today),
    ['summary', before.from, today],
  );

  const inRange = ({ day }: { day: DayKey }) => day >= from && day <= today;
  const focus = data.sessions.map(({ day, minutes }) => ({ day, value: minutes }));
  const finished = data.finished.flatMap(({ doneDay }) =>
    doneDay ? { day: doneDay, value: 1 } : [],
  );
  const spending = data.entries
    .filter(({ kind }) => kind === 'expense')
    .map(({ day, amount }) => ({ day, value: amount }));
  const reviews = data.reviews.filter(inRange);
  const compare = (rows: readonly Dated[]) =>
    [total(rows, from, today), total(rows, before.from, before.to)] as const;

  const [focusNow, focusBefore] = compare(focus);
  const [finishedNow, finishedBefore] = compare(finished);
  const [spendingNow, spendingBefore] = compare(spending);

  const categories = byCategory(data.entries.filter(inRange));
  const tasks = focusByTask(data.sessions.filter(inRange), data.titles);
  const months = lastMonths(data.entries, today);
  const habits = data.habits.flatMap((habit) => {
    const done = new Set(
      data.habitLogs.filter((log) => log.habitId === habit.id).map(({ day }) => day),
    );
    // Dönemde planlı günü olmayan alışkanlık %0 gibi görünmesin, hiç gösterilmez.
    const value = habitRate(habit, done, from, today);
    return value === null ? [] : { label: habit.title, value };
  });

  return (
    <>
      <dl className={styles.facts}>
        <Fact
          tone="rose"
          label="Odak"
          value={formatMinutes(focusNow)}
          note={change(focusNow, focusBefore)}
        />
        <Fact
          tone="violet"
          label="Biten görev"
          value={formatNumber(finishedNow)}
          note={change(finishedNow, finishedBefore)}
        />
        <Fact
          tone="orange"
          label="Harcama"
          value={formatMoneyShort(spendingNow)}
          note={change(spendingNow, spendingBefore)}
        />
        <Fact
          tone="blue"
          label="Kart tekrarı"
          value={formatNumber(reviews.length)}
          note={
            reviews.length > 0
              ? `%${percent(reviews.filter(({ remembered }) => remembered).length, reviews.length)} hatırlandı`
              : 'Kayıt yok'
          }
        />
      </dl>
      <div className={styles.grid}>
        <History
          tone="rose"
          title="Odak süresi"
          name="Odak"
          rows={focus}
          buckets={buckets}
          format={formatMinutes}
          empty={
            <>
              Bu dönemde odak kaydı yok. <Link to="/odak">Odak</Link> sayacı her turu buraya yazar.
            </>
          }
        />
        <History
          tone="violet"
          title="Biten görevler"
          name="Biten görev"
          rows={finished}
          buckets={buckets}
          format={(value) => formatNumber(value)}
          empty={
            <>
              Bu dönemde biten görev yok. <Link to="/">Bugün</Link>’e bir görev ekle.
            </>
          }
        />
        <Section title="Süre nereye gitti">
          {tasks.length > 0 ? (
            <Bars bars={tasks} format={formatMinutes} />
          ) : (
            <Empty>Odaklanırken görev seçersen dağılımı burada görürsün.</Empty>
          )}
        </Section>
        <Section title="Alışkanlıklar">
          {habits.length > 0 ? (
            <Bars bars={habits} full={100} format={(value) => `%${value}`} />
          ) : (
            <Empty>Alışkanlıkların planlı günlerinin yüzde kaçını tuttuğun burada görünür.</Empty>
          )}
        </Section>
        <Section title="Harcama kategorileri">
          {categories.length > 0 ? (
            <Bars
              bars={categories.map(({ category, amount }) => ({ label: category, value: amount }))}
              format={formatMoneyShort}
            />
          ) : (
            <Empty>
              Bu dönemde harcama yok. <Link to="/para">Para</Link> sayfasından ekle.
            </Empty>
          )}
        </Section>
        <Section title="Son altı ay, gelir ve gider">
          {months.some(({ values }) => values.some((value) => value > 0)) ? (
            <Columns
              title="Son altı ay, gelir ve gider"
              layout="grouped"
              data={months}
              series={[
                { name: 'Gelir', color: 'var(--chart-1)' },
                { name: 'Gider', color: 'var(--chart-2)' },
              ]}
              format={formatMoneyShort}
            />
          ) : (
            <Empty>Gelir ve gider kaydı girince aylar burada yan yana durur.</Empty>
          )}
        </Section>
      </div>
    </>
  );
}

export function SummaryPage() {
  const today = useToday();
  const [params, setParams] = useSearchParams();
  const asked = params.get('donem');
  const period = isPeriod(asked) ? asked : '30';
  return (
    <Page
      title="Özet"
      actions={
        <Segmented
          label="Dönem"
          options={options}
          value={period}
          onChange={(value) => setParams(value === '30' ? {} : { donem: value }, { replace: true })}
        />
      }
    >
      <Summary period={period} today={today} />
    </Page>
  );
}

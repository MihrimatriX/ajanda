/**
 * Birikim (`/para/birikim`): dört sürgü ve yıllara göre sütun grafik. Sürgüler tek bir `savings`
 * belgesine her harekette yazar; “Kaydet” düğmesi yoktur, sayfaya dönünce son değerler durur.
 */
import { updateDocument, useStoredDocument } from '@/db/db';
import type { Savings } from '@/db/schema';
import { formatMoneyShort, formatNumber } from '@/lib/numbers';
import { Columns } from '@/ui/charts/columns';
import { Section } from '@/ui/page';
import { Slider } from '@/ui/slider';
import { effectiveRate, growSavings } from './savings';
import styles from './savings-page.module.css';

/** `formatMoneyShort` kuruş bekler, buradaki değerler TL'dir. */
const lira = (value: number) => formatMoneyShort(value * 100);
const compact = new Intl.NumberFormat('tr-TR', { notation: 'compact', maximumFractionDigits: 1 });
const series = [
  { name: 'Yatırdığın', color: 'var(--chart-1)' },
  { name: 'Getirisi', color: 'var(--chart-2)' },
];

export function SavingsPage() {
  const savings = useStoredDocument('savings');
  const years = growSavings(savings);
  const last = years.at(-1);
  const set = (key: keyof Savings) => (value: number) =>
    updateDocument('savings', (current) => ({ ...current, [key]: value }));

  return (
    <div className={styles.page}>
      <Section title="Birikim hesabı">
        <div className={styles.sliders}>
          <Slider
            label="Başlangıç"
            min={0}
            max={1_000_000}
            step={5000}
            value={savings.initial}
            format={lira}
            onChange={set('initial')}
          />
          <Slider
            label="Her ay"
            min={0}
            max={100_000}
            step={500}
            value={savings.monthly}
            format={lira}
            onChange={set('monthly')}
          />
          <Slider
            label="Yıllık oran"
            min={0}
            max={60}
            step={0.5}
            value={savings.annualRate}
            format={(v) => `%${formatNumber(v, 1)}`}
            onChange={set('annualRate')}
          />
          <Slider
            label="Süre"
            min={1}
            max={30}
            value={savings.years}
            format={(v) => `${v} yıl`}
            onChange={set('years')}
          />
        </div>
        <p className="muted small">
          Oran her ay işler; yıllık karşılığı %{formatNumber(effectiveRate(savings.annualRate), 1)}.
          Vergi kesintisi ve enflasyon hesaba girmez, yani bugünün alım gücüyle sonuç daha küçüktür.
        </p>
      </Section>
      <div className="stack">
        {last && (
          <p className={styles.result} aria-live="polite">
            <span>{savings.years} yıl sonra</span>
            <strong className="numeral">{lira(last.paid + last.interest)}</strong>
            <span className="muted">
              {lira(last.paid)} yatırdığın, {lira(last.interest)} getirisi
            </span>
          </p>
        )}
        <Columns
          title="Yıllara göre birikim"
          series={series}
          data={years.map(({ year, paid, interest }) => ({
            // On iki yıldan uzun sürede eksene yalnız beşin katları sığar; tam ad `label`da durur.
            tick: years.length <= 12 || year % 5 === 0 ? String(year) : '',
            label: `${year}. yıl`,
            values: [paid, interest],
          }))}
          format={lira}
          formatTick={(value) => compact.format(value)}
        />
      </div>
    </div>
  );
}

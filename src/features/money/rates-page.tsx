/**
 * Kur (`/para/kur`): solda çevirici, sağda girilen kurlar ve kur formu. Çeviricinin alanları
 * kaydedilmez, state'te durur. Kurun anahtarı para birimi kodudur: aynı kod yeniden girilince
 * üstüne yazılır, geçmiş kurlar tutulmaz.
 */
import { useState } from 'react';
import { z } from 'zod';
import { db } from '@/db/db';
import type { Rate } from '@/db/schema';
import { formatDay, isDayKey, relativeDay, type DayKey } from '@/lib/dates';
import { useFormAction } from '@/lib/form';
import { formatNumber, parseNumber } from '@/lib/numbers';
import { useToday } from '@/lib/time';
import { Button, IconButton } from '@/ui/button';
import { SelectField, TextField } from '@/ui/field';
import { Form } from '@/ui/form';
import { Empty, Section } from '@/ui/page';
import { toast } from '@/ui/toast';
import { convert, isStale, useRates } from './rates';
import styles from './rates-page.module.css';

/** Kurun günü ileri olamaz; `max` yalnız tarih seçiciyi sınırlar, `noValidate` onu denetlemez. */
const rateSchema = (today: DayKey) =>
  z.object({
    code: z
      .string()
      .trim()
      // `toLocaleUpperCase('tr')` değil: “inr” yazınca “İNR” olurdu.
      .transform((text) => text.toUpperCase())
      .pipe(
        z
          .string()
          .regex(/^[A-Z]{3}$/, 'Üç harfli kod yaz: USD, EUR, GBP…')
          .refine((code) => code !== 'TRY', 'Kurlar zaten TL karşılığıdır.'),
      ),
    value: z.string().transform((text, context) => {
      const value = parseNumber(text);
      if (value !== null && value > 0) return value;
      context.addIssue({ code: 'custom', message: '1 birimin TL karşılığını yaz.' });
      return z.NEVER;
    }),
    day: z
      .string()
      .refine(isDayKey, 'Geçerli bir tarih seç.')
      .refine((day) => day <= today, 'Henüz gelmemiş bir günün kuru olmaz.'),
  });

function RateForm() {
  const today = useToday();
  const [state, action, pending] = useFormAction(rateSchema(today), (rate) => db.rates.put(rate));
  return (
    <Form action={action} errors={state.errors} className={styles.form}>
      <TextField
        label="Para birimi"
        name="code"
        placeholder="USD"
        autoComplete="off"
        maxLength={3}
        defaultValue={state.values.code ?? ''}
        error={state.errors.code}
      />
      <TextField
        label="1 birim kaç TL"
        name="value"
        inputMode="decimal"
        autoComplete="off"
        defaultValue={state.values.value ?? ''}
        error={state.errors.value}
      />
      <TextField
        label="Hangi günün kuru"
        name="day"
        type="date"
        max={today}
        defaultValue={state.values.day ?? today}
        error={state.errors.day}
      />
      <Button type="submit" variant="primary" disabled={pending}>
        Kaydet
      </Button>
    </Form>
  );
}

function Converter({ rates }: { rates: Rate[] }) {
  const today = useToday();
  const [amount, setAmount] = useState('100');
  const [chosenFrom, setFrom] = useState(rates[0]?.code ?? 'TRY');
  const [chosenTo, setTo] = useState('TRY');
  const codes = ['TRY', ...rates.map(({ code }) => code)];
  // Seçili kur aşağıdaki listeden silinebilir; silinmiş kod yerine TL görünür ve hesaba girer.
  const from = codes.includes(chosenFrom) ? chosenFrom : 'TRY';
  const to = codes.includes(chosenTo) ? chosenTo : 'TRY';
  const value = parseNumber(amount);
  const result = value === null ? null : convert(value, from, to, rates);
  const options = codes.map((code) => <option key={code}>{code}</option>);

  return (
    <div className="stack">
      <div className={styles.converter}>
        <TextField
          label="Tutar"
          inputMode="decimal"
          autoComplete="off"
          value={amount}
          onChange={(event) => setAmount(event.target.value)}
        />
        <SelectField label="Bundan" value={from} onChange={(event) => setFrom(event.target.value)}>
          {options}
        </SelectField>
        <IconButton
          icon="reset"
          label="Yönü değiştir"
          onClick={() => {
            setFrom(to);
            setTo(from);
          }}
        />
        <SelectField label="Buna" value={to} onChange={(event) => setTo(event.target.value)}>
          {options}
        </SelectField>
      </div>
      {/* `<output>` canlı bölgedir; tutar değişince sonuç ekran okuyucuya duyurulur. */}
      <output className={styles.result}>
        {result ? (
          <>
            <strong className="numeral">{formatNumber(result.value)}</strong> <span>{to}</span>
            <span className={isStale(result.day, today) ? styles.stale : 'muted'}>
              {formatDay(result.day, 'full')} kuruyla
              {isStale(result.day, today) && '. Eski bir kur, tazelemek isteyebilirsin.'}
            </span>
          </>
        ) : (
          <span className="muted">
            {from === to ? 'İki farklı para birimi seç.' : 'Bir tutar yaz.'}
          </span>
        )}
      </output>
    </div>
  );
}

export function RatesPage() {
  const today = useToday();
  const rates = useRates();
  return (
    <div className={styles.page}>
      <Section title="Çevir">
        {rates.length === 0 ? <Empty>Önce bir kur gir.</Empty> : <Converter rates={rates} />}
      </Section>
      <Section title="Girdiğin kurlar">
        <p className="muted small">
          Uygulama hiçbir sunucuya bağlanmaz, o yüzden kuru sen girersin. Günün resmî kurlarını{' '}
          <a href="https://www.tcmb.gov.tr" target="_blank" rel="noreferrer">
            Merkez Bankası’nın sitesinde
          </a>{' '}
          bulabilirsin. Aynı kodu yeniden kaydedersen eskisinin yerine geçer.
        </p>
        <ul className={styles.rates}>
          {rates.map((rate) => (
            <li key={rate.code}>
              <strong>{rate.code}</strong>
              <span className="tabular">{formatNumber(rate.value, 4)} TL</span>
              <span className={isStale(rate.day, today) ? styles.stale : 'muted small'}>
                {relativeDay(rate.day, today)}
              </span>
              <IconButton
                icon="trash"
                size="s"
                label={`Sil: ${rate.code}`}
                onClick={async () => {
                  await db.rates.delete(rate.code);
                  toast(`${rate.code} kuru silindi.`, () => db.rates.put(rate));
                }}
              />
            </li>
          ))}
        </ul>
        <RateForm />
      </Section>
    </div>
  );
}

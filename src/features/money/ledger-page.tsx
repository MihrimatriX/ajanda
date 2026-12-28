/**
 * Bu ay (`/para`): ayın toplamları, gün gün kayıtlar, kategori çubukları ve bütçeler.
 *
 * Gösterilen ay state'te değil adrestedir (`?ay=2026-11`): geri tuşu önceki görüntülenen aya döner,
 * sayfa yenilenince ay korunur. Adresteki ay geçersizse içinde bulunulan ay gösterilir.
 */
import { useState } from 'react';
import { useSearchParams } from 'react-router';
import type { Budget, Entry } from '@/db/schema';
import { addMonths, formatDay, formatMonth, isMonthKey, monthOf } from '@/lib/dates';
import { formatMoney, formatMoneyShort, moneyToInput, percent, type Kurus } from '@/lib/numbers';
import { useToday } from '@/lib/time';
import { Button, IconButton } from '@/ui/button';
import { Bars } from '@/ui/charts/bars';
import { Dialog } from '@/ui/dialog';
import { TextField } from '@/ui/field';
import { Form } from '@/ui/form';
import { Empty, Section } from '@/ui/page';
import { amountField } from './amount';
import {
  byCategory,
  byDay,
  categories,
  saveBudgets,
  totalsOf,
  useBudgets,
  useMonthEntries,
} from './entries';
import { EntryDialog } from './entry-dialog';
import styles from './ledger-page.module.css';

const budgetField = amountField('Sıfırdan büyük bir tutar yaz ya da boş bırak.');

function BudgetDialog({ budgets, onClose }: { budgets: readonly Budget[]; onClose: () => void }) {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const save = async (formData: FormData) => {
    const limits: Record<string, Kurus | null> = {};
    const invalid: Record<string, string> = {};
    for (const category of categories.expense) {
      const value = formData.get(category);
      const text = typeof value === 'string' ? value.trim() : '';
      const limit = text ? budgetField.safeParse(text) : null;
      limits[category] = limit?.data ?? null;
      if (limit?.error) invalid[category] = limit.error.issues[0]?.message ?? '';
    }
    setErrors(invalid);
    if (Object.keys(invalid).length > 0) return;
    await saveBudgets(limits);
    onClose();
  };
  return (
    <Dialog title="Aylık bütçeler" onClose={onClose}>
      {/* onSubmit, action değil: hatada React alanları sıfırlamasın, on alan baştan yazılmasın. */}
      <Form
        errors={errors}
        className="stack"
        onSubmit={(event) => {
          event.preventDefault();
          void save(new FormData(event.currentTarget));
        }}
      >
        <p className="muted">Boş bıraktığın kategoriye sınır konmaz.</p>
        <div className={styles.budgets}>
          {categories.expense.map((category) => {
            const limit = budgets.find((budget) => budget.category === category)?.limit;
            return (
              <TextField
                key={category}
                label={category}
                name={category}
                inputMode="decimal"
                defaultValue={limit ? moneyToInput(limit) : ''}
                error={errors[category]}
              />
            );
          })}
        </div>
        <Button type="submit" variant="primary">
          Kaydet
        </Button>
      </Form>
    </Dialog>
  );
}

/** Çubuğun altındaki yazı; aşımı yalnız renk değil söz de anlatır. */
function budgetNote(amount: Kurus, limit: Kurus | undefined) {
  if (limit === undefined) return undefined;
  return amount > limit
    ? `Bütçeyi ${formatMoneyShort(amount - limit)} aştın`
    : `Bütçe ${formatMoneyShort(limit)}, %${percent(amount, limit)} doldu`;
}

export function LedgerPage() {
  const thisMonth = monthOf(useToday());
  const [params, setParams] = useSearchParams();
  const asked = params.get('ay') ?? '';
  const month = isMonthKey(asked) ? asked : thisMonth;
  const entries = useMonthEntries(month);
  const budgets = useBudgets();
  const [dialog, setDialog] = useState<'new' | 'budgets' | Entry | null>(null);

  const totals = totalsOf(entries);
  const spent = byCategory(entries);
  // Bütçesi olup hiç harcanmamış kategori de sıfır çubukla görünür.
  const bars = [
    ...spent,
    ...budgets
      .filter((b) => !spent.some((s) => s.category === b.category))
      .map((b) => ({ category: b.category, amount: 0 })),
  ].map(({ category, amount }) => {
    const limit = budgets.find((b) => b.category === category)?.limit;
    return { label: category, value: amount, limit, note: budgetNote(amount, limit) };
  });

  const goTo = (next: string) => setParams(next === thisMonth ? {} : { ay: next });
  const close = () => setDialog(null);

  return (
    <>
      <div className={styles.head}>
        <div className={styles.month}>
          <IconButton icon="left" label="Önceki ay" onClick={() => goTo(addMonths(month, -1))} />
          <h2 aria-live="polite">{formatMonth(month)}</h2>
          <IconButton icon="right" label="Sonraki ay" onClick={() => goTo(addMonths(month, 1))} />
          {month !== thisMonth && (
            <Button size="s" variant="quiet" onClick={() => goTo(thisMonth)}>
              Bu aya dön
            </Button>
          )}
        </div>
        <Button variant="primary" icon="add" onClick={() => setDialog('new')}>
          Kayıt ekle
        </Button>
      </div>

      <dl className={styles.totals}>
        <div data-tone="green">
          <dt>Gelir</dt>
          <dd className="numeral">{formatMoneyShort(totals.income)}</dd>
        </div>
        <div data-tone="orange">
          <dt>Gider</dt>
          <dd className="numeral">{formatMoneyShort(totals.expense)}</dd>
        </div>
        <div data-tone="blue" data-negative={totals.left < 0 || undefined}>
          <dt>{totals.left < 0 ? 'Açık' : 'Kalan'}</dt>
          <dd className="numeral">{formatMoneyShort(Math.abs(totals.left))}</dd>
        </div>
      </dl>

      <div className={styles.columns}>
        <Section title="Kayıtlar">
          {entries.length === 0 ? (
            <Empty>Bu ayda kayıt yok.</Empty>
          ) : (
            byDay(entries).map((group) => (
              <div key={group.day} className={styles.day}>
                <h3>{formatDay(group.day, 'long')}</h3>
                <ul>
                  {group.entries.map((entry) => (
                    <li key={entry.id}>
                      <button type="button" onClick={() => setDialog(entry)}>
                        <span>
                          {entry.memo || entry.category}
                          {entry.memo && <span className="muted small"> {entry.category}</span>}
                        </span>
                        <span className="tabular">
                          {entry.kind === 'income' && '+'}
                          {formatMoney(entry.amount)}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ))
          )}
        </Section>
        <Section
          title="Nereye gitti"
          actions={
            <Button size="s" onClick={() => setDialog('budgets')}>
              Bütçeler
            </Button>
          }
        >
          {bars.length === 0 ? (
            <Empty>Harcama yazınca kategorilere göre burada toplanır.</Empty>
          ) : (
            <Bars bars={bars} format={formatMoneyShort} />
          )}
        </Section>
      </div>

      {dialog === 'budgets' && <BudgetDialog budgets={budgets} onClose={close} />}
      {dialog === 'new' && (
        // Başka bir aya bakarken eklenen kayıt o ayın ilk gününü önerir; bugün önerilseydi kayıt
        // bakılan ayda görünmezdi.
        <EntryDialog
          {...(month !== thisMonth && { initial: { day: `${month}-01` } })}
          onClose={close}
        />
      )}
      {dialog !== null && typeof dialog === 'object' && (
        <EntryDialog entry={dialog} onClose={close} />
      )}
    </>
  );
}

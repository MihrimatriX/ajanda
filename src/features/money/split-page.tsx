/**
 * Bölüşme (`/para/bolusme`): kişiler, ödenen kalemler, bahşiş ve kimin kime ödeyeceği.
 *
 * Hesap, tablolara bölünmeden tek `bill` belgesinde durur: hep bütün olarak okunur ve “Geri al”
 * eski belgeyi olduğu gibi yazar. Bedeli, aynı anda yalnız bir hesap tutulabilmesidir. Paylar
 * kayda girmez, her çizimde `split.ts` ile yeniden hesaplanır.
 */
import { useState } from 'react';
import { z } from 'zod';
import { emptyDocuments, updateDocument, useStoredDocument, writeDocument } from '@/db/db';
import type { Bill } from '@/db/schema';
import { copyText } from '@/lib/files';
import { useFormAction } from '@/lib/form';
import { formatMoney } from '@/lib/numbers';
import { newId } from '@/lib/random';
import { Button, IconButton } from '@/ui/button';
import { Checkbox, SelectField, TextField } from '@/ui/field';
import { Form } from '@/ui/form';
import { Empty, Section } from '@/ui/page';
import { Slider } from '@/ui/slider';
import { toast } from '@/ui/toast';
import { amountField } from './amount';
import { EntryDialog } from './entry-dialog';
import { billTotal, settle, shares, sharersOf } from './split';
import styles from './split-page.module.css';

const change = (next: (bill: Bill) => Bill) => updateDocument('bill', next);

const personSchema = z.object({ name: z.string().trim().min(1, 'Bir ad yaz.').max(40) });
const itemSchema = z.object({
  title: z.string().trim().max(60),
  amount: amountField('Tutarı yaz.'),
  paidBy: z.string().min(1),
});

function People({ bill }: { bill: Bill }) {
  const [state, action] = useFormAction(personSchema, ({ name }) =>
    change((b) => ({ ...b, people: [...b.people, { id: newId(), name }] })),
  );
  // Kişi, ödediği kalemlerle birlikte çıkar. Yalnız onun payı olan bir kalemde `sharedBy` boşalır;
  // o kalem kalan herkese bölünür (bkz. `sharersOf`).
  const remove = (id: string) =>
    change((b) => ({
      ...b,
      people: b.people.filter((person) => person.id !== id),
      items: b.items
        .filter((item) => item.paidBy !== id)
        .map((item) => ({ ...item, sharedBy: item.sharedBy.filter((sharer) => sharer !== id) })),
    }));
  return (
    <Section title="Kimler var">
      {bill.people.length > 0 && (
        <ul className={styles.people}>
          {bill.people.map(({ id, name }) => (
            <li key={id}>
              {name}
              <IconButton
                icon="close"
                size="s"
                label={`Çıkar: ${name}`}
                onClick={async () => {
                  await remove(id);
                  toast(`${name} ve ödediği kalemler çıkarıldı.`, () =>
                    writeDocument('bill', bill),
                  );
                }}
              />
            </li>
          ))}
        </ul>
      )}
      <Form action={action} errors={state.errors} className={styles.inline}>
        <TextField
          label="Kişi ekle"
          name="name"
          autoComplete="off"
          defaultValue={state.values.name ?? ''}
          error={state.errors.name}
        />
        <Button type="submit" icon="add">
          Ekle
        </Button>
      </Form>
    </Section>
  );
}

function Items({ bill }: { bill: Bill }) {
  const [state, action] = useFormAction(itemSchema, ({ title, amount, paidBy }) =>
    change((b) => ({
      ...b,
      items: [
        ...b.items,
        {
          id: newId(),
          title: title || 'Harcama',
          amount,
          paidBy,
          // O anki kişiler yazılır; sonradan eklenen kişi eski kalemlere kendiliğinden girmez.
          sharedBy: b.people.map(({ id }) => id),
        },
      ],
    })),
  );
  const toggle = (itemId: string, personId: string) =>
    change((b) => ({
      ...b,
      items: b.items.map((item) => {
        if (item.id !== itemId) return item;
        const sharers = sharersOf(item, b.people);
        const sharedBy = sharers.includes(personId)
          ? sharers.filter((id) => id !== personId)
          : [...sharers, personId];
        // Kalem sahipsiz kalamaz; son kişi kaldırılmaz.
        return sharedBy.length === 0 ? item : { ...item, sharedBy };
      }),
    }));
  const nameOf = (id: string) => bill.people.find((person) => person.id === id)?.name ?? '';

  return (
    <Section title="Neler ödendi">
      <ul className={styles.items}>
        {bill.items.map((item) => (
          <li key={item.id}>
            <span>
              <strong>{item.title}</strong>{' '}
              <span className="muted">{nameOf(item.paidBy)} ödedi</span>
            </span>
            <span className="tabular">{formatMoney(item.amount)}</span>
            <IconButton
              icon="trash"
              size="s"
              label={`Sil: ${item.title}`}
              onClick={() =>
                change((b) => ({ ...b, items: b.items.filter(({ id }) => id !== item.id) }))
              }
            />
            <fieldset className={styles.sharers}>
              <legend className="sr-only">{item.title} kimler arasında bölünsün</legend>
              {bill.people.map(({ id, name }) => (
                <Checkbox
                  key={id}
                  label={name}
                  checked={sharersOf(item, bill.people).includes(id)}
                  onChange={() => toggle(item.id, id)}
                />
              ))}
            </fieldset>
          </li>
        ))}
      </ul>
      <Form action={action} errors={state.errors} className={styles.inline}>
        <TextField
          label="Ne"
          name="title"
          autoComplete="off"
          placeholder="Akşam yemeği"
          defaultValue={state.values.title ?? ''}
        />
        <TextField
          label="Tutar (₺)"
          name="amount"
          inputMode="decimal"
          autoComplete="off"
          defaultValue={state.values.amount ?? ''}
          error={state.errors.amount}
        />
        <SelectField
          // React, `<select>`te sonradan değişen `defaultValue`yu uygulamaz; alan yeniden kurulur.
          key={`${state.saved}-${state.values.paidBy}`}
          label="Kim ödedi"
          name="paidBy"
          defaultValue={state.values.paidBy}
        >
          {bill.people.map(({ id, name }) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </SelectField>
        <Button type="submit" icon="add">
          Ekle
        </Button>
      </Form>
      <Slider
        label="Bahşiş"
        min={0}
        max={30}
        value={bill.tipPercent}
        format={(value) => `%${value}`}
        onChange={(tipPercent) => change((b) => ({ ...b, tipPercent }))}
      />
    </Section>
  );
}

function Result({ bill }: { bill: Bill }) {
  const [adding, setAdding] = useState<{ amount: number; memo: string } | null>(null);
  const all = shares(bill);
  const transfers = settle(all);
  const nameOf = (id: string) => bill.people.find((person) => person.id === id)?.name ?? '';
  const memo = bill.items
    .map((item) => item.title)
    .join(', ')
    // Kayıt penceresinde açıklama en çok 120 karakterdir.
    .slice(0, 110);

  const copy = async () => {
    const lines = [
      `Toplam ${formatMoney(billTotal(bill))}`,
      ...all.map(({ id, owes }) => `${nameOf(id)}: ${formatMoney(owes)}`),
      '',
      ...transfers.map(
        ({ from, to, amount }) => `${nameOf(from)}, ${nameOf(to)} kişisine ${formatMoney(amount)}`,
      ),
    ];
    toast(
      (await copyText(lines.join('\n')))
        ? 'Özet kopyalandı.'
        : 'Tarayıcı kopyalamaya izin vermedi.',
    );
  };

  return (
    <Section
      title={`Toplam ${formatMoney(billTotal(bill))}`}
      actions={
        <Button size="s" icon="copy" onClick={copy}>
          Özeti kopyala
        </Button>
      }
    >
      <div className={styles.scroll}>
        <table className={styles.shares}>
          <caption className="sr-only">Kişi başına pay</caption>
          <thead>
            <tr>
              <th scope="col">Kişi</th>
              <th scope="col">Payı</th>
              <th scope="col">Ödediği</th>
              <th scope="col">
                <span className="sr-only">Kayda ekle</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {all.map(({ id, owes, paid }) => (
              <tr key={id}>
                <th scope="row">{nameOf(id)}</th>
                <td>{formatMoney(owes)}</td>
                <td>{formatMoney(paid)}</td>
                <td>
                  {owes > 0 && (
                    <Button
                      size="s"
                      variant="quiet"
                      onClick={() => setAdding({ amount: owes, memo })}
                    >
                      Harcamama yaz<span className="sr-only">: {nameOf(id)}</span>
                    </Button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div>
        <h3>Kim kime ödesin</h3>
        {transfers.length === 0 ? (
          <p className="muted">Kimsenin kimseye borcu yok.</p>
        ) : (
          <ul className={styles.transfers}>
            {transfers.map(({ from, to, amount }) => (
              <li key={`${from}-${to}`}>
                <span>
                  {nameOf(from)} <span aria-hidden="true">→</span>
                  <span className="sr-only">öder, alan</span> {nameOf(to)}
                </span>
                <strong className="tabular">{formatMoney(amount)}</strong>
              </li>
            ))}
          </ul>
        )}
      </div>
      {adding && (
        <EntryDialog
          initial={{ ...adding, kind: 'expense', category: 'Yemek' }}
          onClose={() => setAdding(null)}
        />
      )}
    </Section>
  );
}

export function SplitPage() {
  const bill = useStoredDocument('bill');
  const empty = bill.people.length === 0 && bill.items.length === 0;
  return (
    <div className={styles.page}>
      <div className="stack">
        <People bill={bill} />
        {bill.people.length >= 2 ? (
          <Items bill={bill} />
        ) : (
          <Empty>En az iki kişi ekle; sonra kimin neyi ödediğini yaz.</Empty>
        )}
      </div>
      <div className="stack">
        {bill.items.length > 0 && <Result bill={bill} />}
        {!empty && (
          <Button
            variant="quiet"
            icon="reset"
            onClick={async () => {
              await writeDocument('bill', emptyDocuments.bill);
              toast('Hesap temizlendi.', () => writeDocument('bill', bill));
            }}
          >
            Yeni hesaba başla
          </Button>
        )}
      </div>
    </div>
  );
}

/**
 * Harcama ve gelir penceresi: ekleme, düzenleme, silme. Üç yerden açılır: Bu ay sayfası, üst
 * çubuktaki “Ekle” menüsü ve Bölüşme'deki “Harcamama yaz” (alanlar `initial` ile dolu gelir).
 */
import { useState } from 'react';
import { z } from 'zod';
import type { Entry } from '@/db/schema';
import { isDayKey } from '@/lib/dates';
import { useFormAction } from '@/lib/form';
import { formatMoney, moneyToInput } from '@/lib/numbers';
import { useToday } from '@/lib/time';
import { Button } from '@/ui/button';
import { Dialog } from '@/ui/dialog';
import { Segmented, SelectField, TextField } from '@/ui/field';
import { Form } from '@/ui/form';
import { toast } from '@/ui/toast';
import { amountField } from './amount';
import { categories, deleteEntry, saveEntry } from './entries';

const schema = z.object({
  amount: amountField(),
  category: z.string().min(1),
  memo: z.string().trim().max(120, 'En çok 120 karakter.'),
  day: z.string().refine(isDayKey, 'Geçerli bir tarih seç.'),
});

const kinds = [
  { value: 'expense', label: 'Harcama' },
  { value: 'income', label: 'Gelir' },
] as const;

export function EntryDialog({
  entry,
  initial,
  onClose,
}: {
  entry?: Entry;
  /** Yeni kayıtta alanların ilk değerleri. */
  initial?: Partial<Omit<Entry, 'id'>>;
  onClose: () => void;
}) {
  const today = useToday();
  const start = { ...initial, ...entry };
  // Tür state'te, çünkü kategori listesi form gönderilmeden ona göre değişir.
  const [kind, setKind] = useState<Entry['kind']>(start.kind ?? 'expense');
  const [state, action, pending] = useFormAction(schema, async (data) => {
    await saveEntry({ ...data, kind }, entry?.id);
    onClose();
    if (!entry)
      toast(`${formatMoney(data.amount)} ${kind === 'expense' ? 'harcama' : 'gelir'} yazıldı.`);
  });
  const options = categories[kind];
  const category = state.values.category ?? start.category;
  const title = entry ? 'Kaydı düzenle' : 'Yeni kayıt';

  return (
    <Dialog title={title} onClose={onClose}>
      <Form action={action} errors={state.errors} className="stack">
        <Segmented label="Tür" options={kinds} value={kind} onChange={setKind} />
        <TextField
          label="Tutar (₺)"
          name="amount"
          inputMode="decimal"
          autoComplete="off"
          defaultValue={state.values.amount ?? (start.amount ? moneyToInput(start.amount) : '')}
          error={state.errors.amount}
        />
        <SelectField
          // React, `<select>`te sonradan değişen `defaultValue`yu uygulamaz; alan yeniden kurulur.
          key={`${kind}-${category}`}
          label="Kategori"
          name="category"
          defaultValue={category && options.includes(category) ? category : options[0]}
        >
          {options.map((name) => (
            <option key={name}>{name}</option>
          ))}
        </SelectField>
        <TextField
          label="Açıklama (isteğe bağlı)"
          name="memo"
          autoComplete="off"
          defaultValue={state.values.memo ?? start.memo ?? ''}
          error={state.errors.memo}
        />
        <TextField
          label="Gün"
          name="day"
          type="date"
          defaultValue={state.values.day ?? start.day ?? today}
          error={state.errors.day}
        />
        <div className="row">
          <Button type="submit" variant="primary" disabled={pending}>
            {entry ? 'Kaydet' : 'Ekle'}
          </Button>
          {entry && (
            <Button
              variant="danger"
              onClick={async () => {
                onClose();
                await deleteEntry(entry);
              }}
            >
              Sil
            </Button>
          )}
        </div>
      </Form>
    </Dialog>
  );
}

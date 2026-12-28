/**
 * Görev penceresi: üst çubuktaki “Ekle” menüsünden yeni görev, listede görevin adına basınca
 * düzenleme. Bugün sayfasındaki tek satırlık ekleme bunu açmaz (bkz. task-list.tsx, `AddLine`).
 *
 * Alanlar denetimsizdir. React, form Action'ı bitince formu sıfırlar; o yüzden hatalı gönderimde
 * yazılanlar `state.values` ile `defaultValue`ya geri verilir. Bölümdeki öbür
 * pencereler de böyledir.
 */
import { z } from 'zod';
import type { Task } from '@/db/schema';
import { addDays, isDayKey } from '@/lib/dates';
import { useFormAction } from '@/lib/form';
import { useToday } from '@/lib/time';
import { Button } from '@/ui/button';
import { Dialog } from '@/ui/dialog';
import { TextField } from '@/ui/field';
import { Form } from '@/ui/form';
import { toast } from '@/ui/toast';
import { addTask, updateTask } from './tasks';

const schema = z.object({
  title: z.string().trim().min(1, 'Görevin adını yaz.').max(200, 'En çok 200 karakter.'),
  // Boş gün hata değildir: görev “Sonra” listesine gider.
  day: z
    .string()
    .refine((value) => value === '' || isDayKey(value), 'Geçerli bir tarih seç.')
    .transform((value) => value || null),
});

/** `task` verilirse düzenler, verilmezse yeni görev ekler. */
export function TaskDialog({ task, onClose }: { task?: Task; onClose: () => void }) {
  const today = useToday();
  const [state, action, pending] = useFormAction(schema, async ({ title, day }) => {
    if (task) await updateTask(task.id, { title, day });
    else {
      await addTask(title, day);
      // Pencere her sayfadan açılabilir; görevin nereye gittiği ekranda görünmeyebilir.
      toast(day !== null && day <= today ? 'Görev Bugün listesinde.' : 'Görev Sonra listesinde.');
    }
    onClose();
  });

  return (
    <Dialog title={task ? 'Görevi düzenle' : 'Yeni görev'} onClose={onClose}>
      <Form action={action} errors={state.errors} className="stack">
        <TextField
          label="Görev"
          name="title"
          defaultValue={state.values.title ?? task?.title ?? ''}
          error={state.errors.title}
          autoComplete="off"
        />
        <TextField
          label="Gün"
          name="day"
          type="date"
          defaultValue={state.values.day ?? (task ? (task.day ?? '') : today)}
          error={state.errors.day}
          hint={`Boş bırakırsan Sonra listesine gider. Yarın: ${addDays(today, 1).split('-').toReversed().join('.')}`}
        />
        <Button type="submit" variant="primary" disabled={pending}>
          {task ? 'Kaydet' : 'Ekle'}
        </Button>
      </Form>
    </Dialog>
  );
}

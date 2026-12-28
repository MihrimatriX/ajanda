/**
 * Üst çubuktaki “Ekle”: hangi sayfada olursan ol yeni görev, para kaydı, geri sayım ya da not.
 *
 * Yeni form yazılmaz, bölümlerin kendi pencereleri açılır; denetim ve kayıt kuralları tek yerde
 * kalır. Bedeli: bu üç pencerenin kodu kabukla birlikte, ilk açılışta iner.
 */
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { EntryDialog } from '@/features/money/entry-dialog';
import { createNote } from '@/features/notebook/notes';
import { CountdownDialog } from '@/features/today/countdowns';
import { TaskDialog } from '@/features/today/task-form';
import type { IconName } from '@/ui/icon';
import { Menu, MenuItem } from '@/ui/menu';

type DialogName = 'task' | 'entry' | 'countdown';

const dialogs: readonly { name: DialogName; label: string; icon: IconName }[] = [
  { name: 'task', label: 'Görev', icon: 'check' },
  { name: 'entry', label: 'Harcama ya da gelir', icon: 'money' },
  { name: 'countdown', label: 'Geri sayım', icon: 'today' },
];

export function QuickAdd({ className }: { className?: string | undefined }) {
  const navigate = useNavigate();
  const [dialog, setDialog] = useState<DialogName | null>(null);
  const close = () => setDialog(null);

  return (
    <>
      <Menu label="Ekle" icon="add" className={className}>
        {dialogs.map(({ name, label, icon }) => (
          <MenuItem key={name} icon={icon} onSelect={() => setDialog(name)}>
            {label}
          </MenuItem>
        ))}
        {/* Notun penceresi yok: boş not hemen yazılır, defterde açılır. */}
        <MenuItem
          icon="notebook"
          onSelect={async () => navigate(`/defter/${await createNote('text')}`)}
        >
          Not
        </MenuItem>
      </Menu>
      {/* Kapanan pencere sökülür; bir sonraki açılışta alanlar kendiliğinden boştur. */}
      {dialog === 'task' && <TaskDialog onClose={close} />}
      {dialog === 'entry' && <EntryDialog onClose={close} />}
      {dialog === 'countdown' && <CountdownDialog onClose={close} />}
    </>
  );
}

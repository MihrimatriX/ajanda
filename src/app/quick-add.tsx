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
import { Disclosure } from '@/ui/disclosure';
import { Icon, type IconName } from '@/ui/icon';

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
      <Disclosure label="Ekle" icon="add" className={className}>
        {(hide) => (
          <>
            {dialogs.map(({ name, label, icon }) => (
              <button
                key={name}
                type="button"
                onClick={() => {
                  hide();
                  setDialog(name);
                }}
              >
                <Icon name={icon} />
                {label}
              </button>
            ))}
            {/* Notun penceresi yok: boş not hemen yazılır, defterde açılır. */}
            <button
              type="button"
              onClick={async () => {
                hide();
                await navigate(`/defter/${await createNote('text')}`);
              }}
            >
              <Icon name="notebook" />
              Not
            </button>
          </>
        )}
      </Disclosure>
      {/* Kapanan pencere sökülür; bir sonraki açılışta alanlar kendiliğinden boştur. */}
      {dialog === 'task' && <TaskDialog onClose={close} />}
      {dialog === 'entry' && <EntryDialog onClose={close} />}
      {dialog === 'countdown' && <CountdownDialog onClose={close} />}
    </>
  );
}

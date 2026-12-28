/**
 * Test ve hikâye bölümlerinin ortak bileşenleri: liste satırı, ad penceresi, satırı taşıyıp silen
 * düğmeler ve “Denetim” listesi. İki bölüm aynı işi yapar (hazırla, denetle, dene), aynı görünür.
 */
import type { ReactNode } from 'react';
import { z } from 'zod';
import { useFormAction } from '@/lib/form';
import { Button, IconButton } from '@/ui/button';
import { Dialog } from '@/ui/dialog';
import { TextField } from '@/ui/field';
import { Form } from '@/ui/form';
import { Section } from '@/ui/page';
import { paragraphsOf, type Issue } from './maker';
import styles from './maker-parts.module.css';

/** Kullanıcının yazdığı metin; boş satır yeni paragraftır. */
export function Paragraphs({ text }: { text: string }) {
  // oxlint-disable-next-line react/no-array-index-key -- paragrafın durumu yoktur; aynı metin iki kez geçebilir, metin anahtar olamaz
  return paragraphsOf(text).map((part, i) => <p key={i}>{part}</p>);
}

export function Rows({ children }: { children: ReactNode }) {
  return <ul className={styles.rows}>{children}</ul>;
}

/** Bir test ya da hikâye: adı, kısa bilgisi, sağda düğmeleri. */
export function Row({
  title,
  about,
  children,
}: {
  title: string;
  about: string;
  children: ReactNode;
}) {
  return (
    <li>
      <span className={styles.name}>
        <strong>{title}</strong>
        <span className="muted small">{about}</span>
      </span>
      <span className="row">{children}</span>
    </li>
  );
}

const schema = z.object({
  title: z
    .string()
    .trim()
    .min(1, 'Bir ad yaz; sonra değiştirebilirsin.')
    .max(80, 'En çok 80 harf.'),
});

/** Yeni kaydın adını sorar. `onCreate` kaydı açıp düzenleyiciye götürür. */
export function TitleDialog({
  title,
  placeholder,
  onCreate,
  onClose,
}: {
  title: string;
  placeholder: string;
  onCreate: (title: string) => Promise<unknown>;
  onClose: () => void;
}) {
  const [state, action, pending] = useFormAction(schema, (data) => onCreate(data.title));
  return (
    <Dialog title={title} onClose={onClose}>
      <Form action={action} errors={state.errors} className="stack">
        <TextField
          label="Adı"
          name="title"
          placeholder={placeholder}
          autoComplete="off"
          defaultValue={state.values.title ?? ''}
          error={state.errors.title}
        />
        <div className="row">
          <Button type="submit" variant="primary" disabled={pending}>
            Oluştur
          </Button>
        </div>
      </Form>
    </Dialog>
  );
}

/** Yukarı, aşağı, sil. `onDelete` verilmezse (en az sayıya inildiyse) silme düğmesi çizilmez. */
export function RowActions({
  name,
  first,
  last,
  onMove,
  onDelete,
}: {
  /** Düğmelerin adında geçer: “Yukarı taşı: Soru 2”. */
  name: string;
  first: boolean;
  last: boolean;
  onMove: (by: -1 | 1) => void;
  onDelete?: (() => void) | undefined;
}) {
  return (
    <div className={styles.actions}>
      <IconButton
        size="s"
        icon="up"
        label={`Yukarı taşı: ${name}`}
        disabled={first}
        onClick={() => onMove(-1)}
      />
      <IconButton
        size="s"
        icon="down"
        label={`Aşağı taşı: ${name}`}
        disabled={last}
        onClick={() => onMove(1)}
      />
      {onDelete && <IconButton size="s" icon="trash" label={`Sil: ${name}`} onClick={onDelete} />}
    </div>
  );
}

/** Yeni başlanan kayıtta her şey eksiktir; liste uzayıp gözü korkutmasın. */
const SHOWN = 5;

/** Eksiklerin listesi; satıra basınca düzeltilecek alana gidilir. */
export function CheckList<T extends Issue>({
  issues,
  done,
  onOpen,
}: {
  issues: readonly T[];
  /** Eksik kalmayınca görünen cümle. */
  done: string;
  onOpen: (issue: T) => void;
}) {
  return (
    <Section title="Denetim">
      {issues.length === 0 ? (
        <p className="muted">{done}</p>
      ) : (
        <ul className={styles.issues}>
          {issues.slice(0, SHOWN).map((issue) => (
            <li key={`${issue.place} ${issue.message}`}>
              <button type="button" onClick={() => onOpen(issue)}>
                {issue.message}
              </button>
            </li>
          ))}
          {issues.length > SHOWN && (
            <li className="muted small">ve {issues.length - SHOWN} eksik daha</li>
          )}
        </ul>
      )}
    </Section>
  );
}

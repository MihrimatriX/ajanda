/**
 * Sürükleyerek sıralama: Bugün'deki görevler (iki liste) ve başvuru panosu (beş sütun).
 *
 * dnd-kit 0.5 kullanılıyor; 1.0 öncesi olduğu için arayüzü değişebilir. Bu yüzden projede yalnız bu
 * dosya onu içe aktarır, sayfalar kendi üç bileşenimizi görür. Tarayıcının kendi sürükleme olayları
 * seçilmedi: klavyeyle çalışmazlar, dokunmatikte tarayıcıdan tarayıcıya değişirler.
 * Sürükleme tek yol değildir; satırların seçenek listesinde aynı işi yapan düğmeler de vardır.
 */
import { CollisionPriority } from '@dnd-kit/abstract';
import { Accessibility } from '@dnd-kit/dom';
import { move } from '@dnd-kit/helpers';
import {
  DragDropProvider,
  useDroppable,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from '@dnd-kit/react';
import { useSortable } from '@dnd-kit/react/sortable';
import { useRef, useState, type ComponentProps, type ReactNode } from 'react';
import styles from './sortable-lists.module.css';

/** Liste anahtarı → sıralı kimlikler. Kayıtların kendisi değil, yalnız sırası dolaşır. */
export type Lists<K extends string> = Readonly<Record<K, readonly string[]>>;
type AccessibilityOptions = NonNullable<ConstructorParameters<typeof Accessibility>[1]>;
type MutableLists<K extends string> = Record<K, string[]>;

const silent = () => undefined;

const copy = <K extends string>(lists: Lists<K>): MutableLists<K> =>
  Object.fromEntries(
    Object.entries<readonly string[]>(lists).map(([key, ids]) => [key, [...ids]]),
  ) as MutableLists<K>;

/**
 * Bir ya da birkaç liste arasında sürükleme. Sıra, sürüklerken burada tutulur ve bırakınca
 * `onSave` ile kaydedilir; kayıt değişince (başka sekme, geri al) buradaki kopya tazelenir.
 */
export function SortableLists<K extends string>({
  lists,
  nameOf,
  listNames,
  onSave,
  children,
}: {
  lists: Lists<K>;
  /** Kaydın ekran okuyucuya söylenecek adı. */
  nameOf: (id: string) => string;
  listNames: Readonly<Record<K, string>>;
  onSave: (lists: Lists<K>, moved: string) => Promise<unknown>;
  children: (lists: Lists<K>) => ReactNode;
}) {
  // Canlı sorgu her değişiklikte yeni bir nesne verir; içerik aynıysa sürükleme bozulmasın diye
  // metne bakılır.
  const source = JSON.stringify(lists);
  const [state, setState] = useState(() => ({ source, items: copy(lists) }));
  // Sürükleme olayları çizimden sık gelebilir; işleyiciler son sırayı durumdan değil buradan okur.
  const latest = useRef(state.items);

  // Kaynak değiştiyse kopyayı çizim sırasında yenile; Effect'le yapılsaydı eski sıra bir an
  // görünürdü.
  if (state.source !== source) setState({ source, items: copy(lists) });
  const items = state.source === source ? state.items : copy(lists);

  // Ekran okuyucuya duyuru. Kütüphanenin duyuruları İngilizcedir, kaydın adını değil kimliğini
  // okur ve sıra değişmeden önce çalışır; o yüzden onlar susturulur, metin buradaki bölgeye yazılır.
  const [message, setMessage] = useState('');
  const place = (id: string): string => {
    for (const [key, ids] of Object.entries<string[]>(latest.current)) {
      const index = ids.indexOf(id);
      if (index !== -1)
        return `${listNames[key as K]} listesinde ${index + 1}. sırada, toplam ${ids.length}`;
    }
    return 'yerinde';
  };

  const onDragStart = ({ operation }: DragStartEvent) => {
    latest.current = items;
    if (operation.source)
      setMessage(
        `${nameOf(String(operation.source.id))} alındı. Ok tuşlarıyla taşı, boşlukla bırak, Escape ile vazgeç.`,
      );
  };

  const onDragOver = (event: DragOverEvent) => {
    const next = move(latest.current, event);
    latest.current = next;
    setState((current) => ({ ...current, items: next }));
    const id = String(event.operation.source?.id);
    setMessage(`${nameOf(id)}, ${place(id)}.`);
  };

  const onDragEnd = (event: DragEndEvent) => {
    const id = event.operation.source?.id;
    if (event.canceled || id === undefined) {
      setState((current) => ({ ...current, items: copy(lists) }));
      if (id !== undefined) setMessage(`Vazgeçildi, ${nameOf(String(id))} eski yerinde.`);
      return;
    }
    setMessage(`${nameOf(String(id))} bırakıldı: ${place(String(id))}.`);
    void onSave(latest.current, String(id));
  };

  return (
    <DragDropProvider
      plugins={(defaults) => [
        ...defaults,
        Accessibility.configure({
          announcements: { dragstart: silent, dragover: silent, dragend: silent },
          screenReaderInstructions: {
            draggable: 'Taşımak için boşluk tuşuna bas, ok tuşlarıyla yerini seç.',
          },
        } satisfies AccessibilityOptions),
      ]}
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDragEnd={onDragEnd}
    >
      {children(items)}
      <p role="status" className="sr-only">
        {message}
      </p>
    </DragDropProvider>
  );
}

/** Boşken de üstüne bırakılabilen liste. */
export function SortableColumn({
  id,
  className,
  children,
  ...rest
}: ComponentProps<'ul'> & { id: string }) {
  const { ref, isDropTarget } = useDroppable({
    id,
    type: 'column',
    accept: 'item',
    // Sütun, içindeki satırların arkasında kalır: satırın üstündeyken hedef satırdır.
    collisionPriority: CollisionPriority.Low,
  });
  return (
    <ul
      ref={ref}
      data-drop={isDropTarget || undefined}
      className={[styles.column, className].filter(Boolean).join(' ')}
      {...rest}
    >
      {children}
    </ul>
  );
}

/** Tutamağa verilecek özellikler. Tür adı yazılmazsa kütüphane İngilizcesini (“draggable”) koyar. */
export interface DragHandle {
  ref: (element: Element | null) => void;
  'aria-roledescription': string;
}

/**
 * Taşınabilen satır. `handle` yalnız tutamağa verilir: satırın geri kalanı tıklanabilir kalır,
 * parmakla satırın üstünden sayfa kaydırılabilir.
 */
export function SortableItem({
  id,
  index,
  list,
  className,
  children,
}: {
  id: string;
  index: number;
  list: string;
  className?: string | undefined;
  children: (handle: DragHandle) => ReactNode;
}) {
  const { ref, handleRef, isDragging } = useSortable({
    id,
    index,
    group: list,
    type: 'item',
    accept: 'item',
  });
  return (
    <li
      ref={ref}
      data-dragging={isDragging || undefined}
      className={[styles.item, className].filter(Boolean).join(' ')}
    >
      {children({ ref: handleRef, 'aria-roledescription': 'taşınabilir' })}
    </li>
  );
}

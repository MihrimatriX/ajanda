/**
 * Üst çubuktaki “Ekle”, telefonda “Diğer”, görev ve başvuru satırlarındaki seçenekler.
 *
 * `role="menu"` değil: o rol ok tuşlarıyla gezinmeyi ve odak yönetimini şart koşar; birkaç düğmelik
 * liste için Tab yeterli ve ekran okuyucuda doğru duyulur. Popover API'si Esc'yi ve dışarı
 * tıklamayı hazır verirdi, ama üst katmana çıkan paneli düğmenin yanına koymak ayrıca CSS ister.
 */
import { useEffect, useEffectEvent, useId, useRef, useState, type ReactNode } from 'react';
import { Icon, type IconName } from './icon';
import styles from './disclosure.module.css';

type Render = (close: () => void) => ReactNode;

/** Ayrı bileşendir: `close` odağı `ref` üzerinden verir, `ref`e dokunan işlev çizimde çağrılamaz. */
const Contents = ({ render, close }: { render: Render; close: () => void }) => render(close);

/**
 * Basınca açılan düğme. Panel bir menü değil, düğme ve bağlantı listesidir; Tab ile gezilir.
 * Esc kapatıp odağı düğmeye geri verir, dışarı tıklamak yalnız kapatır.
 */
export function Disclosure({
  label,
  icon,
  className,
  align = 'end',
  side = 'below',
  children,
}: {
  label: string;
  icon?: IconName;
  className?: string | undefined;
  align?: 'start' | 'end';
  side?: 'below' | 'above';
  /** Panelin içi. `close`, seçim yapılınca çağrılır: paneli kapatır, odağı düğmeye verir. */
  children: Render;
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const panelId = useId();

  // Effect Event: dinleyiciler yalnız panel açılıp kapanınca takılır, bağımlılık listesine
  // girmezler.
  const onPointerDown = useEffectEvent((event: PointerEvent) => {
    if (!root.current?.contains(event.target as Node)) setOpen(false);
  });
  const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
    if (event.key !== 'Escape') return;
    setOpen(false);
    button.current?.focus();
  });

  useEffect(() => {
    if (!open) return undefined;
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  // Basılan öğe panelle birlikte belgeden çıkar. Odak düğmeye alınmazsa sayfanın başına düşer; üstelik
  // seçimle açılan pencere, kapanınca odağı geri verecek yer bulamaz.
  const close = () => {
    setOpen(false);
    button.current?.focus();
  };

  return (
    <div ref={root} className={styles.root}>
      <button
        ref={button}
        type="button"
        className={className}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen(!open)}
      >
        {icon && <Icon name={icon} />}
        <span>{label}</span>
      </button>
      {/* Kutu hep belgede: `aria-controls` boşa işaret etmesin. İçi yalnız açıkken çizilir. */}
      <div id={panelId} hidden={!open} className={styles.panel} data-align={align} data-side={side}>
        {open && <Contents render={children} close={close} />}
      </div>
    </div>
  );
}

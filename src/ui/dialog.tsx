/**
 * Kalıcı (modal) pencere ve onay sorusu; shadcn/ui'dan uyarlandı, altında Radix var: odak hapsi, Esc,
 * dışarı tıklama ve arkadaki sayfanın ekran okuyucudan gizlenmesi oradan gelir.
 *
 * `open` özelliği yoktur; üst bileşen `{acik && <Dialog …/>}` yazar. Böylece içerideki form her
 * açılışta sıfırdan başlar, kapanışta temizlenecek durum kalmaz.
 */
import { cn } from 'cn';
import { AlertDialog, Dialog as Modal } from 'radix-ui';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Button, IconButton } from './button';

/**
 * Yazılacak ilk alan. Radyo ve kutucuklar sayılmaz: harcama formunda tutar, tür seçiminden
 * sonradır.
 */
const firstField = 'input:not([type="radio"], [type="checkbox"]), textarea, select';

// Taşan pencere, örtünün içinde değil kendi içinde kayar; başlığı hep aynı yerde başlar.
const overlayLook =
  'fixed inset-0 z-50 grid place-items-center bg-black/55 p-4 animate-in fade-in-0 duration-200';
const contentLook = cn(
  'max-h-[min(44rem,calc(100dvh-2rem))] w-full max-w-120 overflow-y-auto overscroll-contain',
  'rounded-lg bg-popover px-6 pt-4 pb-6 text-popover-foreground shadow-(--lift) outline-none',
  'animate-in fade-in-0 zoom-in-95 slide-in-from-bottom-2 duration-200',
);

/**
 * Kapanınca odağı pencereyi açan öğeye verir. Radix bunu yalnız kendi `Trigger`ı varsa yapar; burada
 * pencereyi açan düğme üst bileşenin herhangi bir yerindedir.
 *
 * Bu, pencere söküldükten bir an sonra çalışır. Kapatan iş odağı bu arada başka yere verdiyse (emoji
 * seçilince nota) oraya dokunulmaz; sahipsiz odak `body`dedir.
 */
function useReturnFocus() {
  const [opener] = useState(() => document.activeElement);
  return (event: Event) => {
    event.preventDefault();
    const taken = document.activeElement !== null && document.activeElement !== document.body;
    if (!taken && opener instanceof HTMLElement) opener.focus();
  };
}

/** Seçim listesi açık mı. `:open`ı bilmeyen tarayıcı hata verir; orada liste zaten sistemindir. */
function isListOpen(): boolean {
  try {
    return document.querySelector('select:open') !== null;
  } catch {
    return false;
  }
}

/**
 * Pencerede seçim listesi açıkken Esc ve dışarı tıklama yalnız listeyi kapatsın, doldurulan form
 * gitmesin. Radix ikisini de belgede dinler; tuş ondan önce, `window`da durdurulur. Listeyi yine
 * tarayıcı kapatır. Tıklama Radix'e liste kapandıktan sonra ulaşır, bu yüzden basıldığı an saklanır.
 */
function useOpenListFirst() {
  const wasOpen = useRef(false);
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && isListOpen()) event.stopPropagation();
    };
    const onPointerDown = () => {
      wasOpen.current = isListOpen();
    };
    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('pointerdown', onPointerDown, true);
    return () => {
      window.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('pointerdown', onPointerDown, true);
    };
  }, []);
  return (event: Event) => {
    if (wasOpen.current) event.preventDefault();
  };
}

export function Dialog({
  title,
  onClose,
  children,
  wide = false,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  wide?: boolean;
}) {
  const returnFocus = useReturnFocus();
  const keepForList = useOpenListFirst();
  return (
    <Modal.Root open onOpenChange={onClose}>
      <Modal.Portal>
        <Modal.Overlay className={overlayLook}>
          <Modal.Content
            aria-describedby={undefined}
            className={cn(contentLook, wide && 'max-w-176')}
            onOpenAutoFocus={(event) => {
              // Radix odağı ilk düğmeye, yani “Kapat”a verir; yazı alanı varsa oradan başlanır.
              const field = (event.currentTarget as HTMLElement).querySelector<HTMLElement>(
                firstField,
              );
              if (!field) return;
              event.preventDefault();
              field.focus();
            }}
            onCloseAutoFocus={returnFocus}
            onPointerDownOutside={keepForList}
          >
            <header className="-mr-3 mb-3 flex items-center justify-between gap-3">
              <Modal.Title>{title}</Modal.Title>
              <IconButton icon="close" label="Kapat" onClick={onClose} />
            </header>
            {children}
          </Modal.Content>
        </Modal.Overlay>
      </Modal.Portal>
    </Modal.Root>
  );
}

/**
 * Geri dönüşü zor işler için soru. Dışarı tıklamak kapatmaz, odak “Vazgeç”te başlar; alışkanlıkla
 * Enter'a basmak silmez. Tek kaydı silerken soru yerine bildirimdeki “Geri al” kullanılır.
 */
export function ConfirmDialog({
  title,
  children,
  confirm,
  onConfirm,
  onClose,
}: {
  title: string;
  children: ReactNode;
  confirm: string;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const returnFocus = useReturnFocus();
  return (
    <AlertDialog.Root open onOpenChange={onClose}>
      <AlertDialog.Portal>
        <AlertDialog.Overlay className={overlayLook}>
          <AlertDialog.Content
            className={cn(contentLook, 'grid gap-4 pt-6')}
            onCloseAutoFocus={returnFocus}
          >
            <AlertDialog.Title>{title}</AlertDialog.Title>
            <AlertDialog.Description asChild>
              <div>{children}</div>
            </AlertDialog.Description>
            <div className="flex flex-wrap justify-end gap-2">
              <AlertDialog.Cancel asChild>
                <Button>Vazgeç</Button>
              </AlertDialog.Cancel>
              <AlertDialog.Action asChild>
                <Button variant="danger" onClick={onConfirm}>
                  {confirm}
                </Button>
              </AlertDialog.Action>
            </div>
          </AlertDialog.Content>
        </AlertDialog.Overlay>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}

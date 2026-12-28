/**
 * Kalıcı (modal) pencere ve onay sorusu. Ekleme ve düzenleme formları, hesap çubuğu ve yedekleme
 * soruları bunu kullanır.
 *
 * Hazır bir kütüphane ya da elle yazılmış odak hapsi yerine yerel `<dialog>` ve `showModal()`:
 * arkadaki sayfa etkisizleşir, pencere `z-index` hesabı olmadan en üste çıkar.
 * `open` özelliği yoktur; üst bileşen `{acik && <Dialog …/>}` yazar. Böylece içerideki form her
 * açılışta sıfırdan başlar, kapanışta temizlenecek durum kalmaz.
 */
import { useId, useLayoutEffect, useRef, type ReactNode } from 'react';
import { Button, IconButton } from './button';
import styles from './dialog.module.css';

/**
 * Yazılacak ilk alan. Radyo ve kutucuklar sayılmaz: harcama formunda tutar, tür seçiminden
 * sonradır.
 */
const firstField = 'input:not([type="radio"], [type="checkbox"]), textarea, select';

/**
 * Yerel `<dialog>`: odak hapsi, Esc ve arka planın kapanması tarayıcıdan gelir.
 * Ekrana konduğu an açıktır; kapatmak için üst bileşen onu kaldırır.
 */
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
  const ref = useRef<HTMLDialogElement>(null);
  // Yazı seçerken fare pencerenin dışında bırakılırsa tıklama arka plandan gelmiş görünür; basıldığı
  // yer de arka plan değilse pencere kapanmaz.
  const pressedOutside = useRef(false);
  const titleId = useId();

  // Layout effect: temizliği, pencere belgeden çıkmadan önce çalışır. `close()` odağı pencereyi
  // açan düğmeye ancak o zaman geri verebilir; `useEffect` ile odak sayfanın başına düşer.
  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    // Tarayıcı odağı ilk düğmeye, yani “Kapat”a verir. React'in `autoFocus`u da işe yaramaz:
    // pencere açılmadan, alan daha görünmezken çalışır.
    dialog?.querySelector<HTMLElement>(firstField)?.focus();
    return () => dialog?.close();
  }, []);

  return (
    // Arka plana tıklama fareye ektir; klavyede Esc ve kapat düğmesi aynı işi görür.
    // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      className={[styles.dialog, wide && styles.wide].filter(Boolean).join(' ')}
      onCancel={(event) => {
        // Kapatmayı React yapar; tarayıcı kendisi kapatsaydı üst bileşen pencereyi hâlâ açık
        // sanırdı.
        event.preventDefault();
        onClose();
      }}
      onPointerDown={(event) => {
        pressedOutside.current = event.target === event.currentTarget;
      }}
      onClick={(event) => {
        // `padding` pencerede değil içindeki kutudadır; pencerenin kendisine gelen tıklama bu
        // yüzden arka plandandır.
        if (event.target === event.currentTarget && pressedOutside.current) onClose();
      }}
    >
      <div className={styles.body}>
        <header className={styles.header}>
          <h2 id={titleId}>{title}</h2>
          <IconButton icon="close" label="Kapat" onClick={onClose} />
        </header>
        {children}
      </div>
    </dialog>
  );
}

/**
 * Geri dönüşü zor işler için soru. Yazı alanı olmadığından odak ilk düğmede, “Kapat”ta kalır;
 * alışkanlıkla Enter'a basmak silmez. Tek kaydı silerken soru yerine bildirimdeki “Geri al”
 * kullanılır.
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
  return (
    <Dialog title={title} onClose={onClose}>
      <div className="stack">
        {children}
        <div className={styles.actions}>
          <Button onClick={onClose}>Vazgeç</Button>
          <Button
            variant="danger"
            onClick={() => {
              onConfirm();
              onClose();
            }}
          >
            {confirm}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}

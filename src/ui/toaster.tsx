/**
 * Bildirimi ekrana koyar; `app/layout.tsx` içinde bir kez durur. İçerik `toast.ts`den gelir.
 * `role="status"` olan kutu bildirim yokken de belgededir: ekran okuyucular, içeriğiyle birlikte
 * eklenen canlı bölgeyi çoğu zaman okumaz.
 */
import { Button } from './button';
import { dismissToast, useToast } from './toast';
import styles from './toaster.module.css';

export function Toaster() {
  const item = useToast();
  return (
    <div role="status" className={styles.region}>
      {item && (
        // Yeni `key`, aynı metin arka arkaya gelse de kutuyu yeniden kurar; geldiği görülsün.
        <div key={item.id} className={styles.toast}>
          <span>{item.message}</span>
          {item.action && (
            <Button
              size="s"
              variant="quiet"
              icon={item.action.icon}
              onClick={() => {
                void item.action?.run();
                dismissToast();
              }}
            >
              {item.action.label}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

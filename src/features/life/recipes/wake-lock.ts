/**
 * Ekranı açık tutar: tarif okunurken eller hamurdadır, dinlenme sayarken telefon yerdedir.
 *
 * Tarayıcı kilidi sekme gizlenince kendisi bırakır, geri dönünce yeniden istemek bize kalır. Kilit
 * bir kolaylıktır: tarayıcı desteklemiyorsa ya da pil azaldığı için reddederse sayfa aynen çalışır,
 * yalnız ekranda öyle yazar.
 */
import { useEffect, useState } from 'react';

/** Ekran açık tutuluyor mu; tarayıcı daha yanıt vermediyse `null`. */
export function useWakeLock(active: boolean): boolean | null {
  // Güvenli olmayan adreste (`http`) özellik hiç yoktur.
  const [held, setHeld] = useState<boolean | null>(() => ('wakeLock' in navigator ? null : false));

  useEffect(() => {
    if (!active || !('wakeLock' in navigator)) return undefined;
    let lock: WakeLockSentinel | null = null;
    let pending = false;
    let over = false;

    const request = async () => {
      if (pending || document.visibilityState !== 'visible' || lock?.released === false) return;
      pending = true;
      try {
        lock = await navigator.wakeLock.request('screen');
        lock.addEventListener('release', () => setHeld(null));
        // Sayfa, izin gelmeden kapanmış olabilir; o zaman kilidi bırakacak kimse kalmaz.
        if (over) await lock.release();
        else setHeld(true);
      } catch {
        setHeld(false);
      } finally {
        pending = false;
      }
    };
    const onVisible = () => void request();

    onVisible();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      over = true;
      document.removeEventListener('visibilitychange', onVisible);
      void lock?.release().catch(() => {});
    };
  }, [active]);

  return held;
}

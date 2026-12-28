/**
 * Sayfanın tek tuşlu kısayolları (1–4 ile cevap, T ile taş, davul pedi).
 *
 * Bütün belge dinlenir, çünkü kullanıcıdan önce bir yere odaklanması beklenemez. Bunun bedeli,
 * basışın gerçekten sayfaya mı ait olduğunu burada ayırmaktır.
 */
import { useEffect, useEffectEvent } from 'react';

const typing =
  'input:not([type="range"], [type="checkbox"], [type="radio"]), textarea, select, [contenteditable]';

/**
 * Basış sayfanın mı: tarayıcı kısayolları, basılı tutma, yazı alanları, açık pencere ve menü hariç.
 * Sürgü, kutucuk ve radyo yazı istemez; odak orada kalsa da kısayollar çalışır.
 */
export function isPageKey(event: KeyboardEvent): boolean {
  if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return false;
  if (document.querySelector('[role=dialog], [role=alertdialog], [role=menu]')) return false;
  return !(event.target instanceof Element && event.target.closest(typing));
}

/**
 * Sayfaya ait her basışta çağrılır. Dinleyici bir kez bağlanır; Effect Event sayesinde `onKey` hep
 * son durumu görür.
 */
export function usePageKeys(onKey: (event: KeyboardEvent) => void): void {
  const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
    if (isPageKey(event)) onKey(event);
  });
  useEffect(() => {
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, []);
}

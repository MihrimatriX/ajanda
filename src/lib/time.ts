/**
 * Saati React'e bağlayan hook'lar. `Date.now()` çizim sırasında okunmaz: çizim saf kalmalıdır,
 * React Compiler sonucu saklayabilir. Saat dış bir kaynaktır ve `useSyncExternalStore` ile
 * dinlenir.
 *
 * Okunan değer saniyeye ya da güne yuvarlanır; sık bakılsa da bileşen yalnız değer
 * değişince yeniden çizilir.
 */
import { useSyncExternalStore } from 'react';
import { toDayKey, type DayKey } from './dates';

/** Verilen aralıkla haber veren abonelik. Modülde bir kez kurulur; her çizimde yenisi verilmez. */
function every(ms: number) {
  return (onChange: () => void) => {
    const id = setInterval(onChange, ms);
    // Arka plandaki sekmede sayaçlar yavaşlar; sekmeye dönünce hemen tazele.
    document.addEventListener('visibilitychange', onChange);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', onChange);
    };
  };
}

// Aralıklar adlarından kısadır: saniye ya da gün döndüğünde ekran bir tam aralık geride kalmaz.
const everySecond = every(250);
const everyMinute = every(10_000);

const secondNow = () => Math.floor(Date.now() / 1000);
const quarterHour = () => Math.floor(Date.now() / 900_000) * 900_000;
const today = () => toDayKey(new Date());

/** Geçerli an, saniye duyarlığında (epoch saniyesi). */
export const useSecond = (): number => useSyncExternalStore(everySecond, secondNow);

/** Geçerli an, çeyrek saate yuvarlanmış (epoch ms). Saati buçuklu ülkelerde de saat başını tutar. */
export const useQuarterHour = (): number => useSyncExternalStore(everyMinute, quarterHour);

/** Bugünün anahtarı; gece yarısı kendiliğinden değişir. */
export const useToday = (): DayKey => useSyncExternalStore(everyMinute, today);

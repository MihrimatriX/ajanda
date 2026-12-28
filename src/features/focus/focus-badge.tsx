/**
 * Üst çubuktaki odak süresi ve sürenin bitişini yakalayan yer. `app/layout.tsx` içinde durduğu için
 * başka bir sayfadayken de süre kapanır, zil çalar ve odak kaydedilir.
 */
import { useEffect, useEffectEvent } from 'react';
import { Link } from 'react-router';
import { useStoredDocument } from '@/db/db';
import { formatDuration } from '@/lib/dates';
import { useSecond } from '@/lib/time';
import { toast } from '@/ui/toast';
import { chime } from './chime';
import { phaseNames, remainingSeconds, settleTimer } from './timer';

/** Hangi sayfada olursan ol süreyi izler; çalışırken üst çubukta kalan süreyi gösterir. */
export function FocusBadge({ className }: { className?: string | undefined }) {
  const timer = useStoredDocument('timer');
  const now = useSecond() * 1000;

  // Birkaç sekme aynı anda çağırır; kaydı yazan sekme aşamayı alır, zil ve bildirim yalnız onda
  // olur.
  const settle = useEffectEvent(async () => {
    const finished = await settleTimer(Date.now());
    if (!finished) return;
    chime();
    toast(finished === 'focus' ? 'Odak bitti, mola zamanı.' : 'Mola bitti, sıra odakta.');
  });

  const { endsAt } = timer;
  // Saatin gösterdiği an bitişi geçti mi. Zamanlayıcı birkaç milisaniye erken uyanabilir, uykudan
  // dönen bilgisayarda da geç kalır; ikisinde de bu değer değişince Effect yeniden çalışır.
  const over = endsAt !== null && now >= endsAt;
  // Bitişe tek zamanlayıcı kurulur. Süre sayfa kapalıyken dolduysa hemen çalışır.
  useEffect(() => {
    if (endsAt === null) return undefined;
    const id = setTimeout(() => void settle(), over ? 0 : Math.max(0, endsAt - Date.now()));
    return () => clearTimeout(id);
  }, [endsAt, over]);

  if (endsAt === null) return null;
  return (
    <Link to="/odak" className={className}>
      <span className="sr-only">{phaseNames[timer.phase]} sürüyor, kalan süre</span>
      <span className="tabular">{formatDuration(remainingSeconds(timer, now))}</span>
    </Link>
  );
}

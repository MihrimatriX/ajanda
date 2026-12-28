/** Örnek kayıtları ekleme ve silme; sayfanın üstündeki şerit ve Ayarlar aynı iki işlevi çağırır. */
import type { DayKey } from '@/lib/dates';
import { toast } from '@/ui/toast';

/** Örnek kayıtlar yalnız istenince iner; uygulamanın ilk açılışına yük olmaz. */
export async function addSample(today: DayKey): Promise<void> {
  const { loadSample } = await import('@/db/sample');
  await loadSample(today);
}

/** `clearSample`, silmeden önceki hâli geri getiren işlevi döner; “Geri al” onu çağırır. */
export async function removeSample(): Promise<void> {
  const { clearSample } = await import('@/db/sample');
  toast('Örnek kayıtlar silindi.', await clearSample());
}

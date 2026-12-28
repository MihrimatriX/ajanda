/**
 * Önizleme derlemesi (`npm run build -- --mode onizleme`): uygulamanın claude.ai üzerinde özel bir
 * sayfa olarak açılan hâli. O sayfa kısıtlı bir çerçevede çalışır; dosya yalnız sayfanın verdiği
 * `downloads` aracıyla iner, yazdırma penceresi hiç açılmaz. Farkların tamamı buradadır ve bu dosya
 * normal derlemeye girmez (bkz. main.tsx).
 */
import { loadSample } from '@/db/sample';
import { readContentState } from '@/db/sample-state';
import { toDayKey } from '@/lib/dates';
import { setDownloader } from '@/lib/files';
import { toast } from '@/ui/toast';

interface PageHost {
  use(
    name: 'downloads',
  ): Promise<{ save(file: { filename: string; data: Blob }): Promise<unknown> } | null>;
}

async function save(data: Blob, filename: string): Promise<void> {
  try {
    const host = (window as { claude?: PageHost }).claude;
    const downloads = await host?.use('downloads');
    if (!downloads) throw new Error('İndirme aracı yok');
    await downloads.save({ filename, data });
  } catch {
    toast('Dosya inmedi. Bu bir önizleme; kurulu uygulamada doğrudan iner.');
  }
}

/** Çerçevenin kısıtlarını karşılar ve boş ajandayı örnek kayıtlarla doldurur. */
export async function preparePreview(): Promise<void> {
  setDownloader((blob, name) => void save(blob, name));
  window.print = () => toast('Önizlemede yazdırılmaz; kurulu uygulamada açılır.');
  try {
    if ((await readContentState()) === 'empty') await loadSample(toDayKey(new Date()));
  } catch {
    // Kayıt alanı kapalı. Uygulama yine açılır, sayfalar nedenini kendi hata ekranında söyler.
  }
}

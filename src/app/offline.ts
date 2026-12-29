/**
 * Service worker'ın sayfa tarafı: kaydeder, yeni sürüm var mı diye baktırır, varsa haber verir.
 * Ağ olmadan açılışı yapan kod service-worker.js'tedir. Yalnız derlenmiş uygulamada çağrılır
 * (main.tsx): geliştirirken saklanan dosya, değişikliği gizlerdi.
 */
import { offer } from '@/ui/toast';

/** Günlerce açık kalan sekmede tarayıcı kendisi bakmaz; sekmeye dönünce en çok saatte bir sorulur. */
const CHECK_EVERY = 3_600_000;

/** Bu sekme, yeni sürümün listesinde olmayan bir dosyayla mı açılmış? */
export function isOutdated(files: readonly string[], root: ParentNode = document): boolean {
  const own = [
    ...[...root.querySelectorAll<HTMLScriptElement>('script[src]')].map(({ src }) => src),
    ...[...root.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]')].map(
      ({ href }) => href,
    ),
  ];
  // Yalnız uygulamanın kendi dosyaları: tarayıcı eklentileri de sayfaya betik koyabilir.
  const base = new URL(`${import.meta.env.BASE_URL}assets/`, window.location.href).href;
  return own.some((href) => href.startsWith(base) && !files.includes(href));
}

export function setUpOffline(): void {
  // Güvenli olmayan adreste (`http://` ile telefondan) yoktur; uygulama onsuz da çalışır.
  if (!('serviceWorker' in navigator)) return;
  const container = navigator.serviceWorker;
  const isVisible = () => document.visibilityState === 'visible';

  let outdated = false;
  // Arka plandaki sekmede gösterilen bildirim görülmeden kalkardı; sekmeye dönülünce çıkar.
  const tell = () => {
    if (!outdated || !isVisible()) return;
    outdated = false;
    offer('Yeni sürüm hazır.', {
      label: 'Yenile',
      icon: 'reset',
      run: () => window.location.reload(),
    });
  };
  container.addEventListener('message', ({ data }: MessageEvent<{ files: string[] }>) => {
    outdated = isOutdated(data.files);
    tell();
  });

  const register = async () => {
    const registration = await container.register(`${import.meta.env.BASE_URL}sw.js`);
    let checked = Date.now();
    document.addEventListener('visibilitychange', () => {
      tell();
      if (!isVisible() || Date.now() - checked < CHECK_EVERY) return;
      checked = Date.now();
      // Ağ yoksa sorulamaz; bir sonraki dönüşte yeniden denenir.
      registration.update().catch(() => {});
    });
  };
  // Dosyalar arkada iner; sayfanın kendi açılışıyla yarışmasın. Kayıt izni yoksa (Firefox'un gizli
  // penceresi gibi) uygulama ağdan açılmayı sürdürür.
  const start = () => void register().catch(() => {});
  if (document.readyState === 'complete') start();
  else window.addEventListener('load', start, { once: true });
}

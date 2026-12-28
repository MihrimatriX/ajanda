/**
 * Cihaz tercihleri: tema, kapak rengi, oyun sesi. Bunlar localStorage'da durur, kayıtlar IndexedDB'de.
 * Neden: görünüm ilk boyamadan önce, eşzamanlı okunmalı; yoksa sayfa bir an yanlış renkte görünür.
 *
 * Tema ve kapağı, aynı anahtar ve alan adlarıyla index.html'deki betik de okur; birini değiştiren öbürünü de
 * değiştirmelidir.
 *
 * Değer modülde durur, bileşenler `useSyncExternalStore` ile dinler: Context sağlayıcısı gerekmez,
 * başka sekmede yapılan değişiklik de `storage` olayıyla gelir.
 */
import { useSyncExternalStore } from 'react';
import { z } from 'zod';

// `catch`: bozuk ya da eski bir değer yalnız kendi alanını ilk hâline döndürür, öbürü kalır.
const schema = z.object({
  theme: z.enum(['system', 'light', 'dark']).catch('system'),
  cover: z
    .string()
    .regex(/^#[\da-f]{6}$/i)
    .catch('#1d4d3f'),
  /** Mola'daki oyunların sesi; davul, piyano ve odak zili buna bakmaz. */
  sound: z.boolean().catch(true),
});

export type Preferences = z.infer<typeof schema>;

/** Hazır kapak renkleri. Hepsinin üstünde beyaz yazı okunur; color.test.ts bunu denetler. */
export const covers = [
  { name: 'Çam', value: '#1d4d3f' },
  { name: 'Lacivert', value: '#1f3a68' },
  { name: 'Vişne', value: '#7a1f35' },
  { name: 'Kiremit', value: '#95421f' },
  { name: 'Patlıcan', value: '#4a2f63' },
  { name: 'Antrasit', value: '#353b40' },
] as const;

/**
 * Kapakla beyaz yazı arasındaki en az karşıtlık. 4,5 değil, çünkü sekmeler kapağın %14 beyaza
 * karışmış hâlidir (`--desk-tab`); kapak 6,3 olunca onların yazısı da 4,5'in üstünde kalır.
 */
export const COVER_CONTRAST = 6.3;

const KEY = 'ajanda:tercihler';
const listeners = new Set<() => void>();

function load(): Preferences {
  try {
    return schema.parse(JSON.parse(localStorage.getItem(KEY) ?? '{}'));
  } catch {
    return schema.parse({});
  }
}

let current = load();

/**
 * Tercihi belgeye yazar: `data-theme` ve `--cover`. Renklerin gerisi tokens.css'te bunlardan türer.
 */
export function applyPreferences(root: HTMLElement = document.documentElement): void {
  if (current.theme === 'system') delete root.dataset.theme;
  else root.dataset.theme = current.theme;
  root.style.setProperty('--cover', current.cover);
  // Telefonda tarayıcının üst çubuğu da kapak renginde olur.
  root.ownerDocument
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', current.cover);
}

/** Tercihi değiştirir, saklar ve hemen uygular. */
export function setPreferences(change: Partial<Preferences>): void {
  current = { ...current, ...change };
  try {
    localStorage.setItem(KEY, JSON.stringify(current));
  } catch {
    // Kayıt alanı kapalıysa tercih bu oturumda geçerli kalır.
  }
  applyPreferences();
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  // `storage` olayı yalnız öbür sekmelerde çalışır; bu sekmeyi `setPreferences` haberdar eder.
  const onStorage = (event: StorageEvent) => {
    if (event.key !== KEY) return;
    current = load();
    applyPreferences();
    listener();
  };
  listeners.add(listener);
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', onStorage);
  };
}

export const usePreferences = (): Preferences => useSyncExternalStore(subscribe, () => current);

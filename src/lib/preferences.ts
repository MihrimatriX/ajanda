/**
 * Cihaz tercihleri: tema, renk, oyun sesi, son yedeğin günü. Bunlar localStorage'da durur, kayıtlar IndexedDB'de.
 * Neden: görünüm ilk boyamadan önce, eşzamanlı okunmalı; yoksa sayfa bir an yanlış renkte görünür.
 *
 * Tema ve rengi, aynı anahtar ve alan adlarıyla index.html'deki betik de okur; birini değiştiren öbürünü de
 * değiştirmelidir.
 *
 * Değer modülde durur, bileşenler `useSyncExternalStore` ile dinler: Context sağlayıcısı gerekmez,
 * başka sekmede yapılan değişiklik de `storage` olayıyla gelir.
 */
import { useSyncExternalStore } from 'react';
import { z } from 'zod';
import { readableOn } from './color';
import { isDayKey } from './dates';

const hex = z.string().regex(/^#[\da-f]{6}$/i);
const day = z.string().refine(isDayKey).nullable();

// `catch`: bozuk ya da eski bir değer yalnız kendi alanını ilk hâline döndürür, öbürü kalır.
const schema = z.object({
  theme: z.enum(['system', 'light', 'dark']).catch('system'),
  /** `null`: her bölüm kendi renginde. Seçilmiş renk iki hâliyle saklanır; betik hesap yapamaz. */
  color: z.object({ vivid: hex, deep: hex }).nullable().catch(null),
  /** Mola'daki oyunların sesi; davul, piyano ve odak zili buna bakmaz. */
  sound: z.boolean().catch(true),
  /**
   * Son yedeğin günü ve hatırlatmaya “Sonra” denen gün. Kayıtlarla durmaz: yedek yüklenince ya da
   * hepsi silinince bu cihazda ne zaman yedek alındığı değişmez.
   */
  backup: z.object({ last: day, snoozed: day }).catch({ last: null, snoozed: null }),
});

export type Preferences = z.infer<typeof schema>;
type Color = NonNullable<Preferences['color']>;

/** Tek renk isteyen için hazır renkler. Değerler tokens.css'teki tonlardır; color.test.ts denetler. */
export const colors: readonly (Color & { name: string })[] = [
  { name: 'Mor', vivid: '#8257ff', deep: '#5f2eea' },
  { name: 'Gül', vivid: '#ff4d7d', deep: '#d0124f' },
  { name: 'Turuncu', vivid: '#ff8a1f', deep: '#b34700' },
  { name: 'Yeşil', vivid: '#12b76a', deep: '#067a48' },
  { name: 'Turkuaz', vivid: '#06b6c4', deep: '#0b7285' },
  { name: 'Mavi', vivid: '#2e90fa', deep: '#175cd3' },
  { name: 'Pembe', vivid: '#e64bd0', deep: '#b01a9a' },
];

/**
 * Serbest seçilen rengin iki hâli. Canlı hâl, beyazda ve koyu kâğıtta seçilecek kadar; derin hâl, beyazda
 * ve kendi açık tonunda yazı olarak okunacak kadar kaydırılır. Sarı da lacivert de seçilebilir.
 */
export const toColor = (value: string): Color => ({
  vivid: readableOn(readableOn(value, '#ffffff', 2.4), '#1b1728', 3.9),
  deep: readableOn(value, '#ffffff', 5.4),
});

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

/** Telefonda tarayıcının üst çubuğunu masanın rengine boyar; ikisi tek zemin gibi durur. */
export function paintBrowserBar(): void {
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', getComputedStyle(document.documentElement).backgroundColor);
}

/**
 * Tercihi belgeye yazar: `data-theme`, `--one` ve `--one-deep`. Renklerin gerisi tokens.css'te bunlardan
 * türer.
 */
export function applyPreferences(root: HTMLElement = document.documentElement): void {
  if (current.theme === 'system') delete root.dataset.theme;
  else root.dataset.theme = current.theme;
  if (current.color) {
    root.style.setProperty('--one', current.color.vivid);
    root.style.setProperty('--one-deep', current.color.deep);
  } else {
    root.style.removeProperty('--one');
    root.style.removeProperty('--one-deep');
  }
  paintBrowserBar();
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

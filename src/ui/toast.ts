/**
 * Bildirimin durumu. React'in dışında, modül düzeyindedir: `toast()` bileşenlerden değil çoğunlukla
 * veri işlevlerinden (`deleteNote` gibi) çağrılır, orada context'e ulaşılmaz.
 *
 * Aynı anda tek bildirim vardır; yenisi eskisinin ve onun “Geri al”ının yerine geçer.
 */
import { useSyncExternalStore } from 'react';

interface Toast {
  id: number;
  message: string;
  undo?: () => unknown;
}

let current: Toast | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();

function set(next: Toast | null) {
  current = next;
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Kısa bilgi. `undo` verilirse “Geri al” düğmesi çıkar ve daha uzun durur. */
export function toast(message: string, undo?: () => unknown): void {
  clearTimeout(timer);
  set({ id: (current?.id ?? 0) + 1, message, ...(undo && { undo }) });
  timer = setTimeout(() => set(null), undo ? 10_000 : 4000);
}

/** Yalnız `Toaster` içindir. */
export const useToast = (): Toast | null => useSyncExternalStore(subscribe, () => current);

/** Süresini beklemeden kaldırır: geri alınınca ve testlerin arasında. */
export const dismissToast = (): void => set(null);

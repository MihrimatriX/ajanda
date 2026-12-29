/**
 * Bildirimin durumu. React'in dışında, modül düzeyindedir: `toast()` bileşenlerden değil çoğunlukla
 * veri işlevlerinden (`deleteNote` gibi) çağrılır, orada context'e ulaşılmaz.
 *
 * Aynı anda tek bildirim vardır; yenisi eskisinin ve onun “Geri al”ının yerine geçer.
 */
import { useSyncExternalStore } from 'react';
import type { IconName } from './icon';

interface ToastAction {
  label: string;
  icon: IconName;
  run: () => unknown;
}

interface Toast {
  id: number;
  message: string;
  action?: ToastAction;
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

function show(message: string, action?: ToastAction) {
  clearTimeout(timer);
  set({ id: (current?.id ?? 0) + 1, message, ...(action && { action }) });
  timer = setTimeout(() => set(null), action ? 10_000 : 4000);
}

/** Kısa bilgi. `undo` verilirse “Geri al” düğmesi çıkar ve daha uzun durur. */
export const toast = (message: string, undo?: () => unknown): void =>
  show(message, undo && { label: 'Geri al', icon: 'undo', run: undo });

/** Kaçırılması sorun olmayan bir öneri; düğmesinin adını çağıran verir. */
export const offer = (message: string, action: ToastAction): void => show(message, action);

/** Yalnız `Toaster` içindir. */
export const useToast = (): Toast | null => useSyncExternalStore(subscribe, () => current);

/** Süresini beklemeden kaldırır: geri alınınca ve testlerin arasında. */
export const dismissToast = (): void => set(null);

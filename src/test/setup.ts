/**
 * Her test dosyasından önce çalışır (vite.config.ts, `setupFiles`): bellekte bir IndexedDB kurar,
 * jsdom'da olmayan tarayıcı parçalarını tamamlar, her testten sonra kayıtları ve tercihleri siler.
 */
import '@testing-library/jest-dom/vitest';
import 'fake-indexeddb/auto';
import { cleanup, configure } from '@testing-library/react';
import { afterEach, vi } from 'vitest';
import { clearAll } from '@/db/backup';
import { dismissToast } from '@/ui/toast';

configure({ asyncUtilTimeout: 5000 });

/*
 * jsdom ekrana çizmez; ölçü ve işaretçi yakalama yoktur. Burada yalnız davranış
 * için gereken en küçük karşılıkları var. Görünüm ve gerçek sürükleme bu testlerle sınanmaz.
 */
Element.prototype.setPointerCapture = () => {};
Element.prototype.releasePointerCapture = () => {};
Element.prototype.scrollIntoView = () => {};
window.scrollTo = () => {};
window.matchMedia = (query) =>
  Object.assign(new EventTarget(), {
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
  });
globalThis.ResizeObserver = class {
  observe() {}
  unobserve() {}
  disconnect() {}
};
URL.createObjectURL = vi.fn<() => string>(() => 'blob:test');
URL.revokeObjectURL = vi.fn<() => void>();

afterEach(async () => {
  cleanup();
  dismissToast();
  localStorage.clear();
  await clearAll();
});

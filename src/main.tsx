/**
 * Giriş noktası: stilleri yükler, yönlendiriciyi kurar, uygulamayı `#root` içine çizer.
 *
 * Sağlayıcı (provider) yığını yoktur: kayıtlar canlı sorguyla (db/db.ts), tercihler ve bildirimler
 * `useSyncExternalStore` ile okunur; hiçbiri React Context istemez.
 */
import '@fontsource-variable/archivo/wdth.css';
import './styles/tokens.css';
import './styles/tailwind.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter, createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { applyPreferences } from './lib/preferences';
import { setUpOffline } from './app/offline';
import { createRoutes } from './app/routes';

// index.html'deki betik ilk boyamayı yakalar; burada aynı tercih denetlenmiş hâliyle yeniden
// uygulanır.
applyPreferences();

// Önizleme, adres çubuğu bizim olmayan bir çerçevede açılır; yol orada bellekte tutulur. Koşul
// derlemede sabittir, normal derlemeye önizleme kodu girmez.
const isPreview = import.meta.env.MODE === 'onizleme';
if (isPreview) await (await import('./app/preview')).preparePreview();
else if (import.meta.env.PROD) setUpOffline();

// GitHub Pages'te uygulama bir alt adrestedir (scripts/build-pages.mjs). Vite'ın `base` değeri
// yönlendiriciye de verilir ki bağlantılar oradan kurulsun; öbür derlemelerde değer `/`dir.
const router = isPreview
  ? createMemoryRouter(createRoutes())
  : createBrowserRouter(createRoutes(), { basename: import.meta.env.BASE_URL });
const root = document.querySelector('#root');
if (!root) throw new Error('#root bulunamadı');

createRoot(root).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);

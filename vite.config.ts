import babel from '@rolldown/plugin-babel';
import tailwindcss from '@tailwindcss/vite';
import react, { reactCompilerPreset } from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';
import { offline } from './scripts/offline-plugin';

export default defineConfig(({ mode }) => ({
  plugins: [
    tailwindcss(),
    react(),
    babel({ presets: [reactCompilerPreset()] }),
    // Önizleme başka bir sayfanın içinde açılır, orada saklanacak dosya yoktur.
    mode !== 'onizleme' && offline(),
  ],
  resolve: { tsconfigPaths: true },
  // Önizleme tek bir sayfanın içinde açılır, adresler göreli olmalı (bkz. src/main.tsx).
  base: mode === 'onizleme' ? './' : '/',
  build: {
    rolldownOptions: {
      output: {
        // Kütüphaneler seyrek değişir: ayrı dururlarsa yeni sürümde yeniden inmezler.
        codeSplitting: {
          groups: [
            {
              name: 'react',
              test: /node_modules[\\/](react|react-dom|react-router|scheduler)[\\/]/,
            },
            { name: 'veri', test: /node_modules[\\/](dexie|dexie-react-hooks|zod)[\\/]/ },
            {
              name: 'radix',
              test: /node_modules[\\/](radix-ui|@radix-ui|@floating-ui|react-remove-scroll.*|react-style-singleton|aria-hidden|use-.*|cn|clsx|tailwind-merge|class-variance-authority)[\\/]/,
            },
          ],
        },
      },
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
    restoreMocks: true,
    testTimeout: 15_000,
    css: { modules: { classNameStrategy: 'non-scoped' } },
    coverage: { include: ['src/**/*.{ts,tsx}'], exclude: ['src/test/**', '**/*.test.*'] },
  },
}));

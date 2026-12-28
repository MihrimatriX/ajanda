import babel from '@rolldown/plugin-babel';
import react, { reactCompilerPreset } from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig(({ mode }) => ({
  plugins: [react(), babel({ presets: [reactCompilerPreset()] })],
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

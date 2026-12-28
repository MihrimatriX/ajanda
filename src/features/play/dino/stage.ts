/**
 * Tuvalin başı: boyut, ekran yoğunluğu, renkler. Çizimin kendisi draw.ts'dedir. React bu nesneyi effect
 * içinde kurar ve yalnız `paint` ile konuşur.
 */
import { draw, HEIGHT, readColors } from './draw';
import type { World } from './engine';

export interface Stage {
  paint: (world: World) => void;
  /** Tema ya da kapak rengi değişince. */
  refresh: () => void;
}

export function createStage(canvas: HTMLCanvasElement): Stage {
  // jsdom'da ve çok eski tarayıcıda `null` olur; oyun yine çalışır, yalnız çizilmez.
  const context = canvas.getContext('2d');
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  let colors = readColors(canvas);
  return {
    refresh: () => {
      colors = readColors(canvas);
    },
    paint: (world) => {
      const { clientWidth, clientHeight } = canvas;
      if (!context || clientHeight === 0) return;
      const density = window.devicePixelRatio || 1;
      const width = Math.round(clientWidth * density);
      const height = Math.round(clientHeight * density);
      // Boyutu yazmak tuvali siler ve pahalıdır; yalnız değişince yazılır.
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      const scale = height / HEIGHT;
      context.setTransform(scale, 0, 0, scale, 0, 0);
      draw(context, world, { width: width / scale, colors, calm: calm.matches });
    },
  };
}

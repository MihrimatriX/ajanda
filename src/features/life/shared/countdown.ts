/**
 * Kısa geri sayım: setler arası dinlenme ve tarifteki süreler.
 *
 * Saklanan, kalan süre değil bitiş anıdır; sekme uyusa da dönünce doğru sayı görünür. Telefon,
 * başka uygulamaya geçince sekmeyi bellekten atabilir; bitiş anı bu yüzden `sessionStorage`dadır.
 * Veritabanına yazılmaz: bir dakikalık sayaç ne kayıttır ne yedeğe girer.
 */
import { useEffect, useRef, useState } from 'react';
import { audio } from '@/lib/audio';
import { useSecond } from '@/lib/time';
import { chime } from '@/features/focus/chime';

const storageKey = (name: string) => `ajanda:sayac:${name}`;

function readEnd(name: string): number | null {
  try {
    return Number(sessionStorage.getItem(storageKey(name))) || null;
  } catch {
    return null;
  }
}

function writeEnd(name: string, end: number | null): void {
  try {
    if (end === null) sessionStorage.removeItem(storageKey(name));
    else sessionStorage.setItem(storageKey(name), String(end));
  } catch {
    // Depolama kapalı; sayaç bu sayfada yine çalışır.
  }
}

const nowSeconds = () => Math.floor(Date.now() / 1000);

export interface Countdown {
  /** Bitiş anı, epoch saniyesi; sayaç yoksa `null`. */
  end: number | null;
  start: (seconds: number) => void;
  extend: (seconds: number) => void;
  stop: () => void;
}

/** `name` sayacın kimliğidir; aynı adla açılan sayfa kaldığı yerden sürer. */
export function useCountdown(name: string): Countdown {
  const [end, setEnd] = useState(() => readEnd(name));
  const save = (next: number | null) => {
    writeEnd(name, next);
    setEnd(next);
  };
  return {
    end,
    start: (seconds) => {
      // Ses bağlamı ancak bir dokunuşla açılır; bitişte çalabilmesi için şimdiden uyandırılır.
      audio();
      save(nowSeconds() + seconds);
    },
    extend: (seconds) => save(Math.max(end ?? 0, nowSeconds()) + seconds),
    stop: () => save(null),
  };
}

/** Kalan saniye. Sıfıra ekran açıkken inerse zil çalar; bitmiş sayaçla açılan sayfa susar. */
export function useSecondsLeft(end: number): number {
  const left = Math.max(0, end - useSecond());
  const running = left > 0;
  const armed = useRef(false);
  useEffect(() => {
    if (!running && armed.current) chime();
    armed.current = running;
  }, [running]);
  return left;
}

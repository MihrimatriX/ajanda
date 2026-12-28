/**
 * Dizicinin saati. Adımları zamanlayıcı değil ses saati çalar: zamanlayıcı yalnız yakın gelecekteki
 * adımları planlar (`rhythm.ts`, `plan`), sayfa meşgulken gecikse de ritim bozulmaz. Ekrandaki işaret
 * de aynı saati izler, sesten ayrılmaz.
 */
import { useEffect, useEffectEvent, useState } from 'react';
import { audio } from '@/lib/audio';
import { playVoice } from './drum-sounds';
import { speaker } from './instrument';
import { plan, reached, rowOf, voices, type Beat, type Pattern } from './rhythm';

/** Zamanlayıcının aralığı, ms; `LOOKAHEAD`den birkaç kat kısa olmalıdır. */
const TICK = 25;

export function useSequencer({ bpm, steps }: Pattern) {
  // Çalarken bağlam, dururken `null`.
  const [context, setContext] = useState<AudioContext | null>(null);
  const [step, setStep] = useState<number | null>(null);

  // Effect Event: kalıp ya da tempo çalarken değişince saat baştan kurulmaz, sonraki adım yenisini
  // okur.
  const advance = useEffectEvent((target: AudioContext, output: AudioNode, from: Beat) => {
    const { due, next } = plan(from, target.currentTime, bpm);
    for (const { step: at, time } of due)
      for (const { id } of voices) if (rowOf(steps, id)[at]) playVoice(target, id, time, output);
    return { due, next };
  });

  useEffect(() => {
    if (!context) return undefined;
    const output = context.createGain();
    output.connect(speaker(context));
    let next: Beat = { step: 0, time: context.currentTime + 0.06 };
    let queue: Beat[] = [];
    const tick = () => {
      const result = advance(context, output, next);
      next = result.next;
      queue.push(...result.due);
    };
    tick();
    const timer = setInterval(tick, TICK);

    let frame = 0;
    const draw = () => {
      // Kulaklık sesi geç verir; işaret duyulanla birlikte yürüsün. Bilmeyen tarayıcı 0 ya da boş verir.
      const { step: now, rest } = reached(
        queue,
        context.currentTime - (context.outputLatency || 0),
      );
      queue = rest;
      if (now !== null) setStep(now);
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);

    // Arkadaki sekmede zamanlayıcı saniyede bire düşer, ritim delinir; susmak daha iyi.
    const onVisibility = () => {
      if (document.hidden) setContext(null);
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      clearInterval(timer);
      cancelAnimationFrame(frame);
      document.removeEventListener('visibilitychange', onVisibility);
      // Önceden planlanmış vuruşlar ve süren zil de susar; birden kesilse “çıt” duyulurdu.
      output.gain.setTargetAtTime(0, context.currentTime, 0.01);
      setTimeout(() => output.disconnect(), 100);
    };
  }, [context]);

  return {
    playing: context !== null,
    /** Sesi duyulan adım; çalmıyorsa `null`. */
    step: context ? step : null,
    /** Tıklama işleyicisinden çağrılır. Tarayıcı ses veremiyorsa `false`. */
    start: (): boolean => {
      setStep(null);
      const next = audio();
      setContext(next);
      return next !== null;
    },
    stop: () => setContext(null),
  };
}

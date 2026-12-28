/**
 * Piyanoya benzer tek ses: giderek zayıflayan altı armoniğin toplamı, vurunca açılıp kendiliğinden
 * sönen seviye. Örneklenmiş gerçek ses birkaç megabayt olurdu; bu anında hazırdır ama yapaydır.
 */
import { frequencyOf } from './notes';

/** Armoniklerin güçleri; ilki notanın kendisi. */
const harmonics = [0, 1, 0.46, 0.26, 0.12, 0.07, 0.04];
const waves = new WeakMap<AudioContext, PeriodicWave>();

function waveOf(context: AudioContext): PeriodicWave {
  let wave = waves.get(context);
  if (!wave) {
    wave = context.createPeriodicWave(
      new Float32Array(harmonics.length),
      new Float32Array(harmonics),
    );
    waves.set(context, wave);
  }
  return wave;
}

const ATTACK = 0.006;
const RELEASE = 0.07;

export interface Voice {
  /** Notayı `at` anında bırakır; hemen kesmez, kısa sürede söndürür. */
  stop: (at: number) => void;
}

export function startNote(
  context: AudioContext,
  output: AudioNode,
  midi: number,
  at: number = context.currentTime,
): Voice {
  // Kalın teller uzun, inceler kısa söner.
  const decay = 1.5 * 2 ** ((60 - midi) / 24);
  const gain = context.createGain();
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(0.32, at + ATTACK);
  gain.gain.setTargetAtTime(0, at + ATTACK, decay);

  // Vuruş parlaktır, ses söndükçe koyulaşır.
  const filter = context.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(frequencyOf(midi) * 9, at);
  filter.frequency.setTargetAtTime(frequencyOf(midi) * 2.5, at, 0.35);

  const oscillator = context.createOscillator();
  oscillator.setPeriodicWave(waveOf(context));
  oscillator.frequency.value = frequencyOf(midi);
  oscillator.connect(filter).connect(gain).connect(output);
  oscillator.start(at);
  // Bırakma hiç gelmese de nota asılı kalmaz: duyulmaz olunca kendisi durur.
  oscillator.stop(at + decay * 6);
  oscillator.addEventListener('ended', () => gain.disconnect());

  return {
    stop: (when) => {
      // Açılış bitmeden sönme başlatılırsa sıraları karışır ve ses yeniden yükselir.
      const start = Math.max(when, at + ATTACK * 2);
      gain.gain.setTargetAtTime(0, start, RELEASE);
      oscillator.stop(Math.min(start + RELEASE * 8, at + decay * 6));
    },
  };
}

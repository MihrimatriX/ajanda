/**
 * Sekiz davul sesi, dosyasız. Deri sesleri perdesi hızla düşen bir dalga, ziller ve el çırpma
 * süzgeçten geçen gürültüdür. Değerler kulağa göre seçildi, bir kuralı yoktur.
 */
import { speaker } from './instrument';
import type { VoiceId } from './rhythm';

const noises = new WeakMap<AudioContext, AudioBuffer>();

/** İki saniyelik beyaz gürültü; bağlam başına bir kez üretilir, her vuruş onu baştan çalar. */
function noiseOf(context: AudioContext): AudioBuffer {
  let buffer = noises.get(context);
  if (!buffer) {
    buffer = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
    const samples = buffer.getChannelData(0);
    // Tarayıcı tek seferde en çok 65.536 bayt rastgele sayı verir.
    const chunk = new Int16Array(32_768);
    for (let start = 0; start < samples.length; start += chunk.length) {
      crypto.getRandomValues(chunk);
      for (let i = 0; i < chunk.length && start + i < samples.length; i += 1)
        samples[start + i] = (chunk[i] ?? 0) / 32_768;
    }
    noises.set(context, buffer);
  }
  return buffer;
}

interface Hit {
  context: AudioContext;
  output: AudioNode;
  at: number;
}

/** Birden yükselip sönen ses seviyesi; kaynak bitince bağlantısını kendi koparır. */
function play(
  { context, output, at }: Hit,
  source: AudioScheduledSourceNode,
  { volume, length, delay = 0 }: { volume: number; length: number; delay?: number },
  filter?: BiquadFilterNode,
): void {
  const start = at + delay;
  const gain = context.createGain();
  gain.gain.setValueAtTime(volume, start);
  // Üstel iniş sıfıra varamaz; duyulmayacak kadar küçük bir değerde biter.
  gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
  if (filter) source.connect(filter).connect(gain);
  else source.connect(gain);
  gain.connect(output);
  source.start(start);
  source.stop(start + length);
  source.addEventListener('ended', () => gain.disconnect());
}

/** Deri: perde `from`dan `to`ya düşer. */
function skin(
  hit: Hit,
  sound: { from: number; to: number; drop: number; volume: number; length: number },
): void {
  const oscillator = hit.context.createOscillator();
  oscillator.frequency.setValueAtTime(sound.from, hit.at);
  oscillator.frequency.exponentialRampToValueAtTime(sound.to, hit.at + sound.drop);
  play(hit, oscillator, sound);
}

/** Zil, trampet teli, el çırpma. */
function hiss(
  hit: Hit,
  sound: {
    filter: 'highpass' | 'bandpass';
    frequency: number;
    volume: number;
    length: number;
    delay?: number;
  },
): void {
  const source = hit.context.createBufferSource();
  source.buffer = noiseOf(hit.context);
  const filter = hit.context.createBiquadFilter();
  filter.type = sound.filter;
  filter.frequency.value = sound.frequency;
  play(hit, source, sound, filter);
}

const recipes: Record<VoiceId, (hit: Hit) => void> = {
  kick: (hit) => {
    skin(hit, { from: 150, to: 46, drop: 0.11, volume: 0.95, length: 0.42 });
    // Tokmağın değdiği an; küçük hoparlör kalın sesi veremez, vuruşu bundan duyar.
    hiss(hit, { filter: 'bandpass', frequency: 2400, volume: 0.18, length: 0.02 });
  },
  snare: (hit) => {
    skin(hit, { from: 240, to: 170, drop: 0.05, volume: 0.42, length: 0.13 });
    hiss(hit, { filter: 'highpass', frequency: 1300, volume: 0.42, length: 0.2 });
  },
  hat: (hit) => hiss(hit, { filter: 'highpass', frequency: 7800, volume: 0.26, length: 0.055 }),
  openHat: (hit) => hiss(hit, { filter: 'highpass', frequency: 7200, volume: 0.24, length: 0.34 }),
  lowTom: (hit) => skin(hit, { from: 150, to: 88, drop: 0.16, volume: 0.7, length: 0.38 }),
  highTom: (hit) => skin(hit, { from: 240, to: 150, drop: 0.13, volume: 0.62, length: 0.3 }),
  clap: (hit) => {
    // Birkaç el aynı anda çırpmaz; art arda üç kısa patlama, sonra kuyruk.
    for (const delay of [0, 0.011, 0.023])
      hiss(hit, { filter: 'bandpass', frequency: 1500, volume: 0.5, length: 0.018, delay });
    hiss(hit, { filter: 'bandpass', frequency: 1500, volume: 0.5, length: 0.16, delay: 0.034 });
  },
  crash: (hit) => {
    hiss(hit, { filter: 'highpass', frequency: 5200, volume: 0.3, length: 1.3 });
    hiss(hit, { filter: 'bandpass', frequency: 3400, volume: 0.16, length: 0.5 });
  },
};

/** Sesi `at` anında (ses saatine göre saniye) çalar. */
export function playVoice(
  context: AudioContext,
  voice: VoiceId,
  at: number = context.currentTime,
  output: AudioNode = speaker(context),
): void {
  recipes[voice]({ context, output, at });
}

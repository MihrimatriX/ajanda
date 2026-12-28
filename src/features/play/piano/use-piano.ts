/**
 * Piyanonun çalan yanı: basılan tuşların sesi, kayıt ve kaydı dinleme.
 *
 * Her basışın bir kaynağı vardır (parmak, klavye tuşu); ses de kayıt da nota ile değil kaynakla
 * kapanır, iki parmak aynı tuştayken biri kalkınca öbürü susmaz. Pencere odağı ya da sekme
 * değişince, sayfadan çıkınca bütün kaynaklar bırakılır: “tuş kalktı” olayı o sırada hiç gelmez.
 */
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { writeDocument } from '@/db/db';
import { speaker } from '@/features/play/drums/instrument';
import { audio } from '@/lib/audio';
import { toast } from '@/ui/toast';
import { startNote, type Voice } from './piano-sound';
import {
  durationOf,
  elapsed,
  finish,
  MAX_SECONDS,
  newTake,
  noteOff,
  noteOn,
  soundingAt,
  startingIn,
  tonesOf,
  type Notes,
  type Take,
  type Tone,
} from './recording';

/** Kaydın saati. Ses bağlamı yokken de ilerler; tarayıcı ses veremese bile kayıt doğru kalır. */
const now = () => performance.now() / 1000;

/** Dinlerken notaların önceden planlandığı pay, saniye; nedeni davuldaki `LOOKAHEAD` ile aynı. */
const LOOKAHEAD = 0.12;

const NO_SOUND = 'Bu tarayıcı ses üretemiyor. Başka bir tarayıcıda dene.';

/** `onPlayed`, kayıt dinlenirken yeni bir nota duyulunca çağrılır; telefonda o oktava geçilir. */
export function usePiano(saved: Notes, onPlayed: (midi: number) => void) {
  const [down, setDown] = useState<readonly { source: string; midi: number }[]>([]);
  // Ses üretilemese de basış izlenir; o zaman sesi `null`dır.
  const voices = useRef(new Map<string, Voice | null>());
  const take = useRef<Take | null>(null);
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [playback, setPlayback] = useState<{ context: AudioContext; tones: Tone[] } | null>(null);
  const [sounding, setSounding] = useState<readonly number[]>([]);
  const [message, setMessage] = useState('');

  const release = (source: string) => {
    const voice = voices.current.get(source);
    if (voice === undefined) return;
    const context = audio();
    // Dokunmatikte tarayıcı sesi parmak kalkınca açar; ilk nota o zaman başlar, hemen kesilmesin.
    if (context) voice?.stop(context.currentTime + (context.state === 'running' ? 0 : 0.3));
    voices.current.delete(source);
    setDown((presses) => presses.filter((press) => press.source !== source));
    if (take.current) take.current = noteOff(take.current, source, now());
  };

  const releaseAll = () => {
    for (const source of voices.current.keys()) release(source);
  };

  const press = (source: string, midi: number) => {
    release(source);
    const context = audio();
    if (!context) setMessage(NO_SOUND);
    voices.current.set(source, context && startNote(context, speaker(context), midi));
    setDown((presses) => [...presses, { source, midi }]);
    if (take.current) take.current = noteOn(take.current, source, midi, now());
  };

  const record = () => {
    setPlayback(null);
    take.current = newTake;
    setSeconds(0);
    setRecording(true);
    setMessage('Kayıttasın. Süre ilk notayla başlar.');
  };

  const finishRecording = (done: string) => {
    if (!take.current) return;
    const notes = finish(take.current, now());
    take.current = null;
    setRecording(false);
    if (notes.length === 0) {
      setMessage('Hiç nota çalmadın, kayıt yapılmadı.');
      return;
    }
    setMessage(done);
    void writeDocument('piano', { notes });
    if (saved.length > 0)
      toast('Yeni kayıt eskisinin yerine geçti.', () => writeDocument('piano', { notes: saved }));
  };

  const listen = () => {
    const context = audio();
    setMessage(context ? '' : NO_SOUND);
    setSounding([]);
    setPlayback(context && { context, tones: tonesOf(saved) });
  };

  const onHidden = useEffectEvent(() => {
    if (!document.hidden) return;
    releaseAll();
    setPlayback(null);
    finishRecording('Sekme değişince kayıt durdu. O ana kadar çaldığın saklandı.');
  });
  const onBlur = useEffectEvent(releaseAll);
  const onLeave = useEffectEvent(() => {
    releaseAll();
    finishRecording('');
  });
  useEffect(() => {
    window.addEventListener('blur', onBlur);
    document.addEventListener('visibilitychange', onHidden);
    return () => {
      window.removeEventListener('blur', onBlur);
      document.removeEventListener('visibilitychange', onHidden);
      onLeave();
    };
  }, []);

  const onTick = useEffectEvent(() => {
    if (!take.current) return;
    const at = elapsed(take.current, now());
    setSeconds(at);
    if (at >= MAX_SECONDS)
      finishRecording('Kayıt en çok 2 dakika sürer, burada durdu. Çaldığın saklandı.');
  });
  useEffect(() => {
    if (!recording) return undefined;
    const timer = setInterval(onTick, 200);
    return () => clearInterval(timer);
  }, [recording]);

  const onSounding = useEffectEvent((midis: readonly number[]) => {
    setSounding(midis);
    const last = midis.at(-1);
    if (last !== undefined) onPlayed(last);
  });
  useEffect(() => {
    if (!playback) return undefined;
    const { context, tones } = playback;
    const output = context.createGain();
    output.connect(speaker(context));
    const start = context.currentTime + 0.1;
    const end = durationOf(tones) + 0.4;
    let planned = 0;
    const tick = () => {
      const until = context.currentTime - start + LOOKAHEAD;
      for (const { midi, at, length } of startingIn(tones, planned, until))
        startNote(context, output, midi, start + at).stop(start + at + length);
      planned = Math.max(planned, until);
    };
    tick();
    const timer = setInterval(tick, 25);

    let frame = 0;
    let shown = '';
    const draw = () => {
      // Kulaklığın gecikmesi kadar geri: tuş, sesi duyulunca basılı görünür.
      const at = context.currentTime - (context.outputLatency || 0) - start;
      const midis = soundingAt(tones, at);
      if (String(midis) !== shown) {
        shown = String(midis);
        onSounding(midis);
      }
      if (at > end) setPlayback(null);
      else frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => {
      clearInterval(timer);
      cancelAnimationFrame(frame);
      output.gain.setTargetAtTime(0, context.currentTime, 0.03);
      setTimeout(() => output.disconnect(), 300);
    };
  }, [playback]);

  return {
    /** Basılı görünen notalar: çalınanlar ve kayıttan duyulanlar. */
    active: [...down.map(({ midi }) => midi), ...(playback ? sounding : [])],
    press,
    release,
    releaseAll,
    recording,
    /** Süren kaydın saniyesi. */
    seconds,
    record,
    finishRecording: () => finishRecording('Kayıt hazır.'),
    listening: playback !== null,
    listen,
    stopListening: () => setPlayback(null),
    message,
  };
}

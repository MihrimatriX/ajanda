/**
 * `/mola/davul`: elle çalınan sekiz ped ve on altı adımlık dizici. Kalıp `drums` belgesindedir ve her
 * dokunuşta yazılır. Pedlerin tuşları harf değil rakamdır: Türkçe Q ve F klavyede yerleri aynıdır.
 */
import { useEffect, useEffectEvent, useRef, useState, type KeyboardEvent } from 'react';
import { updateDocument, useStoredDocument, writeDocument } from '@/db/db';
import { GamePage, Keys } from '@/features/play/game-page';
import { audio } from '@/lib/audio';
import { Button } from '@/ui/button';
import { Section } from '@/ui/page';
import { Slider } from '@/ui/slider';
import { toast } from '@/ui/toast';
import { playVoice } from './drum-sounds';
import styles from './drums-page.module.css';
import { isPageKey } from '@/lib/keys';
import {
  isEmpty,
  MAX_BPM,
  MIN_BPM,
  moveCell,
  presetOf,
  presets,
  rowOf,
  toggleStep,
  voices,
  type Cell,
  type Pattern,
  type VoiceId,
} from './rhythm';
import { useSequencer } from './use-sequencer';

function Pads({ onHit }: { onHit: (voice: VoiceId) => void }) {
  // Yalnız klavye için: parmak ve fareyle basılanı `:active` gösterir.
  const [held, setHeld] = useState<readonly string[]>([]);

  const onKeyDown = useEffectEvent((event: globalThis.KeyboardEvent) => {
    const voice = voices[Number(event.key) - 1];
    if (!voice || !isPageKey(event)) return;
    onHit(voice.id);
    setHeld((keys) => [...keys, event.key]);
  });
  useEffect(() => {
    const onKeyUp = (event: globalThis.KeyboardEvent) =>
      setHeld((keys) => keys.filter((key) => key !== event.key));
    const onBlur = () => setHeld([]);
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, []);

  return (
    <div role="group" aria-label="Davul takımı" className={`tones ${styles.pads}`}>
      {voices.map(({ id, name }, i) => (
        <button
          key={id}
          type="button"
          aria-keyshortcuts={String(i + 1)}
          data-key={i + 1}
          data-held={held.includes(String(i + 1)) || undefined}
          // Tıklama parmak kalkınca gelir, vuruş basınca duyulmalıdır.
          onPointerDown={(event) => {
            if (event.button === 0) onHit(id);
          }}
          // Dokunmatikte tarayıcı sesi basışta değil, parmak kalkınca açar; ilk vuruş kaybolmasın.
          onPointerUp={() => audio()}
          onKeyDown={(event) => {
            if (event.repeat) event.preventDefault();
          }}
          onClick={(event) => {
            // `detail` 0: Enter, boşluk ya da ekran okuyucu. Fareninki yukarıda çalındı.
            if (event.detail === 0) onHit(id);
          }}
        >
          {name}
        </button>
      ))}
    </div>
  );
}

function Grid({
  steps,
  now,
  onToggle,
}: {
  steps: Pattern['steps'];
  now: number | null;
  onToggle: (voice: VoiceId, step: number) => void;
}) {
  const grid = useRef<HTMLDivElement>(null);
  // 128 düğme Tab sırasında tek duraktır; içinde ok tuşlarıyla gezilir.
  const [stop, setStop] = useState<Cell>({ voice: 0, step: 0 });

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const next = moveCell(stop, event.key);
    if (!next) return;
    event.preventDefault();
    grid.current?.querySelector<HTMLElement>(`[data-cell="${next.voice}-${next.step}"]`)?.focus();
  };

  return (
    <div ref={grid} role="group" aria-label="Adımlar" className={`tones ${styles.grid}`}>
      {voices.map(({ id, name }, voice) => (
        <div key={id} className={styles.line}>
          <span className={styles.name}>{name}</span>
          <div className={styles.cells}>
            {rowOf(steps, id).map((on, step) => (
              <button
                // oxlint-disable-next-line react/no-array-index-key -- adımın kimliği sırasıdır
                key={step}
                type="button"
                aria-label={`${name}, ${step + 1}. adım`}
                aria-pressed={on}
                data-cell={`${voice}-${step}`}
                data-now={step === now || undefined}
                tabIndex={stop.voice === voice && stop.step === step ? 0 : -1}
                onFocus={() => setStop({ voice, step })}
                onKeyDown={onKeyDown}
                onClick={() => onToggle(id, step)}
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

export function DrumsPage() {
  const pattern = useStoredDocument('drums');
  const { steps, bpm } = pattern;
  const { playing, step, start, stop } = useSequencer(pattern);
  const [mute, setMute] = useState(false);
  const empty = isEmpty(steps);
  const current = presetOf(steps);

  const hit = (voice: VoiceId) => {
    const context = audio();
    setMute(!context);
    if (context) playVoice(context, voice);
  };

  /** Kalıbı değiştirir. Elle kurulan ritim kaybolmasın: yalnız o zaman geri alma önerilir. */
  const replace = async (next: Pattern, message: string) => {
    await writeDocument('drums', next);
    if (!empty && !current) toast(message, () => writeDocument('drums', pattern));
  };

  return (
    <GamePage
      title="Davul"
      helpTitle="Nasıl çalınır"
      help={
        <>
          <p>
            Pedlere dokunarak ya da rakam tuşlarıyla çal. Altta bir satır bir sestir, on altı adım
            soldan sağa döner; açık adımda ses duyulur. Çalarken de değiştirebilirsin.
          </p>
          <Keys
            items={[
              ['1 – 8', 'Pedleri çal'],
              ['Ok tuşları', 'Adımlar arasında gez'],
              ['Boşluk', 'Adımı aç ya da kapat'],
            ]}
          />
        </>
      }
    >
      <div className={styles.page}>
        <Pads onHit={hit} />
        <Section
          title="Ritim"
          actions={
            <Button
              variant="quiet"
              size="s"
              icon="trash"
              disabled={empty}
              onClick={async () => {
                await writeDocument('drums', { bpm, steps: {} });
                toast('Ritim temizlendi.', () => writeDocument('drums', pattern));
              }}
            >
              Temizle
            </Button>
          }
        >
          <div>
            <div className={styles.transport}>
              <Button
                variant="primary"
                icon={playing ? 'stop' : 'play'}
                onClick={() => {
                  if (playing) stop();
                  else setMute(!start());
                }}
              >
                {playing ? 'Durdur' : 'Çal'}
              </Button>
              <Slider
                label="Tempo"
                min={MIN_BPM}
                max={MAX_BPM}
                value={bpm}
                format={(value) => `${value} vuruş/dk`}
                onChange={(value) =>
                  void updateDocument('drums', (saved) => ({ ...saved, bpm: value }))
                }
              />
            </div>
            <div role="group" aria-label="Hazır ritimler" className={styles.presets}>
              {presets.map((preset) => (
                <Button
                  key={preset.name}
                  size="s"
                  aria-pressed={current?.name === preset.name}
                  onClick={() =>
                    void replace({ bpm: preset.bpm, steps: preset.steps }, 'Ritmin değişti.')
                  }
                >
                  {preset.name}
                </Button>
              ))}
            </div>
            <p role="status" className={mute ? styles.error : 'muted small'}>
              {mute
                ? 'Bu tarayıcı ses üretemiyor. Başka bir tarayıcıda dene.'
                : empty && 'Ritim boş. Hazır birini seç ya da adımlara dokunup kendin kur.'}
            </p>
            <Grid
              steps={steps}
              now={step}
              onToggle={(voice, at) =>
                void updateDocument('drums', (saved) => toggleStep(saved, voice, at))
              }
            />
          </div>
        </Section>
      </div>
    </GamePage>
  );
}

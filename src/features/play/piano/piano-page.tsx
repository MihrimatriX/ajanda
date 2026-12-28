/**
 * `/mola/piyano`: iki oktavlık piyano ve tek kayıt. Kayıt ses değil nota listesidir (`piano` belgesi):
 * küçüktür, yedeğe girer ve dinlerken tuşlar da görünür.
 */
import { useState } from 'react';
import { useStoredDocument, writeDocument } from '@/db/db';
import { GamePage, Keys } from '@/features/play/game-page';
import { formatNumber } from '@/lib/numbers';
import { Button } from '@/ui/button';
import { Checkbox, Segmented } from '@/ui/field';
import { Section } from '@/ui/page';
import { toast } from '@/ui/toast';
import { Keyboard } from './keyboard';
import { letterOf, noteName, octaveOf, octaves, type Layout } from './notes';
import styles from './piano-page.module.css';
import { durationOf, formatClock } from './recording';
import { usePiano } from './use-piano';

/** Bir oktavın adı: “Do 4 – Si 4”. */
const rangeOf = (notes: readonly number[]) =>
  `${noteName(notes[0] ?? 0)} – ${noteName(notes.at(-1) ?? 0)}`;

export function PianoPage() {
  const saved = useStoredDocument('piano');
  const [octave, setOctave] = useState(0);
  const [showNames, setShowNames] = useState(true);
  const [layout, setLayout] = useState<Layout>('q');
  const piano = usePiano(saved.notes, (midi) =>
    setOctave(octaves.findIndex((notes) => notes.includes(midi))),
  );
  const { recording, listening } = piano;
  const has = saved.notes.length > 0;

  return (
    <GamePage
      title="Piyano"
      helpTitle="Nasıl çalınır"
      help={
        <>
          <p>
            Tuşlara dokun, parmağını basılı kaydır ya da bilgisayarın klavyesiyle çal. Birkaç nota
            aynı anda çalınır.
          </p>
          <Keys
            items={[
              ...octaves.map(
                (notes) =>
                  [notes.map((midi) => letterOf(midi, layout)).join(' '), rangeOf(notes)] as const,
              ),
              ['Ok tuşları', 'Odaktaki tuştan yana ya da bir oktav öteye geç'],
              ['Boşluk', 'Odaktaki tuşu çal'],
            ]}
          />
        </>
      }
    >
      <div className={styles.page}>
        <div className="stack">
          <div className={styles.options}>
            <div className={styles.octaves}>
              <Segmented
                label="Oktav"
                value={String(octave)}
                onChange={(value) => {
                  piano.releaseAll();
                  setOctave(Number(value));
                }}
                options={octaves.map((notes, i) => ({
                  value: String(i),
                  label: `Oktav ${octaveOf(notes[0] ?? 0)}`,
                }))}
              />
            </div>
            <Checkbox
              label="Nota adları"
              checked={showNames}
              onChange={(event) => setShowNames(event.target.checked)}
            />
          </div>
          <Keyboard
            active={piano.active}
            octave={octave}
            showNames={showNames}
            layout={layout}
            onLayout={setLayout}
            onPress={piano.press}
            onRelease={piano.release}
            onReleaseAll={piano.releaseAll}
          />
        </div>
        <Section title="Kayıt">
          {recording || has ? (
            <p className={styles.time}>
              <span className="numeral">
                {formatClock(recording ? piano.seconds : durationOf(saved.notes))}
              </span>
              <span className="muted">
                {recording ? 'en çok 2:00' : `${formatNumber(saved.notes.length)} nota`}
              </span>
            </p>
          ) : (
            <p>Çaldığını kaydet, sonra dinle. En çok 2 dakika sürer.</p>
          )}
          <div className="row">
            {has && !recording && (
              <Button
                key="listen"
                variant="primary"
                icon={listening ? 'stop' : 'play'}
                onClick={listening ? piano.stopListening : piano.listen}
              >
                {listening ? 'Durdur' : 'Dinle'}
              </Button>
            )}
            {/* `key`: yazısı değişse de aynı düğmedir, odak üstünde kalır. */}
            <Button
              key="record"
              variant={recording || !has ? 'primary' : 'plain'}
              icon={recording ? 'stop' : 'record'}
              onClick={recording ? piano.finishRecording : piano.record}
            >
              {recording ? 'Kaydı bitir' : has ? 'Yeniden kaydet' : 'Kayda başla'}
            </Button>
            {has && !recording && (
              <Button
                key="delete"
                variant="quiet"
                icon="trash"
                onClick={async () => {
                  piano.stopListening();
                  await writeDocument('piano', { notes: [] });
                  toast('Kayıt silindi.', () => writeDocument('piano', saved));
                }}
              >
                Sil
              </Button>
            )}
          </div>
          <p role="status" className="muted small">
            {piano.message}
          </p>
        </Section>
      </div>
    </GamePage>
  );
}

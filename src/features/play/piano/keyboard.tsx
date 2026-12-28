/**
 * Piyanonun tuşları. Fare ve parmak, klavyenin harfleri ve odaktaki tuş aynı iki işleve çıkar:
 * `onPress(kaynak, nota)` ve `onRelease(kaynak)`.
 *
 * İşaretçiyi tuş değil bütün klavye yakalar: parmak basılı kayınca altına gelen tuş çalar, nerede
 * kalkarsa kalksın haber gelir.
 */
import {
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
} from 'react';
import { isInstrumentKey } from '@/features/play/drums/instrument';
import styles from './keyboard.module.css';
import {
  detectLayout,
  isBlack,
  letterOf,
  moveNote,
  noteName,
  noteOfCode,
  octaves,
  shortName,
  whitesBefore,
  type Layout,
} from './notes';

const noteAt = (element: Element | null): number | null => {
  const midi = element?.closest<HTMLElement>('[data-midi]')?.dataset.midi;
  return midi === undefined ? null : Number(midi);
};

export function Keyboard({
  active,
  octave,
  showNames,
  layout,
  onLayout,
  onPress,
  onRelease,
  onReleaseAll,
}: {
  /** Basılı görünen notalar. */
  active: readonly number[];
  /** Dar ekranda görünen oktavın sırası; genişte hepsi görünür. */
  octave: number;
  showNames: boolean;
  layout: Layout;
  onLayout: (layout: Layout) => void;
  onPress: (source: string, midi: number) => void;
  onRelease: (source: string) => void;
  onReleaseAll: () => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  /** Basılı işaretçiler ve altlarındaki nota; klavyenin dışındaysa `null`. */
  const pointers = useRef(new Map<number, number | null>());
  // Her oktav Tab sırasında bir duraktır: dar ekranda gizli oktav, durağı yanında götürmesin.
  const [stops, setStops] = useState(() => octaves.map(([first = 0]) => first));

  const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
    // macOS, Cmd basılıyken bırakılan tuşu haber vermez.
    if (event.key === 'Meta') onReleaseAll();
    const midi = noteOfCode(event.code);
    if (midi === null || !isInstrumentKey(event)) return;
    onLayout(detectLayout(event.code, event.key) ?? layout);
    onPress(event.code, midi);
  });
  const onKeyUp = useEffectEvent((event: KeyboardEvent) => onRelease(event.code));
  useEffect(() => {
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('keyup', onKeyUp);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  const slide = (id: number, midi: number | null) => {
    if (pointers.current.get(id) === midi) return;
    pointers.current.set(id, midi);
    if (midi === null) onRelease(`pointer-${id}`);
    else onPress(`pointer-${id}`, midi);
  };
  const lift = (event: PointerEvent) => {
    pointers.current.delete(event.pointerId);
    onRelease(`pointer-${event.pointerId}`);
  };

  return (
    // Tuşlar kendi başlarına düğmedir; buradaki dinleyiciler yalnız kayan parmağı izler.
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
    <div
      ref={root}
      role="group"
      aria-label="Piyano tuşları"
      className={styles.keyboard}
      onPointerDown={(event) => {
        if (event.button !== 0) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        slide(event.pointerId, noteAt(event.target as Element));
      }}
      onPointerMove={({ pointerId, clientX, clientY }) => {
        if (pointers.current.has(pointerId))
          slide(pointerId, noteAt(document.elementFromPoint(clientX, clientY)));
      }}
      onPointerUp={lift}
      onPointerCancel={lift}
      onLostPointerCapture={lift}
      // Uzun basış telefonda menü açmasın.
      onContextMenu={(event) => event.preventDefault()}
    >
      {octaves.map((notes, index) => (
        <div key={notes[0]} className={styles.octave} data-shown={index === octave || undefined}>
          {notes.map((midi) => (
            <button
              key={midi}
              type="button"
              aria-label={noteName(midi)}
              aria-keyshortcuts={letterOf(midi, layout)}
              data-midi={midi}
              data-letter={letterOf(midi, layout)}
              data-active={active.includes(midi) || undefined}
              className={isBlack(midi) ? styles.black : styles.white}
              style={{ '--at': whitesBefore(midi) } as CSSProperties}
              tabIndex={stops[index] === midi ? 0 : -1}
              onFocus={() => setStops(stops.with(index, midi))}
              // Odak giderken basılı kalan Enter'ın bırakıldığını bu tuş duymaz.
              onBlur={() => onRelease('focus')}
              onKeyDown={(event) => {
                if (event.altKey || event.ctrlKey || event.metaKey) return;
                const next = moveNote(midi, event.key);
                if (next !== null) {
                  event.preventDefault();
                  root.current?.querySelector<HTMLElement>(`[data-midi="${next}"]`)?.focus();
                } else if (event.key === 'Enter' || event.key === ' ') {
                  // Tıklama tuş kalkınca gelirdi; nota basınca başlar, bırakınca biter.
                  event.preventDefault();
                  if (!event.repeat) onPress('focus', midi);
                }
              }}
              onKeyUp={(event) => {
                if (event.key !== 'Enter' && event.key !== ' ') return;
                event.preventDefault();
                onRelease('focus');
              }}
              onClick={(event) => {
                // Buraya yalnız ekran okuyucunun tıklaması düşer; bırakması olmadığı için kısa çalar.
                if (event.detail !== 0) return;
                onPress(`click-${midi}`, midi);
                setTimeout(() => onRelease(`click-${midi}`), 500);
              }}
            >
              {showNames && !isBlack(midi) && shortName(midi)}
            </button>
          ))}
        </div>
      ))}
    </div>
  );
}

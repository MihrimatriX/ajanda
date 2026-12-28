/**
 * `/mola/gorsel-saka`: kendi görselinin ya da hazır bir çizimin üstüne yazı koyup PNG olarak indirme.
 *
 * Taslak yalnız bu bileşenin durumundadır. Görsel veritabanına yazılsaydı her yedek onu da taşırdı;
 * iş zaten indirilen dosyayla biter.
 */
import { useEffect, useRef, useState, type DragEvent } from 'react';
import { GamePage, Keys } from '@/features/play/game-page';
import { canvasToBlob, downloadBlob } from '@/lib/files';
import { focusOnMount } from '@/lib/focus';
import { newId } from '@/lib/random';
import { Button, IconButton } from '@/ui/button';
import { Segmented, TextArea } from '@/ui/field';
import { Section } from '@/ui/page';
import { Slider } from '@/ui/slider';
import { toast } from '@/ui/toast';
import { boxOf, MAX_SIZE, MIN_SIZE, moveTo, type Caption, type Measure } from './layout';
import styles from './meme-page.module.css';
import {
  ACCEPT,
  createMeasure,
  fileProblem,
  loadFont,
  openFile,
  openPicture,
  type Picture,
} from './picture';
import { Stage } from './stage';
import { svgUrl, templates } from './templates';

/** Fazlası görseli okunmaz yapar, listeyi de uzatır. */
const MAX_CAPTIONS = 8;

const caption = (text: string, y: number): Caption => ({
  id: newId(),
  text,
  x: 0.5,
  y,
  size: 10,
  color: 'white',
});

/** Pano yalnız güvenli adreste (https) vardır; resim yazmayı her tarayıcı bilmez. */
const canCopy = () =>
  'ClipboardItem' in window && 'clipboard' in navigator && 'write' in navigator.clipboard;

function Editor({
  picture,
  captions,
  onChange,
  onChoose,
}: {
  picture: Picture;
  captions: readonly Caption[];
  onChange: (change: (captions: readonly Caption[]) => readonly Caption[]) => void;
  onChoose: () => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [measure, setMeasure] = useState<Measure>(() => createMeasure());
  const [selected, setSelected] = useState(captions[0]?.id ?? null);
  const [added, setAdded] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [failed, setFailed] = useState(false);
  const items = captions.map((item) => ({ caption: item, box: boxOf(item, picture, measure) }));

  // Yazı tipi inince harflerin eni değişir: yeni ölçü, satırları ve tuvali yeniden kurar.
  useEffect(() => {
    let open = true;
    const measureAgain = async () => {
      await loadFont();
      if (open) setMeasure(() => createMeasure());
    };
    void measureAgain();
    return () => {
      open = false;
    };
  }, []);

  const update = (id: string, change: Partial<Caption>) =>
    onChange((list) => list.map((item) => (item.id === id ? { ...item, ...change } : item)));

  const report = (text: string, isError: boolean) => {
    setMessage(text);
    setFailed(isError);
  };
  const png = async () => {
    if (!canvas.current) throw new Error('Tuval yok');
    return canvasToBlob(canvas.current, 'image/png');
  };

  return (
    // Basılan düğme gitti; odak sayfanın başına düşmesin, düzenleyicinin başına gelsin.
    <div
      role="group"
      aria-label="Görseli düzenle"
      tabIndex={-1}
      ref={focusOnMount}
      className={styles.editor}
    >
      <div className={styles.preview}>
        <Stage
          canvas={canvas}
          picture={picture}
          items={items}
          selected={selected}
          onSelect={setSelected}
          onMove={(item, target, byKey) => {
            const moved = moveTo(item, target, picture, measure);
            update(item.id, moved);
            if (byKey)
              report(
                `Soldan %${Math.round(moved.x * 100)}, üstten %${Math.round(moved.y * 100)}`,
                false,
              );
          }}
        />
        <p className="muted small">Taşımak için yazıyı sürükle ya da seçip ok tuşlarına bas.</p>
      </div>
      <div className={styles.controls}>
        <Section
          title="Yazılar"
          actions={
            <Button
              size="s"
              icon="add"
              disabled={captions.length >= MAX_CAPTIONS}
              onClick={() => {
                const item = caption('', 0.5);
                onChange((list) => [...list, item]);
                setSelected(item.id);
                setAdded(item.id);
              }}
            >
              Yazı ekle
            </Button>
          }
        >
          <ol className={styles.list}>
            {captions.map((item, i) => (
              <li key={item.id}>
                <div className={styles.text}>
                  <TextArea
                    label={`${i + 1}. yazı`}
                    rows={2}
                    maxLength={300}
                    value={item.text}
                    onChange={(event) => update(item.id, { text: event.target.value })}
                    onFocus={() => setSelected(item.id)}
                    {...(item.id === added && { ref: focusOnMount })}
                  />
                  <IconButton
                    label={`${i + 1}. yazıyı sil`}
                    icon="trash"
                    onClick={() => {
                      onChange((list) => list.filter(({ id }) => id !== item.id));
                      toast('Yazı silindi.', () => onChange((list) => list.toSpliced(i, 0, item)));
                    }}
                  />
                </div>
                {item.id === selected && (
                  <div className={styles.options}>
                    <Slider
                      label="Boy"
                      min={MIN_SIZE}
                      max={MAX_SIZE}
                      value={item.size}
                      format={(size) => `%${size}`}
                      onChange={(size) => update(item.id, { size })}
                    />
                    <Segmented
                      label="Renk"
                      value={item.color}
                      onChange={(color) => update(item.id, { color })}
                      options={[
                        { value: 'white', label: 'Beyaz, konturlu' },
                        { value: 'black', label: 'Siyah' },
                      ]}
                    />
                  </div>
                )}
              </li>
            ))}
          </ol>
        </Section>
        <div className="stack">
          <div className="row">
            <Button
              variant="primary"
              icon="download"
              onClick={async () => {
                try {
                  downloadBlob(await png(), 'gorsel-saka.png');
                  report('PNG iniyor.', false);
                } catch {
                  report('Görsel oluşturulamadı. Daha küçük bir görselle dene.', true);
                }
              }}
            >
              PNG indir
            </Button>
            {canCopy() && (
              <Button
                icon="copy"
                onClick={async () => {
                  try {
                    // Safari, izni tıklamaya bağlar: resim beklenmeden, sözü verilir.
                    await navigator.clipboard.write([new ClipboardItem({ 'image/png': png() })]);
                    report('Görsel panoda. İstediğin yere yapıştır.', false);
                  } catch {
                    report('Tarayıcı kopyalamaya izin vermedi. PNG olarak indir.', true);
                  }
                }}
              >
                Kopyala
              </Button>
            )}
            <Button variant="quiet" onClick={onChoose}>
              Başka görsel
            </Button>
          </div>
          <p role="status" className={failed ? styles.error : 'small'}>
            {message}
          </p>
          <p className="muted small">
            Görsel bu cihazdan çıkmaz. Taslak saklanmaz, sayfadan çıkınca silinir.
          </p>
        </div>
      </div>
    </div>
  );
}

function Chooser({
  onPicture,
  onBack,
}: {
  onPicture: (picture: Picture, captions: readonly Caption[] | null) => void;
  /** Açık bir taslak varsa ona dönüş. */
  onBack: (() => void) | null;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const [error, setError] = useState('');

  const open = async (file: File | undefined) => {
    if (!file) return;
    const problem = fileProblem(file);
    setError(problem ?? '');
    if (problem) return;
    try {
      onPicture(await openFile(file), null);
    } catch {
      setError('Tarayıcı bu dosyayı açamadı, bozuk olabilir. Başka bir görsel seç.');
    }
  };
  const onDrop = (event: DragEvent) => {
    event.preventDefault();
    setOver(false);
    void open(event.dataTransfer.files[0]);
  };

  return (
    <div className={styles.chooser}>
      {/* Bırakma alanı fareye ektir; aynı işi içindeki düğme yapar. */}
      {/* oxlint-disable-next-line jsx-a11y/no-static-element-interactions */}
      <div
        className={styles.drop}
        data-over={over || undefined}
        onDragOver={(event) => {
          event.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={onDrop}
      >
        <p>Bir görsel seç ya da buraya bırak, sonra üstüne yaz. Görsel bu cihazdan çıkmaz.</p>
        <div className="row">
          <Button variant="primary" icon="upload" onClick={() => input.current?.click()}>
            Görsel seç
          </Button>
          {onBack && (
            <Button variant="quiet" onClick={onBack}>
              Taslağa dön
            </Button>
          )}
        </div>
        <input
          ref={input}
          type="file"
          accept={ACCEPT}
          aria-label="Görsel dosyası"
          className="sr-only"
          tabIndex={-1}
          onChange={(event) => {
            void open(event.target.files?.[0]);
            // Aynı dosya yeniden seçilebilsin.
            event.target.value = '';
          }}
        />
        {error && (
          <p role="alert" className={styles.error}>
            {error}
          </p>
        )}
      </div>
      <Section title="Ya da bir çizimle başla">
        <ul className={styles.templates}>
          {templates.map(({ id, name, svg, captions }) => (
            <li key={id}>
              <button
                type="button"
                onClick={async () => {
                  try {
                    onPicture(
                      await openPicture(svgUrl(svg)),
                      captions.map((item) => ({ ...item, id: newId() })),
                    );
                  } catch {
                    setError('Tarayıcı bu çizimi açamadı. Kendi görselini seçerek dene.');
                  }
                }}
              >
                <img src={svgUrl(svg)} alt="" width={1200} height={900} />
                <span>{name}</span>
              </button>
            </li>
          ))}
        </ul>
      </Section>
    </div>
  );
}

export function MemePage() {
  const [picture, setPicture] = useState<Picture | null>(null);
  const [captions, setCaptions] = useState<readonly Caption[]>([]);
  // Hazır yazılara dokunulduysa görsel değişince de kalırlar; emek boşa gitmesin.
  const [edited, setEdited] = useState(false);
  const [choosing, setChoosing] = useState(true);

  return (
    <GamePage
      title="Görsel şaka"
      helpTitle="Tuşlar"
      help={
        <Keys
          items={[
            ['Ok tuşları', 'Seçili yazıyı taşı'],
            ['Shift + ok', 'Daha büyük adımla taşı'],
            ['Enter', 'Yazarken alt satıra geç'],
          ]}
        />
      }
    >
      {picture && !choosing ? (
        <Editor
          picture={picture}
          captions={captions}
          onChange={(change) => {
            setCaptions(change);
            setEdited(true);
          }}
          onChoose={() => setChoosing(true)}
        />
      ) : (
        <Chooser
          onBack={picture && (() => setChoosing(false))}
          onPicture={(next, own) => {
            setPicture(next);
            if (own || !edited) {
              setCaptions(own ?? [caption('Üst yazı', 0.1), caption('Alt yazı', 0.9)]);
              setEdited(false);
            }
            setChoosing(false);
          }}
        />
      )}
    </GamePage>
  );
}

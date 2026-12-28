/**
 * `/kariyer/fotograf`: fotoğraf seçme, kırpma, renk ayarı; CV'ye koyma ya da JPEG indirme.
 *
 * Saklanan yalnız sonuçtur, data URL olarak (`photo` belgesi). Özgün dosya tutulmaz; yeniden
 * kırpmak için baştan seçilir. Data URL, Blob'dan üçte bir büyüktür ama JSON yedeğe olduğu gibi
 * girer ve `<img>`e doğrudan verilir.
 */
import { useEffect, useRef, useState, type DragEvent, type PointerEvent } from 'react';
import { useStoredDocument, writeDocument } from '@/db/db';
import { canvasToBlob, downloadBlob } from '@/lib/files';
import { clamp } from '@/lib/numbers';
import { Button, ButtonLink } from '@/ui/button';
import { Segmented } from '@/ui/field';
import { Section } from '@/ui/page';
import { Slider } from '@/ui/slider';
import { toast } from '@/ui/toast';
import {
  cropRect,
  looks,
  MAX_ZOOM,
  NONE,
  openPhoto,
  pan,
  ratios,
  render,
  rotate,
  START,
  type Adjustments,
  type Framing,
  type RatioId,
} from './photo';
import styles from './photo-page.module.css';

const PREVIEW_WIDTH = 640;
/** Kâğıtta 27 mm genişliğe basılır; 600 piksel orada 500 dpi'den fazladır. */
const CV_WIDTH = 600;

const sliders: readonly { key: keyof Adjustments; label: string }[] = [
  { key: 'brightness', label: 'Aydınlık' },
  { key: 'contrast', label: 'Karşıtlık' },
  { key: 'saturation', label: 'Renk' },
  { key: 'warmth', label: 'Sıcaklık' },
];
const signed = (value: number) => (value > 0 ? `+${value}` : String(value));

/** Kırpma ve ayarlar yalnız bu bileşenin durumundadır; vazgeçince hiçbir şey kaydedilmemiş olur. */
function Editor({ initial, onDone }: { initial: HTMLCanvasElement; onDone: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [image, setImage] = useState(initial);
  const [ratioId, setRatioId] = useState<RatioId>('cv');
  const [framing, setFraming] = useState<Framing>(START);
  const [adjustments, setAdjustments] = useState<Adjustments>(NONE);
  const [dragging, setDragging] = useState(false);
  // Son işaretçi yeri. `movementX` kullanılmaz: bazı tarayıcılar onu CSS pikseliyle değil ekranın
  // kendi pikseliyle verir, fotoğraf parmaktan hızlı giderdi.
  const last = useRef({ x: 0, y: 0 });
  const ratio = ratios.find(({ id }) => id === ratioId)?.value ?? 1;
  const crop = cropRect(image, ratio, framing);

  useEffect(() => {
    if (canvas.current)
      render(canvas.current, image, cropRect(image, ratio, framing), adjustments, PREVIEW_WIDTH);
  }, [image, ratio, framing, adjustments]);

  const onPointerDown = (event: PointerEvent<HTMLCanvasElement>) => {
    if (!event.isPrimary) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    last.current = { x: event.clientX, y: event.clientY };
    setDragging(true);
  };
  const onPointerMove = (event: PointerEvent<HTMLCanvasElement>) => {
    if (!dragging) return;
    // Önizleme, kırpılan genişliği gösterir; ekrandaki yol bu oranla fotoğraf pikseline döner.
    const scale = crop.width / event.currentTarget.getBoundingClientRect().width;
    const dx = (event.clientX - last.current.x) * scale;
    const dy = (event.clientY - last.current.y) * scale;
    last.current = { x: event.clientX, y: event.clientY };
    setFraming((current) => pan(image, ratio, current, dx, dy));
  };

  /** Tam boyda yeniden çizer. Kırpılan alandan geniş istenmez; küçük fotoğraf büyütülmez. */
  const output = async (type: string, width: number) => {
    const target = document.createElement('canvas');
    render(target, image, crop, adjustments, Math.min(width, crop.width));
    return { target, blob: await canvasToBlob(target, type, 0.9) };
  };

  const room = { x: image.width - crop.width, y: image.height - crop.height };
  const position = (value: number) => `%${Math.round(value * 100)}`;

  return (
    <div className={styles.page}>
      <div className={styles.stage}>
        <canvas
          ref={canvas}
          role="img"
          aria-label="Kırpılmış fotoğraf"
          data-dragging={dragging || undefined}
          style={{ aspectRatio: ratio }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={() => setDragging(false)}
          onPointerCancel={() => setDragging(false)}
        />
        <p className="muted small">Kaydırmak için fotoğrafı sürükle.</p>
      </div>
      <div className={styles.controls}>
        <Section title="Kırp">
          <Segmented
            label="Oran"
            value={ratioId}
            onChange={(id) => {
              setRatioId(id);
              setFraming(START);
            }}
            options={ratios.map(({ id, label }) => ({ value: id, label }))}
          />
          <Slider
            label="Yakınlaştır"
            min={1}
            max={MAX_ZOOM}
            step={0.05}
            value={framing.zoom}
            format={(value) => `%${Math.round(value * 100)}`}
            onChange={(zoom) => setFraming({ ...framing, zoom: clamp(zoom, 1, MAX_ZOOM) })}
          />
          {/* Sürüklemenin klavye karşılığı. O yönde kayacak pay yoksa sürgü de yok. */}
          {room.x >= 1 && (
            <Slider
              label="Yatay yer"
              min={0}
              max={1}
              step={0.01}
              value={framing.x}
              format={position}
              onChange={(x) => setFraming({ ...framing, x })}
            />
          )}
          {room.y >= 1 && (
            <Slider
              label="Dikey yer"
              min={0}
              max={1}
              step={0.01}
              value={framing.y}
              format={position}
              onChange={(y) => setFraming({ ...framing, y })}
            />
          )}
          <div className="row">
            <Button
              size="s"
              icon="redo"
              onClick={() => {
                setImage(rotate(image));
                setFraming(START);
              }}
            >
              Sağa çevir
            </Button>
          </div>
        </Section>
        <Section title="Görünüm">
          <div className={styles.looks}>
            {looks.map(({ label, value }) => (
              <Button
                key={label}
                size="s"
                aria-pressed={sliders.every(({ key }) => adjustments[key] === value[key])}
                onClick={() => setAdjustments(value)}
              >
                {label}
              </Button>
            ))}
          </div>
          {sliders.map(({ key, label }) => (
            <Slider
              key={key}
              label={label}
              min={-100}
              max={100}
              value={adjustments[key]}
              format={signed}
              onChange={(value) => setAdjustments({ ...adjustments, [key]: value })}
            />
          ))}
        </Section>
        <div className="row">
          <Button
            variant="primary"
            onClick={async () => {
              const { target } = await output('image/jpeg', CV_WIDTH);
              await writeDocument('photo', target.toDataURL('image/jpeg', 0.88));
              toast('CV fotoğrafın kaydedildi.');
              onDone();
            }}
          >
            CV’de kullan
          </Button>
          <Button
            icon="download"
            onClick={async () =>
              downloadBlob((await output('image/jpeg', 2000)).blob, 'fotograf.jpg')
            }
          >
            JPEG indir
          </Button>
          <Button variant="quiet" onClick={onDone}>
            Vazgeç
          </Button>
        </div>
      </div>
    </div>
  );
}

export function PhotoPage() {
  const saved = useStoredDocument('photo');
  const [image, setImage] = useState<HTMLCanvasElement | null>(null);
  const [error, setError] = useState('');
  const [over, setOver] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  const open = async (file: File | undefined) => {
    if (!file) return;
    setError('');
    try {
      setImage(await openPhoto(file));
    } catch {
      setError(
        'Bu dosyayı tarayıcı açamadı. JPEG, PNG ya da WebP dene; iPhone’un HEIC dosyaları çoğu tarayıcıda açılmaz.',
      );
    }
  };
  const onDrop = (event: DragEvent) => {
    event.preventDefault();
    setOver(false);
    void open(event.dataTransfer.files[0]);
  };

  if (image) return <Editor initial={image} onDone={() => setImage(null)} />;
  return (
    <div className={styles.start}>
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
        <p>
          Bir fotoğraf seç ya da buraya sürükle. Fotoğraf cihazından çıkmaz; kırpma ve ayarlar
          tarayıcıda yapılır.
        </p>
        <Button variant="primary" icon="upload" onClick={() => input.current?.click()}>
          Fotoğraf seç
        </Button>
        <input
          ref={input}
          type="file"
          accept="image/*"
          aria-label="Fotoğraf dosyası"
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
      {saved && (
        <Section title="CV fotoğrafın">
          <img src={saved} alt="Kayıtlı CV fotoğrafın" className={styles.saved} />
          <div className="row">
            <ButtonLink to="/kariyer/cv">CV’yi aç</ButtonLink>
            <Button
              variant="quiet"
              icon="trash"
              onClick={async () => {
                await writeDocument('photo', '');
                toast('Fotoğraf kaldırıldı.', () => writeDocument('photo', saved));
              }}
            >
              Kaldır
            </Button>
          </div>
        </Section>
      )}
    </div>
  );
}

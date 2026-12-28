/**
 * Çizim alanı. Defter'deki çizim notu ve Kariyer'deki imza aynı bileşeni kullanır; kaydın nereye
 * yazılacağını `onChange` ile çağıran belirler.
 *
 * Tuval (`<canvas>`) yerine SVG: çizgiler veri olarak kaldığı için tek tek silinir ve her boyda
 * keskin görünür. Bedeli, çok çizgili çizimde öğe sayısının artması. Çizerken yalnız süren çizgi
 * hesaplanır; eskilerin öğelerini React Compiler önbellekten verir.
 */
import { useRef, useState, type PointerEvent, type ReactNode } from 'react';
import type { Stroke } from '@/db/schema';
import { Button, IconButton } from '@/ui/button';
import { Segmented } from '@/ui/field';
import { inkColors } from './palette';
import { hits, strokePath, type Size } from './strokes';
import styles from './ink-editor.module.css';

const widths = [
  { value: '3', label: 'İnce' },
  { value: '7', label: 'Orta' },
  { value: '16', label: 'Kalın' },
] as const;

type Tool = 'pen' | 'eraser';
const tools = [
  { value: 'pen', label: 'Kalem' },
  { value: 'eraser', label: 'Silgi' },
] as const;

/** Çizimin bütün hâlleri. Diziler çizgileri paylaşır, kopyalamaz; adım başına yük küçüktür. */
interface History {
  past: Stroke[][];
  future: Stroke[][];
}

/** Çizim biriminde. */
const ERASER_RADIUS = 14;

/**
 * Serbest çizim. Çizgiler piksel değil vektördür: silgi çizgiyi bütün hâlde kaldırır, dışa aktarım
 * her boyda keskin kalır. Kayıt `onChange` ile dışarıdadır; geri al geçmişi yalnız burada tutulur.
 */
export function InkEditor({
  strokes,
  onChange,
  size,
  label,
  actions,
}: {
  strokes: Stroke[];
  onChange: (strokes: Stroke[]) => void;
  size: Size;
  label: string;
  actions?: ReactNode;
}) {
  const [tool, setTool] = useState<Tool>('pen');
  const [color, setColor] = useState<string>(inkColors[0].value);
  const [width, setWidth] = useState<(typeof widths)[number]['value']>('3');
  // Süren hareket burada kalır, parmak kalkınca tek adım olarak kaydedilir ve tek adımda geri
  // alınır.
  const [drawing, setDrawing] = useState<number[] | null>(null);
  const [erased, setErased] = useState<Stroke[] | null>(null);
  // Hızlı çizimde iki çizim (render) arasına birkaç işaretçi olayı sığar. Olaylar state'in eski
  // değerini görüp nokta düşürmesin diye süren çizgi burada büyür, state yalnız ekrana verir.
  const live = useRef<{ points: number[] | null; strokes: Stroke[] | null }>({
    points: null,
    strokes: null,
  });
  const show = (points: number[] | null, left: Stroke[] | null) => {
    live.current = { points, strokes: left };
    setDrawing(points);
    setErased(left);
  };
  const [history, setHistory] = useState<History>({ past: [], future: [] });

  const commit = (next: Stroke[]) => {
    setHistory({ past: [...history.past, strokes], future: [] });
    onChange(next);
  };
  const undo = () => {
    const previous = history.past.at(-1);
    if (!previous) return;
    setHistory({ past: history.past.slice(0, -1), future: [strokes, ...history.future] });
    onChange(previous);
  };
  const redo = () => {
    const [next, ...future] = history.future;
    if (!next) return;
    setHistory({ past: [...history.past, strokes], future });
    onChange(next);
  };

  const pointsOf = (event: PointerEvent<SVGSVGElement>): number[] => {
    const rect = event.currentTarget.getBoundingClientRect();
    // Hızlı çizimde tarayıcı ara noktaları birleştirir; hepsini almak çizgiyi köşeli olmaktan
    // kurtarır.
    const merged = event.nativeEvent.getCoalescedEvents?.() ?? [];
    return (merged.length > 0 ? merged : [event.nativeEvent]).flatMap((point) => [
      ((point.clientX - rect.left) / rect.width) * size.width,
      ((point.clientY - rect.top) / rect.height) * size.height,
    ]);
  };

  const erase = (from: Stroke[], points: number[]) => {
    const [x = 0, y = 0] = points.slice(-2);
    return from.filter((stroke) => !hits(stroke, x, y, ERASER_RADIUS));
  };

  const onPointerDown = (event: PointerEvent<SVGSVGElement>) => {
    // İkinci parmak ve sağ tuş çizmez. Yakalama sayesinde çizgi, alanın dışına çıkınca kopmaz.
    if (!event.isPrimary || event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const points = pointsOf(event);
    if (tool === 'pen') show(points, null);
    else show(null, erase(strokes, points));
  };
  const onPointerMove = (event: PointerEvent<SVGSVGElement>) => {
    const { points, strokes: left } = live.current;
    if (points) show([...points, ...pointsOf(event)], null);
    else if (left) show(null, erase(left, pointsOf(event)));
  };
  const onPointerEnd = () => {
    const { points, strokes: left } = live.current;
    if (points) commit([...strokes, { color, width: Number(width), points }]);
    else if (left && left.length !== strokes.length) commit(left);
    show(null, null);
  };

  return (
    <div className={styles.editor}>
      <div className={styles.tools}>
        <Segmented label="Araç" options={tools} value={tool} onChange={setTool} />
        <Segmented label="Kalınlık" options={widths} value={width} onChange={setWidth} />
        <fieldset className={styles.colors}>
          <legend className="sr-only">Renk</legend>
          {inkColors.map(({ name, value }) => (
            <label key={value} style={{ background: value }} title={name}>
              <input
                type="radio"
                name="murekkep"
                aria-label={name}
                value={value}
                checked={value === color}
                onChange={() => {
                  setColor(value);
                  setTool('pen');
                }}
              />
            </label>
          ))}
        </fieldset>
        <span className={styles.end}>
          <IconButton
            icon="undo"
            label="Geri al"
            disabled={history.past.length === 0}
            onClick={undo}
          />
          <IconButton
            icon="redo"
            label="Yinele"
            disabled={history.future.length === 0}
            onClick={redo}
          />
          <Button
            size="s"
            variant="quiet"
            disabled={strokes.length === 0}
            onClick={() => commit([])}
          >
            Temizle
          </Button>
          {actions}
        </span>
      </div>
      <svg
        role="img"
        aria-label={`${label}, ${strokes.length} çizgi`}
        viewBox={`0 0 ${size.width} ${size.height}`}
        className={styles.canvas}
        data-tool={tool}
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
      >
        {(erased ?? strokes).map((stroke, i) => (
          <path
            // oxlint-disable-next-line react/no-array-index-key -- çizginin kimliği yok, yeri de hiç değişmez
            key={i}
            d={strokePath(stroke.points)}
            stroke={stroke.color}
            strokeWidth={stroke.width}
          />
        ))}
        {drawing && <path d={strokePath(drawing)} stroke={color} strokeWidth={width} />}
      </svg>
    </div>
  );
}

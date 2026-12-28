/**
 * Kartvizitin iki yüzü, SVG olarak. `viewBox` milimetredir; ekranda, PNG'de ve baskıda aynı çizim
 * ölçeklenir. HTML ve CSS yerine SVG seçildi: ekrandaki öğe olduğu gibi dosyaya yazılır
 * (`card-export.ts`), ekran görüntüsü alan bir kütüphane gerekmez. Bu yüzden renk ve yazı ayarları
 * sınıf değil öznitelik ya da satır içi stildir; sınıf, inen dosyada karşılıksız kalırdı.
 */
import { useId, type Ref } from 'react';
import type { BusinessCard, Cv } from '@/db/schema';
import { readableOn } from '@/lib/color';
import { CARD, fitSize, textOn } from './card-face';
import type { Qr } from './qr';

const FONT = "'Archivo Variable', Archivo, 'Helvetica Neue', Arial, sans-serif";
const box = `0 0 ${CARD.width} ${CARD.height}`;
const LEFT = 7;
const INNER = CARD.width - LEFT * 2;

function Background({ design }: { design: BusinessCard }) {
  const id = useId();
  const { pattern, from, to, angle } = design;
  const turn = `rotate(${angle} ${CARD.width / 2} ${CARD.height / 2})`;
  const full = { width: CARD.width, height: CARD.height };
  return (
    <>
      <defs>
        {/* 90 çıkarılır ki açı CSS'teki gibi okunsun: 0 yukarı, 90 sağa. */}
        {pattern === 'gradient' && (
          <linearGradient id={id} gradientTransform={`rotate(${angle - 90} 0.5 0.5)`}>
            <stop offset="0" stopColor={from} />
            <stop offset="1" stopColor={to} />
          </linearGradient>
        )}
        {pattern === 'stripes' && (
          <pattern
            id={id}
            width="5"
            height="5"
            patternUnits="userSpaceOnUse"
            patternTransform={turn}
          >
            <rect width="2.5" height="5" fill={to} />
          </pattern>
        )}
        {pattern === 'dots' && (
          <pattern
            id={id}
            width="4"
            height="4"
            patternUnits="userSpaceOnUse"
            patternTransform={turn}
          >
            <circle cx="2" cy="2" r="0.8" fill={to} />
          </pattern>
        )}
        {pattern === 'grid' && (
          <pattern
            id={id}
            width="5"
            height="5"
            patternUnits="userSpaceOnUse"
            patternTransform={turn}
          >
            <path d="M0 0H5M0 0V5" stroke={to} strokeWidth="0.7" />
          </pattern>
        )}
      </defs>
      <rect {...full} fill={from} />
      {pattern !== 'plain' && <rect {...full} fill={`url(#${id})`} />}
    </>
  );
}

interface Props {
  cv: Cv;
  design: BusinessCard;
  /** React 19'da `ref` sıradan bir özelliktir; indirme düğmesi SVG öğesine buradan ulaşır. */
  ref: Ref<SVGSVGElement>;
}

/** Ön yüz: seçilen zemin, şirket, ad ve unvan. */
export function CardFront({ cv, design, ref }: Props) {
  const { color } = textOn(design);
  const name = cv.name || 'Adın Soyadın';
  return (
    <svg
      ref={ref}
      viewBox={box}
      role="img"
      aria-label={`Kartvizitin önü: ${name}`}
      fontFamily={FONT}
      fill={color}
    >
      <Background design={design} />
      <text x={LEFT} y={11} fontSize={fitSize(design.company, 3.6, INNER)} fontWeight="600">
        {design.company}
      </text>
      <text
        x={LEFT}
        y={41.5}
        fontSize={fitSize(name, 9.5, INNER, 0.46)}
        fontWeight="750"
        style={{ fontStretch: '75%', letterSpacing: '-0.01em' }}
      >
        {name}
      </text>
      <text x={LEFT} y={47.5} fontSize={fitSize(cv.title, 3.6, INNER)}>
        {cv.title}
      </text>
    </svg>
  );
}

/**
 * Arka yüz: hep beyaz, iletişim bilgisi ve karekod. Karekod yoksa yazı bütün genişliği kullanır.
 */
export function CardBack({ cv, design, qr, ref }: Props & { qr: Qr | null }) {
  const qrSide = 27;
  const width = qr ? INNER - qrSide - 4 : INNER;
  const contact = [cv.phone, cv.email, cv.website.replace(/^https?:\/\//, ''), cv.city].filter(
    Boolean,
  );
  return (
    <svg
      ref={ref}
      viewBox={box}
      role="img"
      aria-label="Kartvizitin arkası"
      fontFamily={FONT}
      fill="#17201d"
    >
      <rect width={CARD.width} height={CARD.height} fill="#ffffff" />
      <text
        x={LEFT}
        y={14}
        fontSize={fitSize(cv.name, 5, width, 0.46)}
        fontWeight="700"
        fill={readableOn(design.from, '#ffffff')}
        style={{ fontStretch: '80%' }}
      >
        {cv.name}
      </text>
      {contact.map((line, index) => (
        <text
          key={line}
          x={LEFT}
          // Alttan yukarı dizilir; boş bilgi arada boşluk bırakmaz.
          y={48 - (contact.length - 1 - index) * 5}
          fontSize={fitSize(line, 3.1, width)}
        >
          {line}
        </text>
      ))}
      {qr && (
        <path
          d={qr.path}
          transform={`translate(${CARD.width - LEFT - qrSide} ${(CARD.height - qrSide) / 2}) scale(${qrSide / qr.size})`}
          shapeRendering="crispEdges"
          fill="#000000"
        />
      )}
    </svg>
  );
}

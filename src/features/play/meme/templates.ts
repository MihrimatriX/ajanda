/**
 * Hazır çizimler: dört sıradan sahne, bu uygulama için çizildi. İnternetteki bilinen şaka
 * görselleri başkasınındır, bu yüzden yoklar.
 *
 * Çizimler metin olarak durur ve tekrar eden parçaları (kâğıt yığını, kuyruktakiler) işlev üretir.
 * Renkler sabittir: çıkan resim, kullanıcının temasına göre değişmemelidir.
 */
import type { Caption } from './layout';

const INK = '#1d1830';
const VIOLET = '#7c5cff';
const MIST = '#ffe9c7';
const CORAL = '#ff8f7a';

const WIDTH = 1200;
const HEIGHT = 900;

/** Boy özniteliklerde de yazılı: Firefox, boyu olmayan SVG'yi tuvale çizmez. */
const scene = (content: string): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}">` +
  `<rect width="${WIDTH}" height="${HEIGHT}" fill="#fff"/>` +
  `<g fill="none" stroke="${INK}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round">${content}</g></svg>`;

/** Üst üste kâğıtlar; `shifts` her birinin sağa kaymasıdır ve sayısı yığının boyunu verir. */
const pile = (x: number, bottom: number, width: number, shifts: readonly number[]): string =>
  shifts
    .map((shift, i) => {
      const fill = i % 4 === 2 ? CORAL : '#fff';
      return `<rect x="${x + shift}" y="${bottom - (i + 1) * 26}" width="${width}" height="26" rx="3" fill="${fill}" stroke-width="6"/>`;
    })
    .join('');

const desk = scene(
  // Yığınların arkasından bakan kişi; masa, gövdesini örter.
  `<path d="M470 700c0-90 50-130 130-130s130 40 130 130z" fill="${VIOLET}"/>` +
    '<circle cx="600" cy="500" r="96" fill="#fff"/>' +
    `<path d="M506 482c6-66 44-96 94-96s90 30 94 92c-40-6-60-22-76-46-24 34-60 50-112 50z" fill="${INK}"/>` +
    `<path d="M566 516v10M640 516v10" stroke-width="14"/><path d="M584 564c12-8 24-8 36 0"/>` +
    `<path d="M-20 660h1240v260H-20z" fill="${MIST}"/>` +
    pile(90, 656, 270, [0, 14, -8, 10, -12, 6, 18, -4, 12, -10, 8, -2, 16]) +
    pile(850, 656, 250, [0, -12, 10, -6, 14, 2, -10, 12]) +
    // Fincan ve buharı.
    '<path d="M396 694h92v44c0 22-14 34-34 34h-24c-20 0-34-12-34-34z" fill="#fff"/>' +
    '<path d="M488 708h12c28 0 28 38 0 38h-14"/>' +
    '<path d="M426 676c-9-12 9-18 0-32M458 676c-9-12 9-18 0-32" stroke-width="6"/>' +
    '<path d="M700 764l150-34" stroke-width="12"/>',
);

const cat = scene(
  `<path d="M-20 700h1240v220H-20z" fill="${MIST}"/>` +
    // Kuyruk gövdenin arkasında kalır.
    `<path d="M300 716c-96 14-150-30-128-92" stroke-width="34"/>` +
    `<path d="M286 734c-14-150 40-250 128-268 90 20 122 130 116 268z" fill="${INK}"/>` +
    `<path d="M376 380l-8-116 78 58h48l74-62 4 124c4 76-42 118-98 118s-102-44-98-122z" fill="${INK}"/>` +
    `<ellipse cx="446" cy="396" rx="24" ry="27" fill="#fff" stroke="none"/><ellipse cx="520" cy="396" rx="24" ry="27" fill="#fff" stroke="none"/>` +
    `<circle cx="457" cy="409" r="12" fill="${INK}" stroke="none"/><circle cx="531" cy="409" r="12" fill="${INK}" stroke="none"/>` +
    `<path d="M480 440l10 8 10-8" stroke="#fff" stroke-width="6"/>` +
    `<path d="M560 436l74-14M560 452l76 4" stroke-width="5"/><path d="M400 446l-60-8M402 460l-58 12" stroke-width="5"/>` +
    // Boş kap: iç yüzü görünür, içinde bir şey yok.
    `<path d="M730 664l44 108h232l44-108z" fill="${VIOLET}"/>` +
    '<ellipse cx="890" cy="664" rx="160" ry="34" fill="#fff"/>' +
    `<path d="M764 676c40-22 212-22 252 0" stroke="${CORAL}"/>`,
);

const door = (x: number, fill: string, knob: number): string =>
  `<rect x="${x - 22}" y="268" width="324" height="452" fill="#fff"/>` +
  `<rect x="${x}" y="290" width="280" height="430" fill="${fill}"/>` +
  `<rect x="${x + 44}" y="330" width="192" height="140" stroke-width="6"/><rect x="${x + 44}" y="510" width="192" height="160" stroke-width="6"/>` +
  `<circle cx="${x + knob}" cy="492" r="13" fill="#fff"/>` +
  // Tabela boştur, yazısını kullanıcı koyar.
  `<rect x="${x - 40}" y="96" width="360" height="120" rx="6" fill="#fff"/>`;

const doors = scene(
  `<path d="M-20 720h1240v200H-20z" fill="${MIST}"/>` +
    door(170, CORAL, 252) +
    door(750, VIOLET, 28).replaceAll(`stroke-width="6"`, `stroke="${CORAL}" stroke-width="6"`) +
    // Arkası dönük, karar veremeyen kişi.
    `<path d="M494 900c0-150 30-214 106-214s106 64 106 214z" fill="${INK}"/>` +
    `<circle cx="600" cy="604" r="68" fill="#fff"/>` +
    `<path d="M532 604c0-46 30-70 68-70s68 24 68 70c0 24-8 42-22 54-28 8-64 8-92 0-14-12-22-30-22-54z" fill="${INK}"/>`,
);

const person = (x: number, height: number, fill: string): string => {
  const top = 740 - height;
  return (
    `<path d="M${x - 24} 744v-60M${x + 24} 744v-60"/>` +
    `<path d="M${x - 50} 690v-${height - 190}c0-34 20-54 50-54s50 20 50 54v${height - 190}z" fill="${fill}"/>` +
    `<circle cx="${x}" cy="${top + 46}" r="44" fill="#fff"/>` +
    // Herkes sağa, gişeye bakar.
    `<path d="M${x + 22} ${top + 36}v8" stroke-width="10"/>`
  );
};

const queue = scene(
  `<path d="M-20 740h1240v180H-20z" fill="${MIST}"/>` +
    person(40, 330, CORAL) +
    person(158, 380, '#fff') +
    person(276, 300, VIOLET) +
    person(394, 360, INK) +
    person(512, 340, '#fff') +
    person(630, 390, CORAL) +
    person(748, 310, INK) +
    // Gişe: perdesi inik.
    `<path d="M870 330h350v410H870z" fill="${VIOLET}"/><path d="M850 330h370v-54H850z" fill="#fff"/>` +
    '<rect x="920" y="400" width="240" height="180" fill="#fff"/>' +
    `<path d="M920 436h240M920 472h240M920 508h240M920 544h240" stroke="${CORAL}" stroke-width="6"/>` +
    '<path d="M896 600h324" stroke="#fff" stroke-width="16"/>',
);

type Text = Omit<Caption, 'id'>;

export interface Template {
  id: string;
  name: string;
  svg: string;
  /** Çizimle birlikte gelen yazılar; boş çizim yerine ne yapılacağını gösteren bir örnek. */
  captions: readonly Text[];
}

const text = (value: string, y: number, rest: Partial<Text> = {}): Text => ({
  text: value,
  x: 0.5,
  y,
  size: 10,
  color: 'black',
  ...rest,
});

export const templates: readonly Template[] = [
  {
    id: 'desk',
    name: 'Dolu masa',
    svg: desk,
    captions: [
      text('Masam dağınık değil', 0.12),
      text('her şeyin yeri üst üste', 0.93, { color: 'white' }),
    ],
  },
  {
    id: 'cat',
    name: 'Kedi ve boş kap',
    svg: cat,
    captions: [text('Yetkiliyle görüşmek istiyorum', 0.12, { size: 9 })],
  },
  {
    id: 'doors',
    name: 'İki kapı',
    svg: doors,
    captions: [
      text('Raporu bitir', 0.173, { x: 0.258, size: 6 }),
      text('Masayı topla', 0.173, { x: 0.742, size: 6 }),
    ],
  },
  {
    id: 'queue',
    name: 'Uzun kuyruk',
    svg: queue,
    captions: [text('Bir imza alıp çıkacaktım', 0.14)],
  },
];

export const svgUrl = (svg: string): string =>
  `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;

/**
 * Simgeler: 24 birimlik karede tek bir yol. Bu kadar simge için paket eklenmedi; çizgi kalınlığı ve
 * uçlar hepsinde aynı kalıyor. Yeni simge, `paths`e eklenen bir satırdır; `IconName` kendiliğinden
 * genişler.
 *
 * Yollardaki `h.01`, yuvarlak uçlu çok kısa bir çizgidir ve nokta olarak görünür.
 */
const paths = {
  add: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  close: 'M6 6l12 12M18 6L6 18',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  grip: 'M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01',
  more: 'M5 12h.01M12 12h.01M19 12h.01',
  trash: 'M4 7h16M9.5 7V4.5h5V7M6.5 7l.8 12.5h9.4L17.5 7M10 11v5M14 11v5',
  edit: 'M4 20h4L19 9l-4-4L4 16zM13 7l4 4',
  left: 'M15 5l-7 7 7 7',
  right: 'M9 5l7 7-7 7',
  up: 'M5 15l7-7 7 7',
  down: 'M5 9l7 7 7-7',
  calc: 'M6 3h12v18H6zM9 7h6M9 12h.01M12 12h.01M15 12h.01M9 16h.01M12 16h.01M15 16h.01',
  play: 'M8 5l11 7-11 7z',
  pause: 'M8 5v14M16 5v14',
  skip: 'M6 5l9 7-9 7zM18 5v14',
  reset: 'M5 12a7 7 0 1 0 2.2-5.1M5 4v4h4',
  pin: 'M9 4h6l-1 6 3 3H7l3-3zM12 13v7',
  copy: 'M9 9h11v11H9zM5 15H4V4h11v1',
  file: 'M6 3h8l4 4v14H6zM14 3v4h4',
  pen: 'M4 20c3-6 7-12 15-16-2 7-7 11-12 13M4 20l3-3',
  undo: 'M8 5L4 9l4 4M4 9h9a6 6 0 0 1 0 12h-3',
  redo: 'M16 5l4 4-4 4M20 9h-9a6 6 0 0 0 0 12h3',
  download: 'M12 4v11M7 11l5 5 5-5M5 20h14',
  upload: 'M12 16V5M7 9l5-5 5 5M5 20h14',
  print: 'M7 8V3h10v5M7 17H4V8h16v9h-3M7 14h10v7H7z',
  dice: 'M4 4h16v16H4zM8.5 8.5h.01M15.5 15.5h.01M12 12h.01M15.5 8.5h.01M8.5 15.5h.01',
  battery: 'M3 8h15v8H3zM21 11v2',
  today: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',
  focus: 'M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM12 9v4l2.5 2M9 2h6',
  notebook: 'M6 3h13v18H6zM6 3v18M10 8h5M10 12h5M4 7h3M4 12h3M4 17h3',
  money: 'M3 7h18v11H3zM12 15a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM6 10v.01M18 15v.01',
  cards: 'M4 8h13v12H4zM8 8V4h12v12h-3',
  career: 'M3 8h18v12H3zM9 8V4h6v4M3 13h18',
  life: 'M4 10h16l-1.5 9h-13zM8 10l3-6M16 10l-3-6M9 14v2M12 14v2M15 14v2',
  game: 'M7 8h10a4 4 0 0 1 4 4.5l-.5 3.5a2.2 2.2 0 0 1-4 .8L15 15H9l-1.5 1.8a2.2 2.2 0 0 1-4-.8L3 12.5A4 4 0 0 1 7 8zM7.5 10.5v3M6 12h3M15 11h.01M17.5 13h.01',
  sound: 'M4 9.5h3.5L12 5v14l-4.5-4.5H4zM15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11',
  mute: 'M4 9.5h3.5L12 5v14l-4.5-4.5H4zM16 9.5l5 5M21 9.5l-5 5',
  record: 'M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10z',
  stop: 'M7 7h10v10H7z',
  smile: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9 10h.01M15 10h.01M8.5 14.5a4.5 4.5 0 0 0 7 0',
  mail: 'M3 6h18v13H3zM3 7l9 7 9-7',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 20a8 8 0 0 1 16 0',
  summary: 'M4 20h16M7 20v-7M12 20V6M17 20v-10',
  settings:
    'M4 7h9M17 7h3M4 17h3M11 17h9M15 9.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM9 19.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
  help: 'M9 9a3 3 0 1 1 4.5 2.6c-1 .6-1.5 1.2-1.5 2.4M12 18h.01',
  menu: 'M4 7h16M4 12h16M4 17h16',
  // Mola'nın içindekiler sayfası.
  xox: 'M9 4v16M15 4v16M4 9h16M4 15h16',
  scissors:
    'M6 9a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM6 20a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM8 8l12 10M8 16L20 6',
  card: 'M6 3h12v18H6zM12 8l3 4-3 4-3-4z',
  chess: 'M12 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM8.5 10h7M10.5 10c0 4-1 6-3 8h9c-2-2-3-4-3-8M6 21h12',
  cactus: 'M10 20V6a2 2 0 0 1 4 0v14M10 14H8a2 2 0 0 1-2-2v-2M14 12h2a2 2 0 0 0 2-2V8M4 20h16',
  drop: 'M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z',
  compass: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM15.5 8.5l-2 5-5 2 2-5z',
  keyboard: 'M3 7h18v11H3zM7 11h.01M11 11h.01M15 11h.01M17 14.5h.01M7 14.5h6',
  drum: 'M12 10c4.4 0 8-1.3 8-3s-3.6-3-8-3-8 1.3-8 3 3.6 3 8 3zM4 7v9c0 1.7 3.6 3 8 3s8-1.3 8-3V7',
  piano: 'M4 5h16v14H4zM9.3 13v6M14.7 13v6M8 5v8h2.6V5M13.4 5v8H16V5',
  list: 'M10 6h10M10 12h10M10 18h10M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2',
  book: 'M12 6c-2-1.5-5-2-8-2v14c3 0 6 .5 8 2 2-1.5 5-2 8-2V4c-3 0-6 .5-8 2zM12 6v14',
  image: 'M4 5h16v14H4zM4 16l5-5 4 4 2-2 5 4M15 9h.01',
  heart: 'M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10z',
  cup: 'M5 9h11v6a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4zM16 10h1.5a2.5 2.5 0 0 1 0 5H16M8.5 3v2.5M12.5 3v2.5',
} as const;

export type IconName = keyof typeof paths;

/** Süs amaçlıdır; anlamı hep yanındaki yazı ya da düğmenin adı taşır. */
export function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      // Yalnız noktadan oluşan simgeler öbürlerinin yanında silik kalmasın.
      strokeWidth={name === 'grip' || name === 'more' ? 2.6 : 1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[name]} />
    </svg>
  );
}

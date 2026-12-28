/**
 * Bölümlerin tek listesi. Kabuktaki sekmeler, telefondaki alt çubuk (layout.tsx) ve hesap çubuğunun
 * “git” sonuçları (features/command/evaluate.ts) buradan okur.
 *
 * Sıra anlam taşır: alt çubuk ilk dört bölümü gösterir, gerisi “Diğer”in altına düşer.
 */
import type { IconName } from '@/ui/icon';
import type { Tone } from '@/ui/tone';

export interface NavItem {
  to: string;
  label: string;
  icon: IconName;
  /** Bölümün rengi: ayracı ve açıkken bütün sayfa. index.html'deki betik de aynı eşlemeyi tutar. */
  tone: Tone;
}

/** Her gün açılanlar, konu defterleri, geriye bakış ve ara. Kümelerin arasını kabuk açar. */
export const sectionGroups: readonly (readonly NavItem[])[] = [
  [
    { to: '/', label: 'Bugün', icon: 'today', tone: 'violet' },
    { to: '/odak', label: 'Odak', icon: 'focus', tone: 'rose' },
    { to: '/defter', label: 'Defter', icon: 'notebook', tone: 'orange' },
  ],
  [
    { to: '/para', label: 'Para', icon: 'money', tone: 'green' },
    { to: '/kartlar', label: 'Kartlar', icon: 'cards', tone: 'blue' },
    { to: '/kariyer', label: 'Kariyer', icon: 'career', tone: 'teal' },
    { to: '/yasam', label: 'Yaşam', icon: 'life', tone: 'lime' },
  ],
  [
    { to: '/ozet', label: 'Özet', icon: 'summary', tone: 'indigo' },
    { to: '/mola', label: 'Mola', icon: 'game', tone: 'pink' },
  ],
];

export const sections: readonly NavItem[] = sectionGroups.flat();

/** Sekmelerin sonunda duran, günlük iş olmayan sayfalar. */
export const utilities: readonly NavItem[] = [
  { to: '/ayarlar', label: 'Ayarlar', icon: 'settings', tone: 'slate' },
  { to: '/yardim', label: 'Yardım', icon: 'help', tone: 'slate' },
];

/** Adresin bölümünün rengi. Hiçbir bölüme uymayan adres (bulunamadı) Bugün'ün rengini alır. */
export const toneOf = (pathname: string): Tone =>
  [...sections, ...utilities].find(({ to }) => to !== '/' && isWithin(pathname, to))?.tone ??
  'violet';

/** Adres bölümün kendisi ya da altındaki bir sayfa mı. */
export const isWithin = (pathname: string, to: string): boolean =>
  pathname === to || pathname.startsWith(`${to}/`);

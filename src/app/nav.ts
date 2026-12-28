/**
 * Bölümlerin tek listesi. Kabuktaki sekmeler, telefondaki alt çubuk (layout.tsx) ve hesap çubuğunun
 * “git” sonuçları (features/command/evaluate.ts) buradan okur.
 *
 * Sıra anlam taşır: alt çubuk ilk dört bölümü gösterir, gerisi “Diğer”in altına düşer.
 */
import type { IconName } from '@/ui/icon';

export interface NavItem {
  to: string;
  label: string;
  icon: IconName;
}

/** Her gün açılanlar, konu defterleri, geriye bakış ve ara. Kümelerin arasını kabuk açar. */
export const sectionGroups: readonly (readonly NavItem[])[] = [
  [
    { to: '/', label: 'Bugün', icon: 'today' },
    { to: '/odak', label: 'Odak', icon: 'focus' },
    { to: '/defter', label: 'Defter', icon: 'notebook' },
  ],
  [
    { to: '/para', label: 'Para', icon: 'money' },
    { to: '/kartlar', label: 'Kartlar', icon: 'cards' },
    { to: '/kariyer', label: 'Kariyer', icon: 'career' },
    { to: '/yasam', label: 'Yaşam', icon: 'life' },
  ],
  [
    { to: '/ozet', label: 'Özet', icon: 'summary' },
    { to: '/mola', label: 'Mola', icon: 'game' },
  ],
];

export const sections: readonly NavItem[] = sectionGroups.flat();

/** Sekmelerin sonunda duran, günlük iş olmayan sayfalar. */
export const utilities: readonly NavItem[] = [
  { to: '/ayarlar', label: 'Ayarlar', icon: 'settings' },
  { to: '/yardim', label: 'Yardım', icon: 'help' },
];

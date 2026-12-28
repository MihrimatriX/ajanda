/**
 * Mola'daki sayfaların tek listesi. İçindekiler sayfası (play-page.tsx) ve hesap çubuğunun “git”
 * sonuçları (features/command/evaluate.ts) buradan okur.
 */
import type { Game } from '@/db/schema';

export interface PlayItem {
  to: string;
  label: string;
  about: string;
  /** Sonucu tutuluyorsa hangi oyun, hangi biçimde. */
  game?: Game;
  unit?: string;
}

export const playGroups: readonly { title: string; items: readonly PlayItem[] }[] = [
  {
    title: 'Kafa dağıt',
    items: [
      { to: '/mola/xox', label: 'XOX', about: 'Üç taşı yan yana getir.', game: 'ticTacToe' },
      {
        to: '/mola/tas-kagit-makas',
        label: 'Taş, kâğıt, makas',
        about: 'İster şansa ister hamleni kestiren rakibe karşı.',
        game: 'rockPaperScissors',
      },
      {
        to: '/mola/yirmi-bir',
        label: 'Yirmi bir',
        about: 'Fişler yalnız puan.',
        game: 'blackjack',
      },
      { to: '/mola/satranc', label: 'Satranç', about: 'Üç düzeyde rakip.', game: 'chess' },
      {
        to: '/mola/kosu',
        label: 'Dinozor koşusu',
        about: 'Engellerin üstünden atla.',
        game: 'dino',
        unit: 'puan',
      },
      {
        to: '/mola/renk',
        label: 'Renk bulma',
        about: 'Koddan rengi, renkten kodu bul.',
        game: 'color',
        unit: 'doğru',
      },
      { to: '/mola/macera', label: 'Macera', about: 'Seçimlerinle ilerleyen kısa bir hikâye.' },
    ],
  },
  {
    title: 'Parmakların çalışsın',
    items: [
      {
        to: '/mola/yazma-hizi',
        label: 'Yazma hızı',
        about: 'Dakikada kaç kelime yazıyorsun?',
        game: 'typing',
        unit: 'kelime/dk',
      },
      { to: '/mola/davul', label: 'Davul', about: 'On altı adımlık ritim makinesi.' },
      { to: '/mola/piyano', label: 'Piyano', about: 'İki oktav, kaydet ve dinle.' },
    ],
  },
  {
    title: 'Kendin yap',
    items: [
      { to: '/mola/test', label: 'Testler', about: '“Hangisisin?” testi hazırla ve çöz.' },
      { to: '/mola/hikaye', label: 'Hikâyeler', about: 'Seçimli hikâye yaz, dosya olarak paylaş.' },
      { to: '/mola/gorsel-saka', label: 'Görsel şaka', about: 'Fotoğrafın üstüne yazı koy.' },
      { to: '/mola/uyum', label: 'Uyum hesabı', about: 'İki addan bir yüzde. Yalnız eğlence.' },
    ],
  },
  {
    title: 'Nefes al',
    items: [{ to: '/mola/ara', label: 'Kısa ara', about: 'Bir mola önerisi, bir kedi, bir şaka.' }],
  },
];

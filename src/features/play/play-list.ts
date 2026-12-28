/**
 * Mola'daki sayfaların tek listesi. İçindekiler sayfası (play-page.tsx) ve hesap çubuğunun “git”
 * sonuçları (features/command/evaluate.ts) buradan okur.
 */
import type { Game } from '@/db/schema';
import type { IconName } from '@/ui/icon';
import type { Tone } from '@/ui/tone';

export interface PlayItem {
  to: string;
  label: string;
  icon: IconName;
  tone: Tone;
  about: string;
  /** Sonucu tutuluyorsa hangi oyun, hangi biçimde. */
  game?: Game;
  unit?: string;
}

export const playGroups: readonly { title: string; items: readonly PlayItem[] }[] = [
  {
    title: 'Kafa dağıt',
    items: [
      {
        to: '/mola/xox',
        label: 'XOX',
        icon: 'xox',
        tone: 'violet',
        about: 'Üç taşı yan yana getir.',
        game: 'ticTacToe',
      },
      {
        to: '/mola/tas-kagit-makas',
        label: 'Taş, kâğıt, makas',
        icon: 'scissors',
        tone: 'orange',
        about: 'İster şansa ister hamleni kestiren rakibe karşı.',
        game: 'rockPaperScissors',
      },
      {
        to: '/mola/yirmi-bir',
        label: 'Yirmi bir',
        icon: 'card',
        tone: 'teal',
        about: 'Fişler yalnız puan.',
        game: 'blackjack',
      },
      {
        to: '/mola/satranc',
        label: 'Satranç',
        icon: 'chess',
        tone: 'indigo',
        about: 'Üç düzeyde rakip.',
        game: 'chess',
      },
      {
        to: '/mola/kosu',
        label: 'Dinozor koşusu',
        icon: 'cactus',
        tone: 'green',
        about: 'Engellerin üstünden atla.',
        game: 'dino',
        unit: 'puan',
      },
      {
        to: '/mola/renk',
        label: 'Renk bulma',
        icon: 'drop',
        tone: 'blue',
        about: 'Koddan rengi, renkten kodu bul.',
        game: 'color',
        unit: 'doğru',
      },
      {
        to: '/mola/macera',
        label: 'Macera',
        icon: 'compass',
        tone: 'pink',
        about: 'Seçimlerinle ilerleyen kısa bir hikâye.',
      },
    ],
  },
  {
    title: 'Parmakların çalışsın',
    items: [
      {
        to: '/mola/yazma-hizi',
        label: 'Yazma hızı',
        icon: 'keyboard',
        tone: 'rose',
        about: 'Dakikada kaç kelime yazıyorsun?',
        game: 'typing',
        unit: 'kelime/dk',
      },
      {
        to: '/mola/davul',
        label: 'Davul',
        icon: 'drum',
        tone: 'lime',
        about: 'On altı adımlık ritim makinesi.',
      },
      {
        to: '/mola/piyano',
        label: 'Piyano',
        icon: 'piano',
        tone: 'indigo',
        about: 'İki oktav, kaydet ve dinle.',
      },
    ],
  },
  {
    title: 'Kendin yap',
    items: [
      {
        to: '/mola/test',
        label: 'Testler',
        icon: 'list',
        tone: 'teal',
        about: '“Hangisisin?” testi hazırla ve çöz.',
      },
      {
        to: '/mola/hikaye',
        label: 'Hikâyeler',
        icon: 'book',
        tone: 'violet',
        about: 'Seçimli hikâye yaz, dosya olarak paylaş.',
      },
      {
        to: '/mola/gorsel-saka',
        label: 'Görsel şaka',
        icon: 'image',
        tone: 'orange',
        about: 'Fotoğrafın üstüne yazı koy.',
      },
      {
        to: '/mola/uyum',
        label: 'Uyum hesabı',
        icon: 'heart',
        tone: 'rose',
        about: 'İki addan bir yüzde. Yalnız eğlence.',
      },
    ],
  },
  {
    title: 'Nefes al',
    items: [
      {
        to: '/mola/ara',
        label: 'Kısa ara',
        icon: 'cup',
        tone: 'green',
        about: 'Bir mola önerisi, bir kedi, bir şaka.',
      },
    ],
  },
];

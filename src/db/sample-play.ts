/**
 * Mola bölümünün örnekleri: oyun sonuçları, bir test ve bir hikâye. sample.ts bunları öbür
 * örneklerle birlikte yükler; kimlikler aynı `ornek-` ile başlar.
 */
import { addDays, type DayKey } from '@/lib/dates';
import type { Backup } from './backup';
import type { Choice, Play, Quiz, Scene, Story } from './schema';

const quizId = 'ornek-test-mola';
const results = {
  pencere: `${quizId}-pencere`,
  mutfak: `${quizId}-mutfak`,
  tur: `${quizId}-tur`,
  koltuk: `${quizId}-koltuk`,
};

/** Şıklar hep aynı sırayla yazılır: pencere, mutfak, tur, koltuk. Her biri kendi sonucuna 1 puan. */
const question = (
  index: number,
  text: string,
  ...options: string[]
): Quiz['questions'][number] => ({
  id: `${quizId}-soru-${index}`,
  text,
  options: Object.values(results).flatMap((result, i) => {
    const option = options[i];
    return option === undefined
      ? []
      : [{ id: `${quizId}-soru-${index}-${i}`, text: option, points: { [result]: 1 } }];
  }),
});

const quiz: Omit<Quiz, 'updatedAt'> = {
  id: quizId,
  title: 'Hangi mola tipisin?',
  intro: 'Herkes molaya çıkar ama kimse aynı yere gitmez. Aklına ilk geleni seç.',
  results: [
    {
      id: results.pencere,
      title: 'Pencere nöbetçisi',
      text: 'Molanı camın önünde geçiriyorsun. Karşı apartmanda kimin ne zaman halı silktiğini yöneticiden iyi biliyorsun.\n\nBakacak bir ağaç bulursan tamamsın. Bardağını pervazda unutma, dünkü hâlâ orada.',
    },
    {
      id: results.mutfak,
      title: 'Mutfak müdavimi',
      text: 'Molan buzdolabının kapağını açınca başlıyor. Aç değilsin, yalnız durum tespiti yapıyorsun.\n\nSenin sayende çay hep taze, kurabiye kutusu hep hafif. Kimse bir şey demiyor, çünkü onlara da getiriyorsun.',
    },
    {
      id: results.tur,
      title: 'Koridor gezgini',
      text: 'Oturarak dinlenmek sana göre değil. Telefonda konuşurken attığın adımlar toplansa komşu ilçeye varırdın.\n\nEn iyi fikirlerin dönüş yolunda geliyor. Cebinde bir kalem taşı.',
    },
    {
      id: results.koltuk,
      title: 'Beş dakikacı',
      text: '“Beş dakika gözümü kapatayım” cümlesini kuruyor ve buna her seferinde inanıyorsun.\n\nKoltuk seni tanıyor, battaniye yerini biliyor. Alarm kur; beş dakikan yazın kırk, kışın elli dakika sürüyor.',
    },
  ],
  questions: [
    question(
      1,
      'Bir iş bitti, sıradaki on dakika sonra. İlk ne yaparsın?',
      'Perdeyi aralar, dışarıda ne var bakarım',
      'Mutfağa gider, orada ne yapacağımı düşünürüm',
      'Ayağa kalkar, evin içinde bir tur atarım',
      'Sandalyeyi geriye yatırır, tavanı incelerim',
    ),
    question(
      2,
      'Yağmur başladı. Aklına ne gelir?',
      'Cama vuran damlaları yarıştırmak',
      'Bir şey kızartmak için iyi bir bahane',
      'Şemsiyem kapının yanında mıydı?',
      'Battaniyenin kalın olanı',
    ),
    question(
      3,
      'Masanda mutlaka bulunan şey hangisi?',
      'Işığa dönük bir saksı',
      'İçi boş ama henüz kaldırılmamış bir tabak',
      'Hiçbiri, masada pek durmam',
      'Boyun yastığı',
    ),
    question(
      4,
      'Telefon çaldı, uzun sürecek bir konuşma. Neredesin?',
      'Balkon kapısının önünde',
      'Ocağın başında, tencereyi karıştırarak',
      'Salonla koridor arasında, sekizinci turda',
      'Uzanmış, telefon göğsümün üstünde hoparlörde',
    ),
    question(
      5,
      'Mola bitti. Kendine ne dersin?',
      'Karşıdaki kedi bir kalksın, ben de kalkarım',
      'Çayım bitsin',
      'Şuradan da döneyim, geliyorum',
      'Ne molası, daha gözümü yeni kapattım',
    ),
  ],
};

const storyId = 'ornek-hikaye-anahtar';
type ChoiceSeed = readonly [text: string, to: string, more?: Partial<Choice>];

const scene = (key: string, title: string, text: string, ...choices: ChoiceSeed[]): Scene => ({
  id: `${storyId}-${key}`,
  title,
  text,
  choices: choices.map(([label, to, more], index) => ({
    id: `${storyId}-${key}-${index}`,
    text: label,
    to: `${storyId}-${to}`,
    gives: '',
    needs: '',
    lacks: '',
    ...more,
  })),
});

const story: Omit<Story, 'updatedAt'> = {
  id: storyId,
  title: 'Kayıp anahtar',
  intro: 'Kapının önündesin, iki elin dolu, anahtar ortada yok. Kısa bir hikâye, iki sonu var.',
  startId: `${storyId}-kapi`,
  scenes: [
    scene(
      'kapi',
      'Kapının önü',
      'Üçüncü kattasın, iki elinde iki poşet. Anahtar her zamanki cepte değil. Öbür cepte bir düğme, geçen kıştan bir vapur bileti ve yarım paket mendil var.\n\nPoşetlerden biri usulca yırtılmaya başlıyor.',
      ['Karşı komşunun ziline bas', 'komsu'],
      ['Geldiğin yolu geri yürü', 'bakkal'],
    ),
    scene(
      'komsu',
      'Karşı komşu',
      'Sevim Hanım kapıyı, sen zile basmadan açıyor. “Asansörün sesinden tanıdım,” diyor.\n\nİki yıl önce ona bir yedek anahtar bırakmıştın, ikiniz de unutmuşsunuz. Anahtar şekerlikte, akide şekerlerinin altında duruyor. İçeriden taze çay kokusu geliyor.',
      ['Yedek anahtarı al, teşekkür et', 'kilit', { gives: 'anahtar' }],
      ['Çaya kal', 'cay'],
    ),
    scene(
      'bakkal',
      'Bakkalın önü',
      'Anahtar, bakkalın önündeki mavi kasada. Daha doğrusu, mavi kasada yatan kedinin altında; ucu patisinin yanından görünüyor.\n\nKedi sana bakıyor. Acelesi yok.',
      ['Poşetten bir parça peynir uzat', 'kilit', { gives: 'anahtar' }],
      ['Kediyi rahatsız etme, eve dön', 'kilit'],
    ),
    scene(
      'kilit',
      'Yine kapı',
      'Yeniden üçüncü kattasın. Poşet artık yırtık sayılır, bir limon merdivenden aşağı kendi yoluna gitti.\n\nKapı da sen de bekliyorsunuz.',
      ['Anahtarı çevir', 'ev', { needs: 'anahtar' }],
      ['Karşı komşunun ziline bas', 'komsu', { lacks: 'anahtar' }],
    ),
    scene(
      'ev',
      'Ev',
      'Kilit iki kez dönüyor. Poşetleri mutfağa bırakıyorsun, ayakkabılarını çıkarıyorsun, ev sana kendi kokusuyla hoş geldin diyor.\n\nAnahtarı kapının yanındaki çiviye asıyorsun. Çivi yıllardır orada, bunun için çakılmıştı.',
    ),
    scene(
      'cay',
      'İkinci bardak',
      'Birinci bardakta apartmanı, ikincide Sevim Hanım’ın gençliğini konuşuyorsunuz. Üçüncüyü sormadan dolduruyor.\n\nKalkarken yedek anahtarı avucuna bırakıyor. “Yarın geri getir,” diyor. “Gelirken limon da al, merdivende bir tane gördüm.”',
    ),
  ],
};

/** [oyun, kaç gün önce, sonuç, puan, ek bilgi]. Sıra, oynanma sırasıdır. */
const played: readonly (readonly [Play['game'], number, Play['outcome'], number | null, string])[] =
  [
    ['typing', 24, null, 31, '%89 doğruluk'],
    ['ticTacToe', 22, 'win', null, 'Orta'],
    ['typing', 20, null, 34, '%91 doğruluk'],
    ['chess', 18, 'loss', null, 'Orta'],
    ['color', 17, null, 6, 'Orta'],
    ['typing', 16, null, 33, '%94 doğruluk'],
    ['ticTacToe', 13, 'draw', null, 'Zor'],
    ['dino', 12, null, 184, 'Yavaş mod'],
    ['typing', 11, null, 38, '%93 doğruluk'],
    ['blackjack', 9, 'loss', null, '-10 fiş'],
    ['blackjack', 9, 'win', null, '+15 fiş'],
    ['typing', 7, null, 41, '%95 doğruluk'],
    ['chess', 6, 'win', null, 'Kolay'],
    ['dino', 5, null, 312, ''],
    ['rockPaperScissors', 4, 'win', null, 'Tahminci, 3-1'],
    ['color', 3, null, 8, 'Orta'],
    ['typing', 2, null, 44, '%96 doğruluk'],
    ['dino', 1, null, 267, ''],
  ];

const plays = (today: DayKey): Play[] =>
  played.map(([game, ago, outcome, score, detail], i) => {
    const day = addDays(today, -ago);
    return {
      id: `ornek-oyun-${i}`,
      game,
      day,
      // Aynı gün oynananlar sırasını korusun diye her biri bir dakika sonradır.
      playedAt: new Date(`${day}T12:30:00`).getTime() + i * 60_000,
      outcome,
      score,
      detail,
    };
  });

export function samplePlay(
  today: DayKey,
): Pick<Backup['tables'], 'plays' | 'quizzes' | 'stories' | 'storySaves'> {
  const updatedAt = new Date(`${today}T09:00:00`).getTime();
  return {
    plays: plays(today),
    quizzes: [{ ...quiz, updatedAt }],
    stories: [{ ...story, updatedAt }],
    storySaves: [],
  };
}

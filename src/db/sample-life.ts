/**
 * Yaşam bölümünün örnekleri: tarifler, antrenman programları ve son haftaların antrenmanları.
 * sample.ts bunları öbür örneklerle birlikte yükler; kimlikler aynı `ornek-` ile başlar.
 *
 * Kilolar rastgele değil, elle yazılmıştır: hep artan bir grafik gerçek bir geçmişe benzemez.
 */
import { addDays, type DayKey } from '@/lib/dates';
import type { Backup } from './backup';
import { SAMPLE_PREFIX } from './sample-state';
import type { Exercise, Program, Recipe, Workout } from './schema';

const id = (...parts: (string | number)[]) => SAMPLE_PREFIX + parts.join('-');

/** Gün anahtarından, o günün yerel saatindeki an. */
const at = (day: DayKey, hour: number, minute = 0) =>
  new Date(`${day}T00:00:00`).setHours(hour, minute);

type IngredientSeed = readonly [amount: number | null, unit: string, name: string];

interface RecipeSeed {
  key: string;
  title: string;
  servings: number;
  minutes: number;
  daysAgo: number;
  ingredients: readonly IngredientSeed[];
  steps: readonly string[];
  notes: string;
}

const recipeSeeds: readonly RecipeSeed[] = [
  {
    key: 'mercimek',
    title: 'Mercimek çorbası',
    servings: 4,
    minutes: 35,
    daysAgo: 20,
    ingredients: [
      [1.5, 'su bardağı', 'kırmızı mercimek'],
      [1, 'adet', 'soğan'],
      [1, 'adet', 'havuç'],
      [1, 'adet', 'küçük patates'],
      [6, 'su bardağı', 'su'],
      [2, 'yemek kaşığı', 'zeytinyağı'],
      [1, 'yemek kaşığı', 'tereyağı'],
      [1, 'çay kaşığı', 'pul biber'],
      [null, '', 'tuz'],
      [0.5, 'adet', 'limon'],
    ],
    steps: [
      'Soğanı, havucu ve patatesi iri doğra. Nasılsa ezilecek, boyları önemli değil.',
      'Tencerede zeytinyağını ısıt, sebzeleri 5 dakika çevir. Soğan saydamlaşsın, kararmasın.',
      'Yıkadığın mercimeği ve suyu ekle. Kaynayınca köpüğünü al, kapağı aralık bırakıp kısık ateşte 20 dakika pişir.',
      'Tuzunu at, el blenderıyla pürüzsüz olana kadar ez. Koyu geldiyse sıcak suyla aç.',
      'Küçük tavada tereyağını erit, köpüğü inince pul biberi ekleyip hemen ocaktan al.',
      'Çorbayı kâselere paylaştır, üstüne biberli yağı gezdir. Limonu yanında ver.',
    ],
    notes: 'Ertesi gün koyulaşıyor; ısıtırken yarım bardak su ekle.',
  },
  {
    key: 'fasulye',
    title: 'Zeytinyağlı taze fasulye',
    servings: 4,
    minutes: 60,
    daysAgo: 16,
    ingredients: [
      [750, 'g', 'taze fasulye'],
      [2, 'adet', 'domates'],
      [1, 'adet', 'büyük soğan'],
      [3, 'diş', 'sarımsak'],
      [0.5, 'çay bardağı', 'zeytinyağı'],
      [1, 'çay kaşığı', 'toz şeker'],
      [1, 'su bardağı', 'sıcak su'],
      [null, '', 'tuz'],
    ],
    steps: [
      'Fasulyelerin iki ucunu ve kılçığını al, uzunlamasına ikiye böl, yıka.',
      'Soğanı yemeklik doğra, domatesleri rendele, sarımsakları ince dilimle.',
      'Geniş tencereye önce soğanı, üstüne fasulyeyi, en üste domatesi ve sarımsağı koy.',
      'Tuzu, şekeri, zeytinyağını ve sıcak suyu ekle. Karıştırmadan kapağını kapat.',
      'Kaynayınca ateşi kıs, 40 dakika pişir. Ortasında bir kez tencereyi sallaman yeter.',
      'Altını kapat, kapağı açmadan soğumaya bırak. Ilık ya da soğuk servis et.',
    ],
    notes: '',
  },
  {
    key: 'menemen',
    title: 'Menemen',
    servings: 2,
    minutes: 20,
    daysAgo: 9,
    ingredients: [
      [4, 'adet', 'yumurta'],
      [3, 'adet', 'olgun domates'],
      [3, 'adet', 'sivri biber'],
      [2, 'yemek kaşığı', 'tereyağı'],
      [0.5, 'çay kaşığı', 'karabiber'],
      [null, '', 'tuz'],
    ],
    steps: [
      'Biberleri halka halka doğra, domateslerin kabuğunu soyup küp küp kes.',
      'Tereyağını tavada erit, biberleri 3 dakika kavur.',
      'Domatesi ekle, suyunu çekene kadar orta ateşte 8 dakika pişir. Tuzunu ve karabiberini at.',
      'Yumurtaları kır, sarılarını hafifçe dağıt. Çok karıştırma, iri parçalar kalsın.',
      'Yumurta hâlâ biraz yumuşakken ocaktan al; tavanın sıcağı gerisini tamamlar.',
    ],
    notes: 'Soğanlı isteyen olursa biberden önce yarım soğan.',
  },
  {
    key: 'sutlac',
    title: 'Fırın sütlaç',
    servings: 6,
    minutes: 70,
    daysAgo: 4,
    ingredients: [
      [1, 'çay bardağı', 'pirinç'],
      [2, 'su bardağı', 'su'],
      [1, 'litre', 'süt'],
      [1, 'su bardağı', 'toz şeker'],
      [3, 'yemek kaşığı', 'nişasta'],
      [1, 'adet', 'yumurta sarısı'],
      [1, 'paket', 'vanilin'],
    ],
    steps: [
      'Pirinci yıka, suyla birlikte 15 dakika haşla. Suyunu çekmeye yakın olsun.',
      'Sütün bir çay bardağını ayır, kalanını pirince ekle. Kaynayana kadar ara sıra karıştır.',
      'Ayırdığın sütte nişastayı ve yumurta sarısını topaksız aç. Tencereden bir kepçe alıp bu karışımı ılıt.',
      'Karışımı ince ince tencereye dök, durmadan karıştır. Şekeri ve vanilini ekleyip 10 dakika daha pişir.',
      'Fırın kaplarına paylaştır. Tepsiye kapların yarısına gelecek kadar soğuk su koy.',
      'Önceden ısıtılmış 200 derece fırında, yalnız üst ızgarada 20 dakika tut. Üstü benek benek kızarınca çıkar.',
      'Oda sıcaklığına gelince buzdolabına kaldır, en az 2 saat dinlendir.',
    ],
    notes: 'Güveç kapta üstü daha güzel kızarıyor.',
  },
];

const recipesFor = (today: DayKey): Recipe[] =>
  recipeSeeds.map(({ key, daysAgo, ingredients, steps, ...recipe }) => ({
    ...recipe,
    id: id('tarif', key),
    ingredients: ingredients.map(([amount, unit, name], index) => ({
      id: id('tarif', key, 'malzeme', index),
      amount,
      unit,
      name,
    })),
    steps: steps.map((text, index) => ({ id: id('tarif', key, 'adim', index), text })),
    createdAt: at(addDays(today, -daysAgo), 20, 15),
  }));

const exercise = (
  key: string,
  name: string,
  sets: number,
  reps: number,
  rest: number,
): Exercise => ({ id: id('hareket', key), name, sets, reps, rest });

const wholeBody: Program = {
  id: id('program', 'tum'),
  title: 'Tüm vücut',
  order: 0,
  exercises: [
    exercise('comelme', 'Çömelme', 3, 8, 120),
    exercise('gogus', 'Göğüs presi', 3, 8, 90),
    exercise('kurek', 'Kürek çekişi', 3, 10, 90),
    exercise('sinav', 'Şınav', 2, 12, 60),
  ],
};
const atHome: Program = {
  id: id('program', 'ev'),
  title: 'Evde yarım saat',
  order: 1,
  exercises: [
    exercise('ev-sinav', 'Şınav', 3, 12, 60),
    exercise('hamle', 'Hamle', 3, 10, 60),
    exercise('kopru', 'Köprü', 3, 15, 45),
    exercise('mekik', 'Mekik', 2, 20, 45),
  ],
};

/**
 * Hareket sırasıyla her antrenmanın kilosu; ağırlıksızsa `null`. `reps`, programdaki tekrara
 * eklenen farktır ve yalnız son sete uygulanır: son set çoğu kez başka biter.
 */
interface WorkoutSeed {
  daysAgo: number;
  program: Program;
  weights: readonly (number | null)[];
  reps: number;
  minutes: number;
}

const none = [null, null, null, null];
const workoutSeeds: readonly WorkoutSeed[] = [
  { daysAgo: 27, program: wholeBody, weights: [40, 30, 27.5, null], reps: 0, minutes: 52 },
  { daysAgo: 24, program: atHome, weights: none, reps: -2, minutes: 31 },
  { daysAgo: 20, program: wholeBody, weights: [42.5, 30, 30, null], reps: -1, minutes: 55 },
  { daysAgo: 17, program: wholeBody, weights: [42.5, 32.5, 30, null], reps: 1, minutes: 54 },
  { daysAgo: 13, program: wholeBody, weights: [45, 32.5, 32.5, null], reps: 0, minutes: 58 },
  { daysAgo: 11, program: atHome, weights: none, reps: 1, minutes: 29 },
  { daysAgo: 8, program: wholeBody, weights: [42.5, 32.5, 32.5, null], reps: 2, minutes: 49 },
  { daysAgo: 5, program: wholeBody, weights: [45, 35, 32.5, null], reps: 0, minutes: 56 },
  { daysAgo: 1, program: wholeBody, weights: [47.5, 35, 35, null], reps: -1, minutes: 57 },
];

const workoutsFor = (today: DayKey): Workout[] =>
  workoutSeeds.map(({ daysAgo, program, weights, reps, minutes }, index) => {
    // Sonuncunun kimliği sabittir; ekran görüntüsü ve testler onu adresiyle açar.
    const workoutId = id('antrenman', index === workoutSeeds.length - 1 ? 'son' : index);
    const day = addDays(today, -daysAgo);
    const startedAt = at(day, 18, 10 + index * 3);
    return {
      id: workoutId,
      programId: program.id,
      title: program.title,
      day,
      startedAt,
      finishedAt: startedAt + minutes * 60_000,
      sets: program.exercises.flatMap((item, position) =>
        Array.from({ length: item.sets }, (_, turn) => ({
          id: `${workoutId}-${position}-${turn}`,
          exerciseId: item.id,
          exercise: item.name,
          weight: weights[position] ?? null,
          reps: item.reps + (turn === item.sets - 1 ? reps : 0),
          done: true,
        })),
      ),
    };
  });

export function sampleLife(
  today: DayKey,
): Pick<Backup['tables'], 'recipes' | 'programs' | 'workouts'> {
  return {
    recipes: recipesFor(today),
    programs: [wholeBody, atHome],
    workouts: workoutsFor(today),
  };
}

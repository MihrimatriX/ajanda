/**
 * Yazma hızının metinleri; hepsi bu uygulama için yazıldı. Klavyede tek tuşla yazılabilen karakterler
 * kullanılır: kıvrık tırnak, uzun çizgi ve üç nokta karakteri yoktur (texts.test.ts denetler).
 */
import { shuffle } from '@/lib/random';

export interface TypingText {
  id: string;
  title: string;
  /** `letters`: Türkçede en çok karıştırılan harflerden birini sık geçirir. */
  group: 'topics' | 'letters';
  text: string;
}

export const texts: readonly TypingText[] = [
  {
    id: 'pazar',
    title: 'Pazar sabahı',
    group: 'topics',
    text: 'Pazar sabahı mahalle geç uyanır. Fırının önünde iki kişi sıra bekler, ekmek kokusu köşeyi dönüp apartmanın merdivenlerine kadar gelir. Kimse acele etmez. Çay demlenir, gazete masaya yayılır, telefonlar bir süre sessiz kalır. Günün tek planı, plan yapmadan öğleni bulmaktır.',
  },
  {
    id: 'vapur',
    title: 'Son vapur',
    group: 'topics',
    text: 'Son vapur iskeleye yanaştığında hava çoktan kararmıştı. Yolcular ceketlerinin yakasını kaldırıp hızlı adımlarla indiler. İçeride yalnız çaycı kaldı; bardakları tepsiye dizdi, lambaları teker teker söndürdü. Deniz, bütün gün taşıdığı sesi geri verir gibi iskeleye vurup durdu.',
  },
  {
    id: 'domates',
    title: 'Balkonda domates',
    group: 'topics',
    text: 'Domates fidesi güneşi sever ama susuzluğa dayanmaz. Toprağı sabah erkenden, yaprakları ıslatmadan sulamak gerekir. Boyu uzayınca yanına ince bir çubuk dikilir, gövde gevşek bir iple bağlanır. İlk çiçekten ilk domatese kadar haftalar geçer; sabırsız bir bahçıvan için bunlar yılın en uzun haftalarıdır.',
  },
  {
    id: 'hata',
    title: 'Hata ayıklamak',
    group: 'topics',
    text: 'Program çalışmıyorsa önce ne beklediğini, sonra ne gördüğünü yaz. İkisinin arasındaki fark, aradığın yerdir. Değişiklikleri teker teker yap, her adımdan sonra yeniden dene. Bir saattir aynı satıra bakıyorsan kalk, biraz yürü. Çözüm çoğu zaman ekranda değil, koridorda bulunur.',
  },
  {
    id: 'patika',
    title: 'Patika',
    group: 'topics',
    text: 'Patika çamların arasından kıvrılarak yükseliyordu. Yarım saat sonra konuşmalar seyrekleşti, yalnız ayak sesleri ve uzaktaki derenin uğultusu kaldı. Tepeye varınca kimse fotoğraf çekmeyi düşünmedi. Çantadan peynir, ekmek ve üç elma çıktı; manzara, sofranın geri kalanıydı.',
  },
  {
    id: 'kitaplik',
    title: 'Kütüphanede',
    group: 'topics',
    text: 'Kütüphanenin en güzel yeri, kimsenin uğramadığı arka raflardır. Orada kitaplar yıllardır aynı komşularla yan yana durur. Birini çekip açarsın; sayfanın arasından eski bir otobüs bileti düşer. Senden önce okuyan, nerede kaldığını sana da söylemiş olur.',
  },
  {
    id: 'gelgit',
    title: 'Ay ve deniz',
    group: 'topics',
    text: "Ay'ın çekimi denizleri her gün iki kez kabartır. Okyanus kıyılarında su metrelerce yükselip alçalır, kayıklar öğlen çamurda, akşam suda durur. Akdeniz'de ise fark birkaç karışı geçmez; bu yüzden kıyıda büyüyen çoğu kişi, denizin her gün nefes alıp verdiğini hiç fark etmez.",
  },
  {
    id: 'bisiklet',
    title: 'Eski bisiklet',
    group: 'topics',
    text: 'Bodrumdaki bisikletin zinciri paslanmış, lastikleri inmişti. Bir öğleden sonrayı ona ayırdım: zinciri söküp temizledim, frenleri sıktım, seleyi yükselttim. İlk turda gıcırdadı, ikincisinde sustu. Yokuş aşağı inerken rüzgâr kulağımda uğuldadı ve sanki on iki yaşındaydım.',
  },
  {
    id: 'corba',
    title: 'Mercimek çorbası',
    group: 'topics',
    text: 'İyi bir mercimek çorbası acele istemez. Soğan kısık ateşte sararır, havuç ve patates küçük doğranır, mercimek su berraklaşana kadar yıkanır. Tencere kaynayınca köpüğü alınır, kapağı aralık bırakılır. En son tereyağında kızaran nane eklenir; mutfağın kokusu o anda değişir.',
  },
  {
    id: 'yumusak-g',
    title: 'Ğ çalışması',
    group: 'letters',
    text: 'Ağustosun son yağmuru dağın eteğindeki bağa yağdı. Çiftçi oğluyla birlikte çardağa sığındı, boğazına kadar düğmelediği yağmurluğunu çıkardı. Öğleye doğru bulutlar dağıldı, toprağın buğusu ağaçların arasına yayıldı. Yoğurt, soğan ve sıcacık ekmekle öğünlerini yediler, sonra bağ bozmaya döndüler.',
  },
  {
    id: 's-cedilla',
    title: 'Ş çalışması',
    group: 'letters',
    text: 'Kış akşamı şehrin ışıkları şeritler gibi uzanır. Şemsiyesini unutan bir şair, köşe başındaki aşçı dükkânına koşar; paltosunu asar, şaşkın şaşkın gülümser. Aşçı ona taş gibi kaşarla şehriye çorbası verir. Dışarıda şimşek çakar, içeride kaşıklar neşeyle şıngırdar.',
  },
  {
    id: 'noktali-noktasiz',
    title: 'I ve İ çalışması',
    group: 'letters',
    text: "Irmak kıyısındaki ılık ışık İnci'nin yazısını aydınlattı. İlk satırda Isparta, ikincisinde İzmir, üçüncüsünde Iğdır yazıyordu. Isınmak için sırtını kapıya dayadı, ıslığını yarıda kesti. İşin sırrı basitti: noktalı ile noktasızı karıştırmamak, sıkılınca ılık bir ıhlamur içmek.",
  },
  {
    id: 'c-cedilla',
    title: 'Ç çalışması',
    group: 'letters',
    text: 'Çarşamba günü çarşıdaki çilingir çırağı çekiçleri, çivileri ve üç küçük anahtarı çantaya koydu. Çeşmenin yanından geçerken çiçekçi kadın ona bir çift çuha çiçeği uzattı. Çocuk çok sevindi, çünkü annesi bahçeye tam da bu çiçekten istiyordu. Akşam çayı çiçeklerin yanında içildi.',
  },
  {
    id: 'umlaut',
    title: 'Ö ve Ü çalışması',
    group: 'letters',
    text: 'Gün dönümünde köyün büyükleri üzüm kütüğünün gölgesinde görüşür. Önce ölçülü sözler söylenir, sonra türküler yükselir. Gölün öbür yüzünde bir ördek sürüsü süzülür, küçük bir çocuk düdüğünü öttürür. Gece gündüzden ürkek ürkek uzaklaşırken, köprünün üstünde gökyüzü döner.',
  },
];

/**
 * Süreli yazıda metin bitmesin diye seçilen metnin arkasına karışık sırayla başkaları eklenir.
 * `length` karaktere ulaşınca durur; 0 verilirse yalnız seçilen metin döner. `id` boşsa ilk metin de
 * rastgeledir.
 */
export function buildTarget(id: string, length: number, int?: (max: number) => number): string {
  const mixed = shuffle(texts, int);
  const chosen = texts.find((item) => item.id === id) ?? mixed[0];
  let target = chosen?.text ?? '';
  for (const { id, text } of mixed) {
    if (target.length >= length) break;
    if (id !== chosen?.id) target += ` ${text}`;
  }
  return target;
}

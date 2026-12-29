/**
 * İlan metnini CV ile kelime kelime karşılaştırır; sonucu `keyword-match.tsx` gösterir. Dil modeli
 * ya da kök bulan bir kütüphane yok: metin cihazdan çıkmaz, sonuç her seferinde aynıdır ve bir
 * kelimenin neden listede olduğu bu dosyadan okunur. Karşılığı, sonucun yaklaşık olmasıdır.
 *
 * Adımlar: kelimelere böl, `fold` ile sadeleştir, ilan kalıplarını ve çekimli fiilleri ele, aynı
 * kökten olanları topla, en çok geçenleri CV'de ara.
 */
import type { Cv } from '@/db/schema';
import { fold } from '@/lib/text';

/**
 * İlanda sık geçen ama işi anlatmayan kelimeler. Yapay zekâ yok: kural sayım, eleme ve kök
 * benzerliği. Listeyi büyütmek sonucu iyileştirmenin en kolay yolu.
 */
const stopWords = new Set(
  fold(`
  ve veya ile için olan olarak bir bu şu o da de ki mi en çok daha gibi kadar göre her tüm bizim biz siz sizin
  aranıyor arıyoruz arayan aday adaylar adayı ilan pozisyon çalışma çalışacak çalışmak çalışabilecek ekip ekibimiz
  ekibimize ekibi ekibine şirket şirketimiz iş işe sahip olmak olması bilgi bilgisi bilgili deneyim deneyimi deneyimli
  tecrübe tecrübeli tecrübesi yıl yıllık tercih tercihen sebebi iyi ileri derecede düzeyde seviyede konusunda
  konularında alanında alanda bölüm bölümünden mezun mezunu üniversite üniversitelerin lisans aranan nitelikler
  nitelik genel tanımı görev görevler sorumluluklar beklenen beklentiler sunduğumuz yapmak yapan yapabilen etmek
  eden edebilen sağlamak sağlayan takip takım takımımız hızlı güçlü yeni süreç süreçleri süreçlerinde özel gün
  istanbul ankara izmir türkiye askerlik hizmetini tamamlamış engeli bulunmayan başvuru başvurmak birlikte yer
  neler nasıl hangi ancak hem hep her zaman üzerinde içinde arasında birçok başka diğer
  alacak almak alan kullanım kullanımı kullanan kullanmış hakim hakimiyet yatkın az tam zamanlı uzaktan ofis
  the a an and or of to in for with on at by from as is are be we you our your will have has that this who
  experience years year work working team looking strong good knowledge skills ability plus preferred required
  requirements responsibilities role job company join us their they it its more using use used across such including
  `)
    .trim()
    .split(/\s+/),
);

/**
 * Çekimli fiiller (“açtığı”, “yapacağın”, “kurmak”, “yazıyoruz”) aranan beceriyi değil cümleyi
 * taşır. `fold` Türkçe harfleri sadeleştirdiği için ekler burada noktasız ve şapkasız yazılı.
 */
const verbForm = /..(?:[td][iu]g[iu](?:n|n[iu]|m[iu]z?)?|[ae]c[ae][gk]\w*|m[ae]k|[iu]yor\w*)$/;

/** “C#”, “.NET”, “CI/CD”, “Node.js” tek kelime sayılır. */
const wordPattern = /\.?[\p{L}\p{N}]+(?:[./+-][\p{L}\p{N}]+)*[#+]*/gu;

const words = (text: string): string[] =>
  // Kesme işaretinden sonrası Türkçede ektir: “React’te” -> “React”.
  [...text.replace(/[’'][\p{L}]+/gu, '').matchAll(wordPattern)].map(([word]) => word);

/**
 * Kelimenin sonuna gelebilen ekler, `fold` ile sadeleşmiş yazılışlarıyla: Türkçe ad ekleri
 * (“projelerinde”), birkaç İngilizce ek (“testing”) ve “reactjs” gibi yazılışlar. Liste dilbilgisi
 * değildir; Java ile JavaScript'i ayrı, “test” ile “testleri” aynı saymaya yeter.
 */
const suffixes = (
  'a e i u ya ye yi yu n s in un nin nun na ne da de dan den ta te tan ten lar ler ma me ' +
  'm im um miz muz imiz imuz umiz umuz li lu lig lik lug luk ci cu si su siz suz ki ku ' +
  'es ed ing er ers ment js .js'
).split(' ');

/**
 * Metin baştan sona bu eklerin art arda gelmesinden mi oluşuyor? Tek bir `(?:lar|da|…)+` ifadesi de
 * olurdu ama ekler birbirinin içinden çıktığı için uzun bir kelimede her bölünmeyi dener, sayfa donar.
 */
function isSuffixes(text: string): boolean {
  // Başından oraya kadar eklere bölünebilen yerler.
  const ends = new Set([0]);
  for (const at of ends)
    for (const suffix of suffixes) if (text.startsWith(suffix, at)) ends.add(at + suffix.length);
  return text !== '' && ends.has(text.length);
}

/** Türkçe ekler sona gelir: kısa olan uzunun başındaysa ve kalan kısım ekse ikisi aynı köktendir. */
function sameRoot(a: string, b: string): boolean {
  if (a === b) return true;
  const [short, long] = a.length < b.length ? [a, b] : [b, a];
  return short.length >= 4 && long.startsWith(short) && isSuffixes(long.slice(short.length));
}

/** Kısa yazılan teknoloji adları. Büyük harfle başlamalıdır; İngilizce ilandaki “go” fiildir. */
const shortNames = new Set(['go', 'qt', 'vb', 'ux', 'ui', 'qa', 'bi', 'ai', 'ml', 'r', 'c']);

export interface Keyword {
  word: string;
  count: number;
  found: boolean;
}

/** İlanda en çok geçen kelimeler ve CV'de bulunup bulunmadıkları. */
export function matchKeywords(ad: string, cv: string, limit = 24): Keyword[] {
  const found: { word: string; key: string; count: number }[] = [];
  for (const word of words(ad)) {
    const key = fold(word);
    if (stopWords.has(key) || verbForm.test(key) || /^[\d.,/+-]+$/.test(key)) continue;
    // Üç harften kısalar atılır; “C#” gibi işaretliler ve bilinen kısa adlar kalır.
    if (key.length < 3 && !/[#+]/.test(key) && !(shortNames.has(key) && /^\p{Lu}/u.test(word)))
      continue;
    const same = found.find((item) => sameRoot(item.key, key));
    if (!same) found.push({ word, key, count: 1 });
    else {
      same.count += 1;
      // Eksiz hâli görünsün.
      if (key.length < same.key.length) Object.assign(same, { word, key });
    }
  }
  const inCv = words(cv).map(fold);
  return found
    .toSorted((a, b) => b.count - a.count)
    .slice(0, limit)
    .map(({ word, key, count }) => ({
      word,
      count,
      found: inCv.some((item) => sameRoot(item, key)),
    }));
}

/** CV'nin aranacak metni. Ad, iletişim ve tarihler girmez; ilanla eşleşmeleri rastlantı olurdu. */
export const cvText = ({ title, summary, skills, languages, experience, education }: Cv): string =>
  [
    title,
    summary,
    skills,
    languages,
    ...[...experience, ...education].flatMap((item) => [item.title, item.place, item.detail]),
  ].join('\n');

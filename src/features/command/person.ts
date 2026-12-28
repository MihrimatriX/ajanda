/**
 * Uydurma kişi: form ve ekran denerken gereken ad, e-posta, doğum günü ve şehir. Dışarıdan bir
 * servis çağrılmaz; adlar buradaki kısa listelerden rastgele birleşir, kimseyi göstermez.
 *
 * E-posta `example.com` ile biter: bu alan adı örnekler için ayrılmıştır, yanlışlıkla gönderilen
 * ileti kimseye gitmez. Aynı güvenceyi veren bir telefon aralığı Türkiye'de olmadığı için telefon
 * üretilmez.
 */
import { addDays, ageOn, formatDay, type DayKey } from '@/lib/dates';
import { randomInt, shuffle } from '@/lib/random';
import { fold } from '@/lib/text';

const firstNames =
  'Ada Arda Asya Aylin Baran Berk Beste Burcu Can Cem Ceren Deniz Defne Derya Doruk Ece Efe Elif Emre Eren Gizem Gökçe Hakan Irmak İpek Kaan Kerem Lale Mert Mina Nehir Onur Ozan Özge Pelin Selin Serkan Sinem Tuna Umut Yağmur Zeynep'.split(
    ' ',
  );
const lastNames =
  'Akın Aksoy Arslan Aydın Bozkurt Bulut Çetin Demirtaş Doğan Ekinci Erdem Güneş Işık Kaplan Karaca Keskin Koç Korkmaz Kurt Oral Öztürk Polat Sarı Sezer Şahin Taş Tekin Toprak Uçar Uysal Yalçın Yavuz Yıldız'.split(
    ' ',
  );
const cities =
  'Adana,Ankara,Antalya,Bursa,Çanakkale,Denizli,Diyarbakır,Edirne,Erzurum,Eskişehir,Gaziantep,İstanbul,İzmir,Kayseri,Kocaeli,Konya,Mersin,Muğla,Samsun,Trabzon,Van'.split(
    ',',
  );

export const MAX_PEOPLE = 20;

export interface Person {
  name: string;
  email: string;
  birth: DayKey;
  age: number;
  city: string;
}

/** Eklenen `int` testte sabit sonuç vermek içindir. Yaş 18 ile 66 arasındadır. */
export function makePeople(count: number, today: DayKey, int = randomInt): Person[] {
  const [firsts, lasts] = [shuffle(firstNames, int), shuffle(lastNames, int)];
  // Aynı ad ve soyadı iki kez gelmez: iki liste ayrı karılır, sırayla eşlenir.
  return Array.from({ length: count }, (_, i) => {
    const [first = '', last = ''] = [firsts[i % firsts.length], lasts[i % lasts.length]];
    const birth = addDays(today, -Math.ceil(18 * 365.25) - int(49 * 365));
    return {
      name: `${first} ${last}`,
      email: `${fold(first)}.${fold(last)}@example.com`,
      birth,
      age: ageOn(birth, today)?.years ?? 0,
      city: cities[int(cities.length)] ?? '',
    };
  });
}

/** Tek kişi satır satır, birkaç kişi sekmeyle ayrılmış tablo olarak kopyalanır. */
export function peopleText(people: readonly Person[]): string {
  const rows = people.map(({ name, email, birth, city }) => [
    name,
    email,
    formatDay(birth, 'full'),
    city,
  ]);
  const titles = ['Ad', 'E-posta', 'Doğum günü', 'Şehir'];
  const [only] = rows;
  if (rows.length === 1 && only) return titles.map((title, i) => `${title}: ${only[i]}`).join('\n');
  return [titles, ...rows].map((row) => row.join('\t')).join('\n');
}

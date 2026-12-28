/**
 * src/features/help/catalog.json -> PROJE-LISTESI.md. `npm run list` ile çalışır; liste değişince
 * yeniden çalıştırılır, dosya elle düzenlenmez. Yardım sayfası da aynı JSON'u okur, ikisi ayrı
 * düşmez. Dışarıda kalan her projenin yol haritasını da arar; başlığı bulunamazsa durur.
 *
 * catalog.json satırı: [no, ad, durum, yer, not].
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';

const projeler = JSON.parse(
  readFileSync(new URL('../src/features/help/catalog.json', import.meta.url), 'utf8'),
);
/** Adresin okunur adı. */
const YER = {
  komut: 'Hesap çubuğu',
  '/': 'Bugün',
  '/odak': 'Odak',
  '/defter': 'Defter',
  '/para': 'Para',
  '/para/birikim': 'Para › Birikim',
  '/para/bolusme': 'Para › Bölüşme',
  '/para/kur': 'Para › Kur',
  '/kartlar': 'Kartlar',
  '/kariyer': 'Kariyer › Başvurular',
  '/kariyer/cv': 'Kariyer › CV',
  '/kariyer/fotograf': 'Kariyer › Fotoğraf',
  '/kariyer/kartvizit': 'Kariyer › Kartvizit',
  '/kariyer/imza': 'Kariyer › İmza',
  '/ozet': 'Özet',
  '/ayarlar': 'Ayarlar',
  '/yardim': 'Yardım',
};
const yerAdi = (yer) => {
  if (yer && !YER[yer]) throw new Error(`catalog.json'daki “${yer}” adresinin adı YER'de yok.`);
  return YER[yer] ?? '';
};

const HARITALAR = new URL('../docs/yol-haritalari/', import.meta.url);
const haritalar = readdirSync(HARITALAR)
  .filter((dosya) => dosya !== 'README.md')
  .map((dosya) => ({ dosya, metin: readFileSync(new URL(dosya, HARITALAR), 'utf8') }));
/** GitHub'ın başlıktan ürettiği bağlantı adı: küçük harf, noktalama yok, boşluk yerine tire. */
const capa = (baslik) =>
  baslik
    .toLowerCase()
    .replaceAll(/[^\w\s-]/g, '')
    .replaceAll(' ', '-');
const haritaBagi = (no, ad) => {
  const baslik = `${no} ${ad}`;
  const harita = haritalar.find(({ metin }) => metin.includes(`\n### ${baslik}\n`));
  if (!harita) throw new Error(`“### ${baslik}” başlığı docs/yol-haritalari içinde yok.`);
  return `[Yol haritası](docs/yol-haritalari/${harita.dosya}#${capa(baslik)})`;
};

const say = (d) => projeler.filter((p) => p[2] === d).length;
const satir = ([no, ad, durum, yer, not]) =>
  `| ${no} | ${ad} | ${{ girdi: 'Girdi', birlesti: 'Birleşti', disarida: 'Dışarıda' }[durum]} | ${durum === 'disarida' ? haritaBagi(no, ad) : yerAdi(yer)} | ${not} |`;

writeFileSync(
  new URL('../PROJE-LISTESI.md', import.meta.url),
  `# 100 mini proje: hangisi Ajanda'ya girdi

- **Girdi (${say('girdi')}):** kendi başına bir özellik.
- **Birleşti (${say('birlesti')}):** başka bir özelliğin içinde yaşıyor ya da listedeki bir benzeriyle aynı iş.
- **Dışarıda (${say('disarida')}):** nedeni yanında, nasıl yapılacağı yol haritasında yazıyor.

Seçim ölçütü: evden çalışan tek bir kişinin gün içinde gerçekten kullanacağı, sunucu ve anahtar olmadan çalışan işler. PDF'te sağ kenarda kesilen adlar anlamına göre tamamlandı.

| No | Proje | Durum | Yeri | Not |
| ---: | --- | --- | --- | --- |
${projeler.map(satir).join('\n')}
`,
);

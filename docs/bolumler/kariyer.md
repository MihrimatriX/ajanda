# Kariyer

Kullanıcı iş başvurularını bir panoda izler, CV'sini tek yerde yazar ve aynı bilgiden A4 CV ile kartvizit
çıkarır. Fotoğrafını kırpar, imzasını çizer, ilanla CV'sini kelime kelime karşılaştırır, şirkete yazacağı iletiyi
hazırlar. Hiçbir adımda dosya cihazdan çıkmaz. Tek dış istek, kullanıcı açarsa, GitHub aramasıdır.

Adresler: `/kariyer`, `/kariyer/basvuru/:applicationId`, `/kariyer/cv`, `/kariyer/fotograf`,
`/kariyer/kartvizit`, `/kariyer/imza`, `/kariyer/github`.

## Karşıladığı mini projeler

| No  | Listedeki adı                   | Durum    | Buradaki karşılığı                           |
| --- | ------------------------------- | -------- | -------------------------------------------- |
| 2   | Basic Background Generator      | Birleşti | Kartvizitin desen ve renk seçimi             |
| 3   | Basic Contact Form              | Birleşti | Başvurudaki "Şirkete yaz" penceresi          |
| 28  | GitHub Profile Finder           | Girdi    | Profil bulma, seçilen depoları CV'ye alma    |
| 29  | Image Filter App                | Birleşti | Fotoğrafın renk ayarları ve hazır görünümler |
| 59  | QR Code Generator               | Girdi    | Kartvizitin karekodu                         |
| 61  | Image Cropper Tool              | Girdi    | Fotoğraf kırpma                              |
| 64  | Virtual Business Card           | Girdi    | Kartvizit                                    |
| 65  | Interactive Resume Builder      | Girdi    | CV ve A4 çıktısı                             |
| 78  | Job Application Tracker         | Girdi    | Başvuru panosu                               |
| 80  | AI-Based Resume Analyzer        | Birleşti | İlan ile CV'nin kelime karşılaştırması       |
| 84  | Digital Business Card Generator | Birleşti | 64 ile tek özellik                           |
| 98  | Digital Signature Generator     | Girdi    | İmza çizimi                                  |

## Dosyalar

| Dosya                                                                                                                        | İşi                                                                                 |
| ---------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| [applications.ts](../../src/features/career/applications.ts)                                                                 | Başvuruların veri katmanı, aşama ve sıra kuralları                                  |
| [board-page.tsx](../../src/features/career/board-page.tsx)                                                                   | Pano ve yeni başvuru penceresi                                                      |
| [application-page.tsx](../../src/features/career/application-page.tsx)                                                       | Tek başvuru: alanlar, ilan metni, mülakat destesi                                   |
| [keywords.ts](../../src/features/career/keywords.ts), [keyword-match.tsx](../../src/features/career/keyword-match.tsx)       | Kelime eşleştirme hesabı ve görünümü                                                |
| [cv-page.tsx](../../src/features/career/cv-page.tsx)                                                                         | CV formu, önizleme ve yazdırma                                                      |
| [cv-sheet.tsx](../../src/features/career/cv-sheet.tsx), [cv-sheet.module.css](../../src/features/career/cv-sheet.module.css) | A4 kâğıdın içeriği ve ölçüleri                                                      |
| [photo.ts](../../src/features/career/photo.ts), [photo-page.tsx](../../src/features/career/photo-page.tsx)                   | Kırpma ve piksel hesapları, düzenleyici                                             |
| [card-face.ts](../../src/features/career/card-face.ts), [card-faces.tsx](../../src/features/career/card-faces.tsx)           | Kart ölçüsü, renkler, yazı hesapları ve iki yüzün SVG'si                            |
| [card-export.ts](../../src/features/career/card-export.ts)                                                                   | Yazı tipini SVG'ye gömer                                                            |
| [business-card-page.tsx](../../src/features/career/business-card-page.tsx)                                                   | Kart tasarımı, karekod ve indirme                                                   |
| [qr.ts](../../src/features/career/qr.ts), [contact.ts](../../src/features/career/contact.ts)                                 | Karekod çizimi, vCard metni                                                         |
| [signature-page.tsx](../../src/features/career/signature-page.tsx)                                                           | İmza; çizim alanı [ink-editor.tsx](../../src/features/ink/ink-editor.tsx) ile ortak |
| [mail.ts](../../src/features/career/mail.ts), [mail-dialog.tsx](../../src/features/career/mail-dialog.tsx)                   | İletinin metinleri, `mailto:` adresi ve penceresi                                   |
| [github.ts](../../src/features/career/github.ts), [github-page.tsx](../../src/features/career/github-page.tsx)               | GitHub'dan herkese açık profil ve depolar, CV'ye ekleme                             |
| [career-layout.tsx](../../src/features/career/career-layout.tsx)                                                             | Ortak başlık ve sekmeler                                                            |

Hesapların testleri [career.test.ts](../../src/features/career/career.test.ts), akışların testleri
[career.test.tsx](../../src/test/flows/career.test.tsx) dosyasındadır.

## Veri akışı

Başvurular `applications` tablosundadır; `useApplications` ve `useApplication` ile okunur. CV, kart
tasarımı, imza ve fotoğraf tek kopya belgelerdir: `documents` tablosunda `cv`, `businessCard`,
`signature` ve `photo` anahtarlarıyla durur, `useStoredDocument` ile okunur.

Kaydet düğmesi yoktur, alanlar yazıldıkça kaydedilir. Belge değişiklikleri işlemin içinde okunan son
hâle uygulanır, hızlı yazarken önceki değişiklik kaybolmaz:

```ts
const change = (next: (cv: Cv) => Cv) => updateDocument('cv', next);
const set = (part: Partial<Cv>) => void change((cv) => ({ ...cv, ...part }));
```

Kartvizit ad ve iletişimi CV'den okur, ikinci bir kopya tutmaz. Görüşme günü yazılan başvuru, Bugün
sayfasındaki geri sayımda da görünür ([countdowns.tsx](../../src/features/today/countdowns.tsx)).

## Başvuru panosu ve ilan

Beş aşama vardır: Başvuracağım, Başvurdum, Görüşme, Teklif, Kapandı. Kart sürüklenir ya da menüsünden
taşınır; menü, sürükleyemeyenler için eş değer yoldur. Başvuru günü boşsa kart Başvurdum, Görüşme ya da
Teklif'e geçtiğinde bugün yazılır (`moveTo`). Sürükleme bitince `saveBoard` bütün panonun sırasını yazar.

Başvuru sayfasında ilanın metni saklanır ve `matchKeywords` ile CV'de aranır:

1. Metin kelimelere bölünür. “C#”, “.NET” ve “CI/CD” tek kelimedir; kesme işaretinden sonraki ek atılır.
2. Harfler sadeleştirilir. Bağlaçlar, ilan kalıpları (`stopWords`) ve çekimli fiiller (`verbForm`) elenir.
3. Aynı kökten kelimeler tek satırda toplanır, en kısa hâli gösterilir.
4. En çok geçen 24 kelimenin her biri için CV'de aynı kökten bir kelime var mı bakılır.

```ts
return short.length >= 4 && long.startsWith(short) && suffixes.test(long.slice(short.length));
```

`suffixes`, kelimenin sonuna gelebilen Türkçe ve birkaç İngilizce ekin düzenli ifadesidir: “proje” ile
“projelerinde” aynı köktendir, “Java” ile “JavaScript” değildir. Üç harften kısa adlardan yalnız işaretli
olanlar (“C#”) ile bilinenler (`shortNames`: Go, Qt, UX…) sayılır.

Sonuç bir puan değildir. Ekran yalnız geçen ve geçmeyen kelimeleri ayırır.

## Şirkete yaz

Başvuru sayfasındaki "İletiyi hazırla" bir pencere açar: Kime, Konu, İleti. Metinler başvurunun aşamasına göre
hazır gelir ve değiştirilebilir. "E-posta programında aç" adresi başvuruya kaydeder (`email` alanı) ve `mailto:`
bağlantısını açar; "Kopyala" metni panoya alır.

İletiyi uygulama göndermez, çünkü göndermek sunucu ister. Artısı: ileti kullanıcının kendi adresinden gider ve
gönderilenlerde kalır. Eksisi: cihazda e-posta programı kurulu değilse bağlantı hiçbir şey açmaz ve tarayıcı bunu
bildirmez; "Kopyala" bu yüzden yanındadır. `mailto:` adresi uzadıkça bazı programlar metni kestiği için ileti 1.200
karakterle sınırlıdır.

## GitHub

Servis kapalı başlar ([nasıl çalıştığı](../mimari.md#dışarıdan-veri)). Kullanıcı adı, "@ad" ya da profil adresi
yazılabilir. Oturum açılmaz ve anahtar yoktur: gizli depolar gelmez, GitHub aynı adresten saatte 60 isteğe izin verir.
Bir arama iki istektir, yanıt bir saat saklanır.

Seçilen depolar CV'nin Deneyim bölümüne tek kayıt olarak yazılır ve geri alınabilir. Yazılan, düzenlenebilir sıradan
bir deneyim satırıdır; GitHub'da sonradan değişen depo CV'yi değiştirmez. Koşullar:
[GitHub REST sınırları](https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api), 28 Aralık
2026'da okundu.

## CV ve A4 yazdırma

Form ve kâğıt aynı belgeden çizilir. Kâğıdın bütün ölçüleri `--mm` birimindedir:

```css
--mm: calc(100cqi / 210);
```

`100cqi`, kâğıdın ekrandaki genişliğidir; 210'a bölününce bir milimetrenin ekrandaki karşılığı çıkar.
Önizleme daralınca yazı da aynı oranda küçülür. Yazdırırken `--mm` gerçek `1mm` olur, sayfanın geri kalanı
gizlenir ve `@page cv` kenarı sıfırlanır; sayfanın adı olduğu için kural yalnız bu kâğıda uyar. CV ikinci
sayfaya taşarsa `box-decoration-break: clone` iç boşluğu orada da verir. PDF, tarayıcının yazdırma penceresinden kaydedilir.

## Fotoğraf

Kırpma üç sayıyla saklanır: yakınlık ve boşta kalan payın yatay ile dikey oranı. Dikdörtgen bu yüzden
fotoğrafın dışına taşamaz:

```ts
const width = Math.min(image.width, image.height * ratio) / zoom;
const height = width / ratio;
return { x: (image.width - width) * x, y: (image.height - height) * y, width, height };
```

Aydınlık, karşıtlık, renk ve sıcaklık `adjust` ile piksellere uygulanır; her çizim açılan fotoğraftan
baştan yapılır. “CV'de kullan” en çok 600 piksel genişliğinde bir JPEG'i data URL olarak kaydeder. “JPEG
indir” en çok 2000 piksel genişliğinde dosya verir. Kırpılan alan daha küçükse büyütülmez.

## Kartvizit, karekod ve imza

Kartın iki yüzü 85 × 55 birimlik SVG'dir ve bir birim bir milimetredir. İndirirken yazı tipi dosyaya
gömülür; PNG 1700 × 1100 pikseldir. Yazı rengi, seçilen renklerin en kötüsünde daha okunur olan beyaz ya
da koyudur; karşıtlık 4,5'in altında kalırsa ekran uyarır. Uzun yazı satır kırmaz, küçülür (`fitSize`).

Karekod rehber kaydı (vCard 3.0), web sitesi ya da serbest metin taşır. Çizimde yan yana kareler tek
şerittir, tek başına inen karekodun çevresinde dört karelik boşluk vardır. İmza vektör saklanır; PNG ve
SVG saydam zeminle iner, istenirse CV'nin altına konur. Bu çizim e-imza yerine geçmez.

## Önemli kararlar

- **Tarayıcının yazdırma penceresi.** Alternatifi PDF üreten bir kütüphane. Artısı: ek kod yok, yazı
  seçilebilir, önizleme ile çıktı aynı bileşen. Eksisi: kâğıt boyu ve kenar ayarı tarayıcıda değişebilir,
  dosya adı sayfa başlığından gelir.
- **Kelime sayımı.** Alternatifi bir yapay zekâ servisi. Artısı: ilan ve CV cihazdan çıkmaz, sonuç hep
  aynıdır. Eksisi: eş anlamlıları bilmez, listesi elle büyür.
- **Kart için SVG.** Alternatifi HTML'in resmini çıkarmak. Artısı: her boyda keskin, kütüphane yok. Eksisi:
  satır kırma yok, yazının genişliği tahmin edilir.
- **Kırpma ve renk elle yazıldı.** Alternatifi kırpma kütüphanesi ve Canvas `filter`. Artısı: aynı sonuç
  her tarayıcıda çıkar. Eksisi: piksel döngüsü ana iş parçacığında çalışır; önizleme bu yüzden 640 piksel.
- **Fotoğraf data URL olarak durur.** Alternatifi Blob. Artısı: JSON yedeğe olduğu gibi girer. Eksisi:
  yaklaşık üçte bir büyük yer tutar.

## Bilinen sınırlar

- `box-decoration-break` desteklemeyen tarayıcıda ikinci sayfa kâğıdın üst kenarından başlar.
- Kelime eşleştirme sözlükle değil ek listesiyle çalışır; ünlüsü düşen ya da yumuşayan kökler
  (“kitap”, “kitabı”) ayrı sayılır. “React/Next.js” gibi bitişik yazımlar tek kelimedir.
- Kartvizitte taşma payı (bleed) yoktur ve SVG'deki yazılar yola çevrilmez. Karekodun içerik seçimi saklanmaz.
- Fotoğraf yeniden kırpılacaksa özgün dosya bir daha seçilir.
- GitHub'dan en son güncellenen 100 depo gelir, gerisi listelenmez. Testler sahte yanıtladır; canlı servis 29 Aralık 2026'da bir kez denendi.

## Nasıl genişletilir

**Yeni aşama:** `schema.ts`teki `stages` dizisine ekle; sütun sırası buradan gelir. `applications.ts`te
`stageNames` ve `groupByStage`, `board-page.module.css`te sütun sayısı (`repeat(5, ...)`) değişir. Aşama
başvurulmamış sayılıyorsa `moveTo` koşuluna da ekle.

**CV'ye yeni bölüm:** `cvSchema`ya alanı ekle ve eski yedekler de açılsın diye varsayılan değer ver,
`emptyDocuments.cv`ye boş hâlini yaz. Kayıtlı CV okunurken şemadan geçmez; alan eski kayıtta `undefined`
gelmesin diye `db.ts`te yeni bir `version` ile doldur. `cv-page.tsx`te alanını, `cv-sheet.tsx`te bir
`Block` olarak görünümünü koy. İlanla karşılaştırılacaksa `cvText`e de ekle.

**Yeni kart deseni:** `businessCardSchema`daki `pattern` listesine, `card-face.ts`teki `patterns` dizisine
ve `card-faces.tsx`teki `Background`a ekle. İki renk kullanıyorsa `textOn` ikisini de hesaba katar.

**Kelime listesini iyileştirmek:** Sık çıkan gereksiz kelimeleri `stopWords`e ekle, beklenen sonucu
`career.test.ts`te bir örnekle sabitle.

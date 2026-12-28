# Tasarım sistemi

Görünümün fikri basılı bir ajandadır. Ekranın zemini **kapak** rengindedir, içerik kapağın üstündeki
beyaz **kâğıtta** durur. Bölümler kâğıdın sol kenarından çıkan **dizin sekmeleridir**; açık olan
sekme kâğıtla aynı renkte olduğu için ona yapışık görünür. 52rem ve altında sekmelerin yerini alt
çubuk alır: ilk dört bölüm doğrudan, kalanlar "Diğer" altında.

Baskı iki renktir: mürekkep ve kapak rengi. Büyük rakamlar (gün, sayaç, toplamlar) takvim yaprağındaki
gibi dar yazılır; bunu `base.css` içindeki `.numeral` sınıfı, Archivo'nun genişlik ekseniyle
(`font-stretch: 62%`) yapar.

Kırmızı üçüncü renk değil, uyarıdır. Kullanıldığı yerler: takvimdeki pazar, geciken görev, bütçe
aşımı ve eksiye düşen kalan, eski kur, sınavda yanlış şık, alan hataları ve silme düğmeleri.

Kabuk [layout.module.css](../src/app/layout.module.css), değişkenler
[tokens.css](../src/styles/tokens.css), sıfırlamalar ve ortak sınıflar
[base.css](../src/styles/base.css) içindedir.

## Değişkenler

| Değişken                                                  | Rolü                                                                              |
| --------------------------------------------------------- | --------------------------------------------------------------------------------- |
| `--cover`                                                 | Kullanıcının seçtiği kapak. Ötekilerin çoğu bundan türer; bileşende az kullanılır |
| `--desk`, `--desk-tab`, `--on-desk`                       | Zemin, zemindeki sekme ve düğmeler, bunların üstündeki yazı                       |
| `--paper`, `--paper-sunk`                                 | Kâğıt; üzerine gelinen ya da geri planda kalan yüzey                              |
| `--line`, `--line-strong`                                 | Ayırıcı çizgi; alan ve düğme çerçevesi                                            |
| `--ink`, `--ink-soft`                                     | Ana yazı; ikincil yazı                                                            |
| `--accent`, `--on-accent`, `--accent-soft`                | Asıl iş ve seçili durum; üstündeki yazı; açık zemini                              |
| `--red`, `--red-soft`                                     | Yukarıdaki uyarılar; açık zemini                                                  |
| `--chart-1`, `--chart-2`                                  | İki dizili grafikler. Kapaktan bağımsızdır                                        |
| `--font`, `--text-s`, `--text-m`, `--text-l`, `--text-xl` | Yazı ailesi ve dört basamaklı boy                                                 |
| `--s1` … `--s7`                                           | Boşluklar, 0,25rem'den 3rem'e                                                     |
| `--radius`, `--radius-l`, `--lift`, `--ease`              | Köşe, yükselen yüzeyin gölgesi, hareket eğrisi                                    |
| `--control`                                               | Düğme ve alan yüksekliği: 2,5rem, dokunmatikte 2,75rem                            |

Bileşenler renk kodu yazmaz. Dışarıda kalan sabit renkler temadan bağımsız olması gerekenlerdir: CV
kâğıdı, çizim zemini ve mürekkepleri, kartvizit, üst çubuktaki beyaz "Ekle" düğmesi.

## Açık ve koyu tema

Koyu tema ayrı bir değişken bloğu değildir. Her renk iki değerini aynı satırda taşır:

```css
--accent: light-dark(var(--cover), color-mix(in oklab, var(--cover) 38%, white));
```

`light-dark()` hangisini alacağını `color-scheme`den okur. Ayarlar'daki seçim `data-theme` özelliğine
yazılır, o da `color-scheme`i sabitler; seçim yoksa cihazın tercihi geçerlidir. Artısı, bir rengin iki
hâlinin yan yana durması ve kaydırma çubuğu ile yerel alanların da temaya uyması. Eksisi, yeni bir
tarayıcı istemesi ve üçüncü bir temaya yer bırakmamasıdır.

Tercihler [preferences.ts](../src/lib/preferences.ts) ile `localStorage`da durur ve `index.html`
içindeki küçük betikle ilk boyamadan önce uygulanır; sayfa bir an yanlış renkte görünmez.

### Kapak renginden okunur renk

Kapak açık temada hem zemindir (üstünde beyaz yazı) hem vurgudur (beyaz kâğıt üstünde yazı). İki durumda
da karşıtlık beyazla ölçülür, yani tek denetim yeter. Kullanıcı kendi rengini seçince
[color.ts](../src/lib/color.ts) içindeki `readableOn` rengi, beyazla karşıtlığı `COVER_CONTRAST`a (6,3)
varana kadar %4'lük adımlarla siyaha yaklaştırır; kaydedilen bu renktir. Sınır WCAG'nin 4,5'inden
yüksektir, çünkü sekmeler kapaktan %14 daha açıktır ve onların yazısı da 4,5'i geçmelidir. Hazır altı
kapağın bu sınırı geçtiğini `color.test.ts` sınar. Koyu temada vurgu, kapağın beyazla karışımıdır.

## Ortak bileşenler

Hepsi [src/ui](../src/ui) içindedir ve hiçbir bölümü tanımaz.

| Bileşen                                                                     | Ne zaman, hangi kuralla                                                                                                                                                                                                 |
| --------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Button, ButtonLink, IconButton](../src/ui/button.tsx)                      | İş `Button`, adres değişimi `ButtonLink`. Ekranda tek `primary` hedeflenir, silen düğme `danger`dır. Yalnız simgeli düğmede `label` zorunludur                                                                          |
| [TextField, TextArea, SelectField, ColorField](../src/ui/field.tsx)         | Etiketsiz alan yoktur; yer darsa `hideLabel` etiketi ekran okuyucuya bırakır. Hata ve ipucu `aria-describedby` ile bağlanır                                                                                             |
| [Segmented, Checkbox](../src/ui/field.tsx)                                  | Birkaç kısa seçenekten biri `Segmented`, uzun liste `SelectField`. `Segmented` yerel radyodur, ok tuşlarıyla gezilir                                                                                                    |
| [Form](../src/ui/form.tsx)                                                  | `useFormAction` ile çalışan her formun kabuğu. Gönderim geçmezse odağı ilk hatalı alana götürür                                                                                                                         |
| [DayField](../src/ui/day-field.tsx)                                         | Formsuz, kendiliğinden kaydeden tarih alanı. Yarım yazılmış tarih kayıtlı günü silmez                                                                                                                                   |
| [Dialog, ConfirmDialog](../src/ui/dialog.tsx)                               | `open` özelliği yok; üst bileşen koşullu çizer. `ConfirmDialog` yalnız bütün kayıtları etkileyen işlerde; tek kayıt sormadan silinir, "Geri al" çıkar                                                                   |
| [Disclosure](../src/ui/disclosure.tsx)                                      | Düğmenin altında açılan kısa eylem listesi. ARIA menüsü değildir, Tab ile gezilir. Seçimde çağrılan `close` paneli kapatır, odağı düğmeye verir                                                                         |
| [Slider](../src/ui/slider.tsx)                                              | Yaklaşık değerler. `format` hem ekrana hem `aria-valuetext`e gider                                                                                                                                                      |
| [SortableLists, SortableColumn, SortableItem](../src/ui/sortable-lists.tsx) | Bir ya da birkaç liste arasında sıralama. `handle` tutamağa yayılır (`{...handle}`); satırda sürüklemesiz bir yol da bulunmalıdır                                                                                       |
| [Toaster](../src/ui/toaster.tsx) ve [toast](../src/ui/toast.ts)             | Kısa bilgi, 4 saniye; geri alma verilirse 10 saniye. Tek bildirim gösterilir. Hata bildirimle değil, olduğu yerde yazıyla verilir                                                                                       |
| [Page, TabbedPage, BackLink, Section, Empty, Loading](../src/ui/page.tsx)   | Her sayfa `Page` ile başlar (`h1` ve sekme başlığı); alt sekmeli bölüm `TabbedPage` kullanır. Kuralları [aşağıda](#sayfa-başlığı-ve-genişlik). `Section` adını `h2`sinden alır. `Empty` boşluğu değil ilk adımı anlatır |
| [Columns, DataTable](../src/ui/charts/columns.tsx)                          | Zaman içindeki değişim. Görünmez bir sürgü sayesinde fare, parmak ve ok tuşları aynı ipucunu açar; altında tablosu vardır                                                                                               |
| [Scrubber, Tooltip](../src/ui/charts/scrubber.tsx)                          | Grafiğin üstündeki görünmez sürgü ve ipucu. Kabı `position: relative` olmalıdır. Sütun grafik, hava eğrisi ve ilerleme grafiği aynısını kullanır                                                                        |
| [Bars](../src/ui/charts/bars.tsx)                                           | Adları olan az sayıda değer. Değer yanında yazdığı için ipucu yoktur; sınır çentikle, aşım kırmızıyla ve yazıyla gösterilir                                                                                             |

## Sayfa başlığı ve genişlik

- **Geri bağlantısı** hep başlığın üstünde, soldadır: `Page`e `back` verilir. Alt sekmeli bölümlerin ayrıntı sayfaları
  (tek başvuru, tarif, antrenman) `BackLink`i kendi satırlarının başına koyar. `actions` içine geri bağlantısı konmaz.
- **Ekleme düğmesi** sağdadır; sayfanın asıl işiyse `primary` olur.
- **Genişlik.** Listeler ve panolar kâğıdın tamamını kullanır (`full`). Tek işi olan sayfa ortada ve dar durur: `narrow`
  (46rem) okuma, soru ve tek sütunluk sayfa, `medium` (60rem) tahtası ya da klavyesi olan oyun içindir. Genişliği sayfanın
  kendi stil dosyası değil bu özellik verir.
- **Alt sekmeler.** Şerit telefonda ekranın kenarına kadar uzanır, kesik görünen sekme yana kaydığını söyler; açık sekme
  kendiliğinden ortaya gelir. Adres hiçbir sekmeye uymuyorsa ilk sekme seçili görünür. Tarayıcı sekmesinde alt sayfanın adı
  da yazar: "Birikim · Para · Ajanda".
- **Fişler.** Açılıp gidilen kayıtlar (deste, tarif, oyun) `base.css`teki `.tiles` ve `.tile` ile çizilir. Fişin her yeri
  basılır ama içinde tek bağlantı vardır.

Kabuktaki sekmeler dört kümedir ([nav.ts](../src/app/nav.ts), `sectionGroups`): her gün açılanlar, konu defterleri, geriye
bakış ve ara, uygulamanın kendisi. Telefonda açık bölüm "Diğer"in altındaysa "Diğer" seçili görünür.

## Yerleşim: tek sütunda neden `minmax(0, 1fr)`

Izgarada sütun yazılmadığında ya da `1fr` yazıldığında sütunun alt sınırı `auto`dur: içindeki en geniş
bölünmez öğeden (sarılmayan düğme, uzun kelime, tablo, yana kayan bölge) dar olamaz. Dar ekranda bu öğe
sütunu, sütun da sayfayı taşırıyordu. `minmax(0, 1fr)` alt sınırı sıfıra çeker; öğe kendi içinde kayar
ya da sarılır. Bu yüzden `.stack` ve sayfa iskeletleri tek sütunlu olsa bile sütununu açıkça yazar.
Aynı sorun `fieldset`te de vardır; `base.css` onu `min-inline-size: 0` ile çözer.

## Dokunma, klavye, odak

- **Dokunma hedefi.** `(pointer: coarse)` altında `--control` 2,75rem (44 piksel), küçük düğme 2,5rem
  olur. Alışkanlık hücreleri dar ekranda 2rem, defterdeki etiketler ve çizim renkleri 1,75rem'dir.
- **Odak halkası.** `:focus-visible` kâğıtta vurgu, kapakta beyaz çizilir. Radyo ve onay kutusu
  gizlendiğinde öğe `opacity: 0` ile yerinde bırakılır; odak ve tıklama ondan gelir.
- **Klavye.** İlk Tab "İçeriğe geç" bağlantısıdır, Ctrl K hesap çubuğunu açar. Sıralamada tutamağa
  boşlukla basılır, ok tuşlarıyla taşınır, Esc vazgeçirir.
- **Dialog'un odağı.** Açılınca ilk yazı alanına gider, yoksa tarayıcının seçtiği "Kapat"ta kalır.
  Kapanınca pencereyi açan düğmeye döner. Bunu `close()` yapar ve pencere hâlâ belgedeyken
  çağrılması gerekir; `useLayoutEffect`in temizliği öğe sökülmeden önce, `useEffect`inki sonra
  çalışır. Seçimin nedeni budur.

## Hareket ve yazdırma

Sayfa geçişi tek bir `<ViewTransition default="sheet">` ile yapılır; kök canlandırılmadığı için
sekmeler yerinde durur, yalnız kâğıt değişir. `prefers-reduced-motion` açıkken bütün süreler 1 ms'ye
iner. `animation: none` seçilmedi: canlandırmaya bağlı davranış (`Loading` yazısının 300 ms gecikmesi)
kaybolurdu.

Yazdırırken kabuk, sayfa başlığı, alt sekmeler ve bildirimler gizlenir, zemin kalkar. A4 sayfa kuralı
yalnız [cv-page.module.css](../src/features/career/cv-page.module.css) içindedir.

## CSS Modules seçimi

| Yol                           | Artısı                                                                                                  | Eksisi                                                                                             |
| ----------------------------- | ------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| **CSS Modules + değişkenler** | Çalışma zamanı yok, yeni CSS (`light-dark`, `:has`, `field-sizing`) olduğu gibi yazılır, adlar çakışmaz | İki dosya arasında gidip gelinir, sınıf adını sen bulursun, kullanılmayan sınıf fark edilmez       |
| Tailwind                      | Hızlı yazılır, ölçek hazır gelir, stil bileşenle birlikte okunur ve silinir                             | Cetvel, takvim yaprağı gibi özel biçimlerde sınıf dizisi uzar, `:has` zincirleri zor okunur        |
| CSS-in-JS                     | Stil özelliklerden (props) hesaplanır, tip denetimi olur                                                | Çalışma zamanı ya da ek derleme adımı ister; değişen değer burada zaten CSS değişkeniyle taşınıyor |

Dinamik değer gerektiğinde `style` ile değişken verilir: `--fill` (sürgü), `--progress` (cetvel).

**Ortak sınıfa modülden dokunmak.** `base.css`teki `.numeral`, `.muted` gibi sınıflar bir modül dosyasında
`:global(.numeral)` diye yazılır. Düz `.numeral` derlemede başka bir ada çevrilir ve kural sessizce boşa düşer; testlerde
adlar çevrilmediği için bu görünmez. [styles.test.ts](../src/test/styles.test.ts) bütün modülleri tarayıp bunu yakalar.

**dnd-kit.** Kullanılan 0.5 sürümü 1.0 öncesidir, arayüzü değişebilir. Bu yüzden projede yalnız
`ui/sortable-lists.tsx` onu içe aktarır; sayfalar kütüphaneyi değil `Lists` tipini ve üç bileşeni bilir.
Kütüphane değişirse iş bu dosyayla sınırlı kalır.

## Bilinen sınırlar

- Karşıtlık, gerçek sürükleme ve görünüm testlerle değil gözle denetlenir; jsdom ekrana çizmez.

## Yeni bileşen kontrol listesi

1. Yerel bir öğe (`button`, `input`, `dialog`, `details`) işi görüyorsa onunla başla.
2. `src/ui` içine yalnız iki bölümün kullandığı ya da hiçbir bölümü bilmeyen parçayı koy.
3. Renk, boşluk ve yazı boyu için değişken kullan; iki temada ve sarı gibi açık bir kapakta bak.
4. Adını kontrol et: her düğmenin ve alanın ekran okuyucudaki adı var mı. Anlamı yalnız renge bırakma.
5. Fareyi bırak; Tab, ok tuşları, Enter ve Esc ile dene, odak nereye gidiyor bak.
6. 320 piksel genişlikte aç. Izgaranın sütunu `minmax(0, 1fr)` mi, uzun kelime taşıyor mu.
7. Dokunma yüksekliğini `--control` ile ver.
8. Yazdırmada görünmesi gerekmiyorsa `@media print` ile gizle.
9. Bileşeni bir sayfada kullan; [routes.test.tsx](../src/test/routes.test.tsx) her sayfayı açıp
   erişilebilirlik kurallarını ve konsol hatalarını denetler.

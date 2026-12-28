# Tasarım sistemi

Görünümün fikri **renkli ayraçlı bir ajandadır**. İçerik beyaz **kâğıtta** durur; kâğıdın sol kenarından her
bölümün kendi renginde bir **ayraç** çıkar. Hangi bölüm açıksa kâğıdın altındaki **masa**, düğmeler, seçili öğeler
ve odak halkası da o renge bürünür: Odak gül, Para yeşil, Mola pembe. Nerede olduğun yazıyı okumadan da anlaşılır.
Açık ayraç kâğıtla aynı renktedir, ona yapışık görünür. 52rem ve altında ayraçların yerini alt çubuk alır: ilk dört
bölüm doğrudan, kalanlar "Diğer" altında.

Sayfanın içinde renk **ayırır**: gelir, gider ve kalan; başvurunun aşamaları; harcama kategorileri; alışkanlıklar;
davulun sesleri. Renk hiçbir yerde tek başına anlam taşımaz, yanında hep yazı vardır. Büyük rakamlar (gün, sayaç,
toplamlar) takvim yaprağındaki gibi dar yazılır; bunu `base.css` içindeki `.numeral` sınıfı, Archivo'nun genişlik
ekseniyle (`font-stretch: 62%`) yapar.

Kırmızı süs değil, uyarıdır. Kullanıldığı yerler: takvimdeki pazar, geciken görev, bütçe aşımı ve eksiye düşen
kalan, eski kur, sınavda yanlış şık, alan hataları ve silme düğmeleri.

Kabuk [layout.module.css](../src/app/layout.module.css), değişkenler
[tokens.css](../src/styles/tokens.css), sıfırlamalar ve ortak sınıflar
[base.css](../src/styles/base.css) içindedir.

## Tonlar

On ton vardır ve her biri iki değerdir. **Canlı** hâl (`--vivid`) yazı taşımayan yerlerdedir: simge kutusu, çubuk,
ayraç. **Derin** hâl (`--deep`) aynı rengin okunan hâlidir: yazı ve üstünde beyaz yazı olan düğme. Tek değer yetmezdi;
beyaz üstünde okunan bir turuncu kahverengiye döner, canlı bir turuncunun üstünde de beyaz yazı okunmaz.

| Ton      | Bölüm   | Ton      | Bölüm           |
| -------- | ------- | -------- | --------------- |
| `violet` | Bugün   | `teal`   | Kariyer         |
| `rose`   | Odak    | `lime`   | Yaşam           |
| `orange` | Defter  | `indigo` | Özet            |
| `green`  | Para    | `pink`   | Mola            |
| `blue`   | Kartlar | `slate`  | Ayarlar, Yardım |

- **Bölümün tonu** [nav.ts](../src/app/nav.ts)tedir. `Layout` onu belgenin köküne `data-tone` olarak yazar; pencere ve
  menüler gövdenin sonunda çizildiği için kök dışında bir yer yetmezdi. `index.html`deki betik aynı eşlemeyle ilk
  boyamayı doğru renkte yapar, ikisinin aynı kaldığını [nav.test.ts](../src/app/nav.test.ts) sınar.
- **Bir parçanın tonu** gerekiyorsa o öğeye `data-tone` verilir (`Section`da `tone`). İçindeki her şey kendiliğinden
  uyar, çünkü türeyen değişkenler (`--accent`, `--accent-soft`...) tonun yazıldığı öğede yeniden hesaplanır.
- **Liste** rengini `.tones` sınıfından alır; çocuklar dokuz tonu sırayla paylaşır.

## Değişkenler

| Değişken                                                   | Rolü                                                                                    |
| ---------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| `--vivid`, `--deep`                                        | Açık tonun canlı ve okunan hâli. Bileşende çoğu zaman aşağıdaki `--accent` ailesi yeter |
| `--desk`                                                   | Masa: kâğıdın arkasındaki zemin, tonun açık bir gölgesi                                 |
| `--paper`, `--paper-sunk`                                  | Kâğıt; üzerine gelinen ya da geri planda kalan yüzey                                    |
| `--line`, `--line-strong`                                  | Ayırıcı çizgi; alan ve düğme çerçevesi                                                  |
| `--ink`, `--ink-soft`                                      | Ana yazı; ikincil yazı                                                                  |
| `--accent`, `--on-accent`, `--accent-soft`, `--accent-mid` | Asıl iş ve seçili durum; üstündeki yazı; açık zemini; o zeminin üzerine gelinmiş hâli   |
| `--red`, `--red-soft`                                      | Yukarıdaki uyarılar; açık zemini                                                        |
| `--chart-1`, `--chart-2`                                   | İki dizili grafikler. Tondan bağımsızdır                                                |
| `--font`, `--text-s`, `--text-m`, `--text-l`, `--text-xl`  | Yazı ailesi ve dört basamaklı boy                                                       |
| `--s1` … `--s7`                                            | Boşluklar, 0,25rem'den 3rem'e                                                           |
| `--radius`, `--radius-l`, `--lift`, `--ease`               | Köşe, yükselen yüzeyin gölgesi, hareket eğrisi                                          |
| `--control`                                                | Düğme ve alan yüksekliği: 2,5rem, dokunmatikte 2,75rem                                  |

Bileşenler renk kodu yazmaz. Dışarıda kalan sabit renkler temadan bağımsız olması gerekenlerdir: CV
kâğıdı, çizim zemini ve mürekkepleri, kartvizit, satranç taşları, oyun kartları.

## Açık ve koyu tema

Koyu tema ayrı bir değişken bloğu değildir. Her renk iki değerini aynı satırda taşır:

```css
--accent: light-dark(var(--deep), color-mix(in oklab, var(--vivid) 62%, white));
```

`light-dark()` hangisini alacağını `color-scheme`den okur. Ayarlar'daki seçim `data-theme` özelliğine
yazılır, o da `color-scheme`i sabitler; seçim yoksa cihazın tercihi geçerlidir. Artısı, bir rengin iki
hâlinin yan yana durması ve kaydırma çubuğu ile yerel alanların da temaya uyması. Eksisi, yeni bir
tarayıcı istemesi ve üçüncü bir temaya yer bırakmamasıdır.

Tercihler [preferences.ts](../src/lib/preferences.ts) ile `localStorage`da durur ve `index.html`
içindeki küçük betikle ilk boyamadan önce uygulanır; sayfa bir an yanlış renkte görünmez.

### Tek renk ve okunurluk

Ayarlar'da "Renkli" yerine tek renk seçilebilir. O zaman köke `--one` ve `--one-deep` yazılır; on tonun hepsi bu ikisine
döner, başka hiçbir kural değişmez. Serbest seçilen renk (sarı, lacivert) olduğu gibi okunmayabilir;
[preferences.ts](../src/lib/preferences.ts) içindeki `toColor`, [color.ts](../src/lib/color.ts)teki `readableOn` ile iki
hâlini ayrı ayrı kaydırır ve sonucu saklar.

Tonların, hazır renklerin ve uçtaki serbest renklerin karşıtlığını `color.test.ts` hesaplar: yazı ve düğmeler iki temada da
en az 4,5:1, çubuklar koyu kâğıtta en az 3:1. Yeni ton eklenince test onu `tokens.css`ten kendisi okur.

## Ortak bileşenler

Hepsi [src/ui](../src/ui) içindedir ve hiçbir bölümü tanımaz. Düğme, pencere, menü, kutu, anahtar ve ilerleme çubuğu
[shadcn/ui](https://ui.shadcn.com)'dan uyarlandı; davranışları [Radix](https://www.radix-ui.com)'ten gelir. shadcn bir paket
değildir: kodu projeye alınır ve burada değiştirilir. Bu yüzden adlar ve özellikler projeninkidir.

| Bileşen                                                                     | Ne zaman, hangi kuralla                                                                                                                                                                                                 |
| --------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Button, ButtonLink, IconButton](../src/ui/button.tsx)                      | İş `Button`, adres değişimi `ButtonLink`. Ekranda tek `primary` hedeflenir, silen düğme `danger`dır. Yalnız simgeli düğmede `label` zorunludur                                                                          |
| [TextField, TextArea, SelectField, ColorField](../src/ui/field.tsx)         | Etiketsiz alan yoktur; yer darsa `hideLabel` etiketi ekran okuyucuya bırakır. Hata ve ipucu `aria-describedby` ile bağlanır                                                                                             |
| [Segmented, Checkbox, CheckBox, Switch](../src/ui/field.tsx)                | Birkaç kısa seçenekten biri `Segmented`, uzun liste `SelectField`. `Checkbox` etiketlidir, `CheckBox` satırın içindeki yalın kutudur. `Switch` hemen geçerli olan açma kapama içindir                                   |
| [Form](../src/ui/form.tsx)                                                  | `useFormAction` ile çalışan her formun kabuğu. Gönderim geçmezse odağı ilk hatalı alana götürür                                                                                                                         |
| [DayField](../src/ui/day-field.tsx)                                         | Formsuz, kendiliğinden kaydeden tarih alanı. Yarım yazılmış tarih kayıtlı günü silmez                                                                                                                                   |
| [Dialog, ConfirmDialog](../src/ui/dialog.tsx)                               | `open` özelliği yok; üst bileşen koşullu çizer. `ConfirmDialog` yalnız bütün kayıtları etkileyen işlerde; tek kayıt sormadan silinir, "Geri al" çıkar                                                                   |
| [Menu, MenuItem, MenuLink](../src/ui/menu.tsx)                              | Düğmenin altında açılan eylemler. Ok tuşları, harfle atlama ve Esc hazırdır. Seçilen iş, odak düğmeye döndükten sonra çalışır; açtığı pencere kapanınca odağın döneceği yer böyle belli olur                            |
| [Slider](../src/ui/slider.tsx)                                              | Yaklaşık değerler. Yerel `<input type="range">`dir; `format` hem ekrana hem `aria-valuetext`e gider                                                                                                                     |
| [Progress](../src/ui/progress.tsx)                                          | Hedefe ne kadar kaldığı. Değer sınırı aşarsa çubuk dolu kalır, sayı yanında yazar                                                                                                                                       |
| [SortableLists, SortableColumn, SortableItem](../src/ui/sortable-lists.tsx) | Bir ya da birkaç liste arasında sıralama. `handle` tutamağa yayılır (`{...handle}`); satırda sürüklemesiz bir yol da bulunmalıdır                                                                                       |
| [Toaster](../src/ui/toaster.tsx) ve [toast](../src/ui/toast.ts)             | Kısa bilgi, 4 saniye; geri alma verilirse 10 saniye. Tek bildirim gösterilir. Hata bildirimle değil, olduğu yerde yazıyla verilir                                                                                       |
| [Page, TabbedPage, BackLink, Section, Empty, Loading](../src/ui/page.tsx)   | Her sayfa `Page` ile başlar (`h1` ve sekme başlığı); alt sekmeli bölüm `TabbedPage` kullanır. Kuralları [aşağıda](#sayfa-başlığı-ve-genişlik). `Section` adını `h2`sinden alır. `Empty` boşluğu değil ilk adımı anlatır |
| [Columns, DataTable](../src/ui/charts/columns.tsx)                          | Zaman içindeki değişim. Görünmez bir sürgü sayesinde fare, parmak ve ok tuşları aynı ipucunu açar; altında tablosu vardır                                                                                               |
| [Scrubber, Tooltip](../src/ui/charts/scrubber.tsx)                          | Grafiğin üstündeki görünmez sürgü ve ipucu. Kabı `position: relative` olmalıdır. Sütun grafik, hava eğrisi ve ilerleme grafiği aynısını kullanır                                                                        |
| [Bars](../src/ui/charts/bars.tsx)                                           | Adları olan az sayıda değer. Her çubuk ayrı tondadır. Değer yanında yazdığı için ipucu yoktur; sınır çentikle, aşım kırmızıyla ve yazıyla gösterilir                                                                    |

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
  basılır ama içinde tek bağlantı vardır. Renkleri `.tones` ya da fişe verilen `data-tone` seçer.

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
- **Odak halkası.** `:focus-visible` bölümün renginde çizilir. Yerel bir radyo gizlendiğinde öğe `opacity: 0` ile
  yerinde bırakılır; odak ve tıklama ondan gelir.
- **Klavye.** İlk Tab "İçeriğe geç" bağlantısıdır, Ctrl K hesap çubuğunu açar. Sıralamada tutamağa
  boşlukla basılır, ok tuşlarıyla taşınır, Esc vazgeçirir.
- **Pencerenin odağı.** Açılınca ilk yazı alanına gider, yoksa "Kapat"ta, onay sorusunda "Vazgeç"te başlar.
  Kapanınca pencereyi açan düğmeye döner. Radix bunu yalnız kendi `Trigger`ıyla yapar; burada pencereyi açan düğme
  sayfanın herhangi bir yerinde olduğu için `dialog.tsx` açanı kendisi hatırlar.
- **Pencerede açık liste.** Seçim listesi açıkken Esc ve dışarı tıklama yalnız listeyi kapatır, pencere ve yazılanlar
  kalır. Radix ikisini de pencereye sayardı; `useOpenListFirst` araya girer.

## Hareket ve yazdırma

Sayfa geçişi tek bir `<ViewTransition default="sheet">` ile yapılır; kök canlandırılmadığı için
sekmeler yerinde durur, yalnız kâğıt değişir. `prefers-reduced-motion` açıkken canlandırmalar 1 ms'ye,
geçişler sıfıra iner. `animation: none` seçilmedi: canlandırmaya bağlı davranış (`Loading` yazısının 300 ms gecikmesi)
kaybolurdu.

Yazdırırken kabuk, sayfa başlığı, alt sekmeler ve bildirimler gizlenir, zemin kalkar. A4 sayfa kuralı
yalnız [cv-page.module.css](../src/features/career/cv-page.module.css) içindedir.

## Tailwind nerede, CSS Modules nerede

| Yer                           | Yol                      | Neden                                                                                                                        |
| ----------------------------- | ------------------------ | ---------------------------------------------------------------------------------------------------------------------------- |
| `src/ui`daki shadcn parçaları | Tailwind 4 ve `cva`      | shadcn'in kodu böyle gelir; güncel örnekle karşılaştırmak ve CLI ile yeni parça almak kolay kalır. Bunlar kısa ve tekdüzedir |
| Sayfalar ve kabuk             | CSS Modules, değişkenler | Cetvel, takvim yaprağı, tahta, davul ızgarası gibi özel biçimlerde sınıf dizisi uzar, `:has` zincirleri zor okunur           |

İkisi aynı değişkenleri kullanır: [tailwind.css](../src/styles/tailwind.css) shadcn'in adlarını (`primary`, `accent`,
`border`) ajandanınkilere bağlar, ikinci bir palet yoktur. Tailwind ve `base.css` katmanların (`@layer`) içindedir, CSS
Modules dışında; bir sayfa ortak bir parçaya sınıf verirse o kazanır. Tailwind yalnız `src/ui`yu tarar (`source(none)`) ve
kendi sıfırlamasını getirmez, onun işini `base.css` yapar.

Artısı, erişilebilir davranışın hazır gelmesi ve elle yazılmış pencere, menü kodunun gitmesidir. Eksisi, iki yazım biçimi ve
açılışta inen 52 kB'lık (sıkıştırılmış) ek koddur.

**Yerel kalanlar.** Seçim listesi ve sürgü Radix değildir. Telefonda sistemin kendi seçicisi açılır, form değerini tarayıcı
taşır. Listenin görünümünü bilen tarayıcıda (`appearance: base-select`) `base.css` ajandanın renklerine boyar, bilmeyende
sistemin listesi kalır.

**shadcn'den yeni parça almak.** `npx shadcn@latest add <ad>` dosyayı `src/ui`ya koyar ([components.json](../components.json)).
Simgeleri `ui/icon.tsx`e çevir, metinleri Türkçeleştir, kullanılmayan çeşitleri sil.

Dinamik değer gerektiğinde `style` ile değişken verilir: `--fill` (sürgü), `--progress` (cetvel).

**Ortak sınıfa modülden dokunmak.** `base.css`teki `.numeral`, `.muted` gibi sınıflar bir modül dosyasında
`:global(.numeral)` diye yazılır. Düz `.numeral` derlemede başka bir ada çevrilir ve kural sessizce boşa düşer; testlerde
adlar çevrilmediği için bu görünmez. [styles.test.ts](../src/test/styles.test.ts) bütün modülleri tarayıp bunu yakalar.

**dnd-kit.** Kullanılan 0.5 sürümü 1.0 öncesidir, arayüzü değişebilir. Bu yüzden projede yalnız
`ui/sortable-lists.tsx` onu içe aktarır; sayfalar kütüphaneyi değil `Lists` tipini ve üç bileşeni bilir.
Kütüphane değişirse iş bu dosyayla sınırlı kalır.

## Bilinen sınırlar

- Gerçek sürükleme ve görünüm testlerle değil gözle denetlenir; jsdom ekrana çizmez. Tonların karşıtlığı hesapla sınanır.

## Yeni bileşen kontrol listesi

1. Yerel bir öğe (`button`, `input`, `details`) işi görüyorsa onunla başla. Pencere, menü, sekme gibi odak yöneten
   bir parça gerekiyorsa shadcn/ui'dakini uyarla.
2. `src/ui` içine yalnız iki bölümün kullandığı ya da hiçbir bölümü bilmeyen parçayı koy.
3. Renk, boşluk ve yazı boyu için değişken kullan; iki temada ve Ayarlar'da sarı gibi açık bir
   tek renkle bak.
4. Adını kontrol et: her düğmenin ve alanın ekran okuyucudaki adı var mı. Anlamı yalnız renge bırakma.
5. Fareyi bırak; Tab, ok tuşları, Enter ve Esc ile dene, odak nereye gidiyor bak.
6. 320 piksel genişlikte aç. Izgaranın sütunu `minmax(0, 1fr)` mi, uzun kelime taşıyor mu.
7. Dokunma yüksekliğini `--control` ile ver.
8. Yazdırmada görünmesi gerekmiyorsa `@media print` ile gizle.
9. Bileşeni bir sayfada kullan; [routes.test.tsx](../src/test/routes.test.tsx) her sayfayı açıp
   erişilebilirlik kurallarını ve konsol hatalarını denetler.

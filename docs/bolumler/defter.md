# Defter

Kullanıcı burada not yazar, çizim yapar, bir PDF'in metnini nota çevirir (`/defter/:noteId?`). Solda
notların listesi, sağda açık not durur; dar ekranda ikisinden biri görünür. Kaydet düğmesi yoktur, her
değişiklik anında cihaza yazılır. Notun içine yazılan `#etiket`, notu o etiketle bulunur yapar.

## Karşıladığı mini projeler

| No  | Özgün ad                   | Durum    | Buradaki karşılığı                   |
| --- | -------------------------- | -------- | ------------------------------------ |
| 35  | Notes Keeping App          | Girdi    | Defterin kendisi                     |
| 48  | Word Counter App           | Birleşti | Notun altında kelime ve okuma süresi |
| 67  | Markdown to HTML Converter | Birleşti | "HTML kopyala"                       |
| 68  | PDF to Text Extractor      | Birleşti | "PDF'ten not"                        |
| 86  | Emoji Keyboard Extension   | Birleşti | Notun içinde emoji seçici            |
| 89  | Virtual Whiteboard         | Birleşti | Çizim notu                           |

Deftere dayanan ama başka yerde duran üç madde daha vardır: Bugün'deki alıntı (40, Random Quote
Generator) `#alıntı` etiketli notlardan gelir; bulut eşitlemesi (71, Notes App with Cloud Sync) yerine
Ayarlar'daki yedek dosyası konmuştur; Kariyer'deki imza (98, Digital Signature Generator) buradaki çizim
bileşenini kullanır.

## Dosyalar

| Dosya                                                                                                              | İşi                                                                 |
| ------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------- |
| [notes.ts](../../src/features/notebook/notes.ts)                                                                   | Veri katmanı: okuma, süzme, etiket sayımı, ekleme, yazma, silme     |
| [notebook-page.tsx](../../src/features/notebook/notebook-page.tsx)                                                 | Sayfa: liste, arama, etiketler, PDF seçme düğmesi                   |
| [note-editor.tsx](../../src/features/notebook/note-editor.tsx)                                                     | Açık not: başlık, yazı ya da çizim, okuma, iğne, silme              |
| [emoji.ts](../../src/features/notebook/emoji.ts), [emoji-picker.tsx](../../src/features/notebook/emoji-picker.tsx) | Emoji listesi, Türkçe adla arama ve pencere                         |
| [markdown.tsx](../../src/features/notebook/markdown.tsx)                                                           | Okuma görünümü, ayrı parça olarak iner                              |
| [convert.ts](../../src/features/notebook/convert.ts)                                                               | Markdown'dan HTML metni, PDF'ten düz metin                          |
| [ink-editor.tsx](../../src/features/ink/ink-editor.tsx)                                                            | Çizim alanı: kalem, silgi, renk, geri al                            |
| [strokes.ts](../../src/features/ink/strokes.ts)                                                                    | Çizginin geometrisi: yol, silgi isabeti, saran kutu, SVG metni      |
| [ink.tsx](../../src/features/ink/ink.tsx)                                                                          | Çizimin yalnız gösterimi: listedeki küçük resim, CV'deki imza       |
| [palette.ts](../../src/features/ink/palette.ts)                                                                    | Dört mürekkep rengi                                                 |
| [notebook.test.ts](../../src/features/notebook/notebook.test.ts)                                                   | Süzme, etiket ve dönüştürücü testleri                               |
| [strokes.test.ts](../../src/features/ink/strokes.test.ts)                                                          | Geometri testleri                                                   |
| [notebook.test.tsx](../../src/test/flows/notebook.test.tsx)                                                        | Ekrandan yazma, okuma, HTML kopyalama, PDF'ten not, silip geri alma |

Kelime sayımı, etiket çıkarma ve arama [lib/text.ts](../../src/lib/text.ts) içindedir.

## Veri akışı

Yazı ve çizim aynı `notes` tablosundadır; `kind` alanı ayırır. Dizinler `id`, `updatedAt` ve `*tags`tir.

1. `useNotes` bütün notları son düzenlenene göre okuyan canlı sorgudur. Arama ve etiket süzmesi
   (`filterNotes`) bellekte yapılır, süzgeç adrestedir (`?ara=`, `?etiket=`). Adres `flushSync` ile
   hemen güncellenir; geç kalsaydı React kutuyu eski değerine döndürür, imleç sona atlardı.
2. Her tuş `updateNote`u çağırır. Gövde değiştiyse etiketler de aynı yazmada yeniden çıkarılır:

```ts
export const updateNote = (id: string, change: NoteChange) =>
  db.notes.update(id, {
    ...change,
    ...(change.body !== undefined && { tags: extractTags(change.body) }),
    updatedAt: Date.now(),
  });
```

3. Yazma canlı sorguyu tetikler; listedeki özet, etiket sayıları ve kelime sayısı oradan yenilenir.
   Yazı alanının kendisi yenilenmez, aşağıda anlatılıyor.
4. Çizimde süren hareket bileşende durur, parmak kalkınca bütün çizgi dizisi tek seferde yazılır.
5. `deleteNote` sormadan siler ve bildirimde "Geri al" verir; geri alma kaydı aynı kimlikle geri koyar.

İğnelemek düzenlemek sayılmaz, `updatedAt` değişmez.

## Önemli kararlar

### Yazı alanı React'e bağlı değil

Başlık ve gövde `value` ile değil `defaultValue` ile çizilir, not değişince düzenleyici `key` ile baştan
kurulur.

- Alternatif: canlı sorgudan gelen metni `value`ya bağlamak ya da arada bir `useState` tutup gecikmeli
  yazmak.
- Artı: metin veritabanından gecikmeli döndüğünde imleç sona atlamaz. Biriktirilen yazma olmadığı için
  sekme aniden kapanırsa en çok son tuş kaybolabilir.
- Eksi: aynı not başka sekmede değişirse açık alan bunu göstermez, son yazan kazanır.

### Yaz ve Oku arasında `<Activity>`

"Oku"ya geçince yazı alanı sökülmez, `<Activity mode="hidden">` ile gizlenir. Geri dönünce imleç ve
tarayıcının geri al geçmişi yerindedir. Koşullu çizim daha kısa olurdu, ama alan her seferinde baştan
kurulurdu.

### Markdown iki ayrı yoldan çevrilir

Okuma görünümü `react-markdown` ile React öğesi çizer, "HTML kopyala" aynı ailenin `unified` zinciriyle
metin üretir.

- Alternatif: tek yolla HTML üretip `dangerouslySetInnerHTML` ile göstermek.
- Artı: ekrana ham HTML hiç girmez. Okurken başlıklar bir basamak iner (sayfanın `h1`i Defter'dir),
  kopyalananda yazıldığı gibi kalır.
- Eksi: yeni bir Markdown eklentisi iki dosyaya da eklenmelidir.

Bu kütüphaneler ve pdf.js `import()` ile ilk kullanımda iner; Defter'i açmak onları beklemez.

### Emoji seçici eklenti değil, notun parçası

Listedeki proje bir tarayıcı eklentisiydi. Burada yazı notunun üstünde bir düğmedir: Türkçe adla aranır, seçilen
emoji imlecin yerine girer.

- Alternatif: ayrı bir eklenti. Her sitede çalışırdı ama mağazaya yüklemek ve ikinci bir kod tabanı isterdi.
- Artı: kurulum yok. Telefonda zaten klavyenin kendi emojileri vardır, asıl kazanç bilgisayardadır.
- Eksi: yalnız Defter'de çalışır.

### PDF cihazda okunur

`pdfjs-dist` dosyayı tarayıcıda, kendi işçisinde (web worker) çözer; dosya hiçbir yere gönderilmez. İşçi
dosyası derlemeye katılır, dış bir adresten çekilmez. pdf.js satırları verir, paragrafı vermez; bu
yüzden satır sonları olduğu gibi kalır, yalnız tireyle bölünmüş kelimeler birleştirilir.

### Çizim piksel değil çizgidir

Her çizgi rengi, kalınlığı ve `[x0, y0, x1, y1, …]` noktalarıyla saklanır, SVG olarak çizilir. Notun
kâğıdı 1200 x 800 birimdir, ekranda sığdığı kadar küçülür.

- Alternatif: `<canvas>` ve kaydedilmiş bir resim.
- Artı: her boyda keskin kalır, geri alınabilir, küçük resim ve PNG aynı veriden çıkar, kayıt JSON
  yedeğine doğrudan girer. Silgi çizgiyi bütün hâlde kaldırır.
- Eksi: çizginin bir parçası silinemez; çok çizgili bir çizimde öğe sayısı ve kayıt büyür.

Noktalar düz çizgiyle birleştirilmez. Her nokta karesel Bézier'nin denetim noktası olur, eğri komşu iki
noktanın ortasından geçer; ardışık parçalar aynı teğetle birleştiği için köşe görünmez.

### Etiket ayrı bir alan değildir

Etiket metnin içinden çıkar; ayrıca girilecek, unutulacak bir kutu yoktur. Kayda yine de yazılır, çünkü
`*tags` dizini Bugün'deki alıntının bütün notları okumadan bulunmasını sağlar. Çizim notunun gövdesi
olmadığı için etiketi de olmaz.

## Bilinen sınırlar

- Notlara resim eklenemez, taranmış PDF'ten metin çıkmaz (karakter tanıma yoktur).
- PDF'te satır sonuna denk gelen gerçek tire de bölünmüş kelime sanılıp silinir.
- Çizimde geri alma geçmişi nottan çıkınca kaybolur, çizimin kendisi kalır. Çizim klavyeyle yapılamaz.
- Silgi yalnız imlecin son bildirilen yerine bakar; çok hızlı çekilirse aradaki ince çizgileri atlar.
- Okuma görünümünde üçüncü ve dördüncü düzey başlık aynı görünür (`h4`).
- Arama bütün notları bellekte tarar.
- Emoji imlecin yerine `setRangeText` ile girer; tarayıcı bunu geri al geçmişine yazmayabilir, Ctrl Z o adımı atlar.

## Nasıl genişletilir

Yeni bir not türü (örneğin yapılacaklar listesi):

1. [schema.ts](../../src/db/schema.ts) içinde `noteSchema.kind`e türü ekle. Yeni alan gerekiyorsa
   `.default(...)` ver, yoksa eski yedekler geri yüklenemez; [db.ts](../../src/db/db.ts) içinde yeni bir
   `version(n)` ile eski kayıtları doldur.
2. `createNote` ilk değeri yazsın, `NoteChange` yeni alanı tanısın.
3. `NoteEditor`da ve listedeki `NoteLink`te türün görünümünü ekle.
4. Sayfanın üst düğmelerine `create('…')` çağıran birini koy, akış testini yaz.

Yeni bir Markdown özelliği (örneğin kod renklendirme): eklentiyi hem `markdown.tsx`teki
`remarkPlugins`e hem `convert.ts`teki zincire ver; ilki ekranı, ikincisi kopyalanan HTML'i değiştirir.

Yeni bir mürekkep: `palette.ts`e satır eklemek yeter, imza ekranında da görünür. Beyaz kâğıtta okunan
bir renk seç. Yeni bir kalem kalınlığı `ink-editor.tsx`teki `widths` listesindedir.

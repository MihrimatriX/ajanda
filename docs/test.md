# Testler ve denetim

`npm run check` tipleri, lint'i, biçimi, testleri ve derlemeyi sırayla çalıştırır. Göndermeden önce bu
komut geçmelidir.

## Kendiliğinden denetim

Her gönderimde [denetim.yml](../.github/workflows/denetim.yml) aynı komutu GitHub'da, Node 22 ve 26 ile çalıştırır;
sonuç PR'da görünür. Depodaki kural `main`e doğrudan göndermeyi kapatır, iki sürüm de geçmeden PR birleşmez.
Kural işleri adlarıyla tanır (`Node 22`, `Node 26`): denetlenen sürüm değişirse depo ayarlarında (Rules) o ad da
değişmelidir, yoksa hiçbir PR birleşemez.

GitHub'ın kendi denetimleri de açıktır:

- **Paket güncellemeleri:** [dependabot.yml](../.github/dependabot.yml) her pazartesi PR açar. Küçük güncellemeler tek PR'dadır,
  büyük sürüm atlayan paket ayrı gelir. Birleştirmek elledir.
- **Kod taraması (CodeQL):** Her PR'da ve haftada bir çalışır; bulgular deponun Security sekmesindedir. Ayarı dosyada değil,
  depo ayarlarındadır.
- **Anahtar taraması:** Parola ya da servis anahtarı içeren gönderimi GitHub geri çevirir.

## Üç katman

| Katman    | Nerede                                         | Neyi sınar                                                                                        |
| --------- | ---------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| Kural     | `src/**/<ad>.test.ts`, kodun yanında           | Saf işlevler: tarih, para, tekrar aralığı, hesap çubuğu, yedek                                    |
| Akış      | [src/test/flows](../src/test/flows)            | Uygulamanın tamamı açılır, kullanıcı gibi basılır ve yazılır, sonra kayda bakılır                 |
| Her sayfa | [routes.test.tsx](../src/test/routes.test.tsx) | 52 adres, boş ve örnek kayıtlı: açılıyor mu, doğru sekme seçili mi, konsol temiz mi, axe ne diyor |

- Akış testlerinde hiçbir parça taklit edilmez: yönlendirici, formlar ve veri katmanı gerçektir. Yalnız
  IndexedDB'nin yerini `fake-indexeddb` tutar.
- Öğeler sınıf adıyla değil, kullanıcının gördüğü rol ve adla bulunur (`getByRole('button', { name: 'Kaydet' })`).
  Düğmenin adı ekran okuyucuda yanlışsa test de bulamaz.
- Ağa hiçbir test çıkmaz. Dış servislerin sahte yanıtları [outside.ts](../src/test/outside.ts) içindedir;
  `mockServices` servisleri açar, bağlantı yok ve sınır doldu hâllerini de kurar.
- [styles.test.ts](../src/test/styles.test.ts) stil dosyalarını metin olarak tarar: ortak bir sınıf modülde `:global`
  olmadan yazılmışsa kırmızı olur.
- jsdom'da olmayan parçalar (`ResizeObserver`, `matchMedia`, işaretçi yakalama) [setup.ts](../src/test/setup.ts)de
  en küçük karşılığıyla tamamlanır.

**Seçim:** Alternatif, bileşen bileşen taklitli (mock) testlerdi. Daha hızlıdırlar ama form, sorgu ve adres
arasındaki hataları kaçırırlar.

## Neyi sınamaz

jsdom ekrana çizmez. Şunlar testlerde yoktur ve gerçek bir tarayıcıda da henüz denenmedi: fare ve parmakla
sürükleme, elle çizim, fotoğraf kırpma sonucu, yazdırma, bütün sesler, ekranı açık tutma, pdf.js'in ve satrancın
Worker'ı, e-posta programının açılması. Yerleşim, koyu tema, yazı karşıtlığı, ağsız açılış, sürüm geçişi ve dört dış
servisin canlı yanıtı Chrome'da bir kez elle denetlendi; bunu yineleyen bir test yoktur. Planı:
[A1 Gerçek tarayıcıda test](yol-haritalari/uygulamanin-eksikleri.md#a1-gerçek-tarayıcıda-test).

Bu boşluğun bedeli görüldü: [ekran görüntüleri](ekran-goruntuleri/README.md) çıkarılırken, bütün testler
geçtiği hâlde üç görünüm hatası bulundu. Grafik sütunları tabana oturmuyordu, çalışma kartının çizgisi yazının
üstünden geçiyordu, okuma görünümündeki yapılacak listesinde kutunun önünde bir de nokta vardı. Yaşam ve Mola
eklenirken iki tane daha çıktı: büyük rakamlar küçük kalıyordu, tek kaydın sayfasında hiçbir sekme seçili değildi; ikisinin
de artık testi var. Görüntüler ilk kez gerçek tarayıcıdan alınınca bir hata daha görüldü: Kur sayfasında, telefonda
para biriminin son harfi seçimin okuna giriyordu. Stil
değiştiren bir işte testin yeşil olması yetmez, sayfaya bakılır.

## Yeni test yazmak

```tsx
import { screen, within } from '@testing-library/react';
import { expect, it } from 'vitest';
import { db } from '@/db/db';
import { openApp } from '../app';

it('geri sayım eklenir', async () => {
  const { user } = await openApp('/');
  await user.click(await screen.findByRole('button', { name: 'Geri sayım ekle' }));
  // Aynı adlı başka “Ekle” düğmeleri var; aramayı pencerenin içiyle sınırla.
  const dialog = within(await screen.findByRole('dialog'));
  await user.type(dialog.getByLabelText('Ne'), 'Tatil');
  await user.click(dialog.getByRole('button', { name: 'Ekle' }));
  expect(await screen.findByRole('button', { name: 'Tatil' })).toBeVisible();
  expect(await db.countdowns.count()).toBe(1);
});
```

1. Önce hatayı yakalayan testi yaz ve kırmızı olduğunu gör, sonra düzelt.
2. Saf işlevde sınır değerleri dene: ay sonu, artık yıl, sıfır, boş metin, Türkçe `ı` ve `İ`.
3. Bugüne bağlı testte tarihi `toDayKey(new Date())` ile üret; sabit tarih bir gün eskir.
4. Kayıtlar ve tercihler her testten sonra silinir, elle temizlemek gerekmez.
5. İndirilen dosyayı [downloads.ts](../src/test/downloads.ts) ile oku.

Çok sayıda hata çıktısı ekranı doldurursa `DEBUG_PRINT_LIMIT` ortam değişkenini 0 yap (PowerShell'de
`$env:DEBUG_PRINT_LIMIT = 0`).

## Lint

Oxlint tip bilgisiyle çalışır. `correctness`, `suspicious` ve `perf` kümelerinin tamamı hatadır; uyarı
düzeyi kullanılmaz, çünkü uyarı birikir ve okunmaz olur. Bilerek kapatılanlar:

| Kural                                 | Neden kapalı                                                                                                                  |
| ------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `react/react-in-jsx-scope`            | Yeni JSX dönüşümü `React`i içe aktarmayı istemez                                                                              |
| `eslint/no-shadow`                    | İki yer (`id`, `application`); iç içe dar kapsamda aynı ad daha okunaklı                                                      |
| `eslint/no-await-in-loop`             | PDF sayfaları ve testteki adımlar bilerek sırayla yapılır                                                                     |
| `import/no-unassigned-import`         | Stil dosyaları ve test kurulumu böyle içe aktarılır                                                                           |
| `jsx-a11y/prefer-tag-over-role`       | `role="status"` gibi yerinde kullanımları da işaretliyor                                                                      |
| `oxc/no-map-spread`                   | Kısa listelerde kopyalayarak değiştirmek okunaklıdır                                                                          |
| `unicorn/consistent-function-scoping` | Yardımcı işlevin kullanıldığı yerde durması tercih edildi                                                                     |
| `typescript/no-unsafe-type-assertion` | Dexie tablolarını adla dolaşırken ve üreysel (generic) yardımcılarda tip elle daraltılır; dışarıdan gelen veriyi Zod denetler |
| `typescript/no-misused-spread`        | `[...metin]` burada harfleri saymak için bilerek kullanılır                                                                   |
| `import/no-named-as-default`          | `import Dexie from 'dexie'` kullanımını işaretliyor; kütüphanenin kendi yolu bu                                               |
| `unicorn/no-array-reverse`            | Dexie sorgusunun `reverse()`ini dizi sanıyor                                                                                  |

Satır içinde bir kural susturulursa yanına Türkçe nedeni yazılır.

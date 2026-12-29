# Yaşam

İş dışındaki üç günlük iş: ne pişireceğim, bugün ne çalışacağım, hava nasıl. Tarifler ve antrenman kullanıcının
kendi kayıtlarıdır; hava, istenirse dışarıdan gelir. Bölüm beslenme ya da antrenman tavsiyesi vermez, yalnız yazılanı
tutar ve hesaplar.

Adresler: `/yasam` (tarifler), `/yasam/tarif/:recipeId`, `/yasam/antrenman`, `/yasam/antrenman/:workoutId`,
`/yasam/hava`. Durumlar adrestedir: tarif düzenleme `?duzenle=1`, pişirme `?adim=2`, program düzenleme
`?program=<kimlik>`.

## Karşıladığı mini projeler

| No  | Listedeki adı              | Durum    | Buradaki karşılığı                        |
| --- | -------------------------- | -------- | ----------------------------------------- |
| 43  | Recipe App                 | Girdi    | Tarifler ve pişirme görünümü              |
| 47  | Weather App                | Girdi    | Hava sayfası, Bugün'deki kısa satır       |
| 73  | Animated Weather Dashboard | Birleşti | Aynı sayfanın hareketli sahnesi ve eğrisi |
| 82  | Workout Planner            | Girdi    | Program, set kaydı, dinlenme sayacı       |

## Dosyalar

| Dosya                                                                                                                                                                                                            | İşi                                                        |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| [life-layout.tsx](../../src/features/life/life-layout.tsx)                                                                                                                                                       | Ortak başlık ve sekmeler                                   |
| [recipes.ts](../../src/features/life/recipes/recipes.ts)                                                                                                                                                         | Tariflerin veri katmanı, eksikleri Bugün'e ekleme          |
| [parse.ts](../../src/features/life/recipes/parse.ts), [scale.ts](../../src/features/life/recipes/scale.ts)                                                                                                       | Yazılan miktarı okuma; kişi sayısına göre ölçekleme        |
| [recipes-page.tsx](../../src/features/life/recipes/recipes-page.tsx), [recipe-page.tsx](../../src/features/life/recipes/recipe-page.tsx)                                                                         | Liste ve tek tarif                                         |
| [recipe-editor.tsx](../../src/features/life/recipes/recipe-editor.tsx), [ingredient-list.tsx](../../src/features/life/recipes/ingredient-list.tsx)                                                               | Düzenleme, malzeme listesi                                 |
| [cook-view.tsx](../../src/features/life/recipes/cook-view.tsx)                                                                                                                                                   | Pişirme: ekranda tek adım                                  |
| [plan.ts](../../src/features/life/workout/plan.ts)                                                                                                                                                               | Setleri hazırlama, geçen seferki kilo, ilerleme            |
| [workouts.ts](../../src/features/life/workout/workouts.ts)                                                                                                                                                       | `programs` ve `workouts` tabloları                         |
| [workouts-page.tsx](../../src/features/life/workout/workouts-page.tsx), [workout-page.tsx](../../src/features/life/workout/workout-page.tsx)                                                                     | Programlar ve geçmiş; süren antrenman                      |
| [program-editor.tsx](../../src/features/life/workout/program-editor.tsx), [set-rows.tsx](../../src/features/life/workout/set-rows.tsx), [progress-chart.tsx](../../src/features/life/workout/progress-chart.tsx) | Program düzenleme, set satırları, hareketin grafiği        |
| [forecast.ts](../../src/features/life/weather/forecast.ts)                                                                                                                                                       | Open-Meteo'dan okuma, yer arama, hava kodları, saat seçimi |
| [weather-page.tsx](../../src/features/life/weather/weather-page.tsx), [place-search.tsx](../../src/features/life/weather/place-search.tsx)                                                                       | Sayfa ve yer seçimi                                        |
| [scene.tsx](../../src/features/life/weather/scene.tsx), [hour-curve.tsx](../../src/features/life/weather/hour-curve.tsx), [weather-icon.tsx](../../src/features/life/weather/weather-icon.tsx)                   | Hareketli sahne, saatlik eğri, simge                       |
| [countdown.ts](../../src/features/life/shared/countdown.ts), [countdown-panel.tsx](../../src/features/life/shared/countdown-panel.tsx)                                                                           | Dinlenme ve pişirme sayacı                                 |
| [wake-lock.ts](../../src/features/life/shared/wake-lock.ts)                                                                                                                                                      | Ekranı açık tutma                                          |
| [rows.ts](../../src/features/life/shared/rows.ts), [row-actions.tsx](../../src/features/life/shared/row-actions.tsx), [saved-field.tsx](../../src/features/life/shared/saved-field.tsx)                          | Kendiliğinden kaydeden listelerin ortak parçaları          |

Hesapların testleri dosyaların yanındadır; akış testleri [life.test.tsx](../../src/test/flows/life.test.tsx) (tarif ve
antrenman) ve [outside.test.tsx](../../src/test/flows/outside.test.tsx) (hava).

## Tarifler

**Yazmak.** Malzemeler tek tek ya da liste yapıştırılarak girer. `parse.ts` "2 su bardağı un", "1 1/2", "yarım",
"¾" yazımlarını anlar. Kural tektir: anlaşılmayan satır atılmaz, olduğu gibi malzemenin adına yazılır. Yanlış tahmin
edilmiş bir miktar, düzeltilmesi gereken boş bir alandan kötüdür.

**Kişi sayısı.** Ölçekleme hep yazılan ilk miktardan yapılır; 4'ten 6'ya, oradan 4'e dönünce sayı bozulmaz. Sonuç
birimin ölçülebilen en yakın değerine oturur: 1,3333 su bardağı yerine 1⅓, 1,5 yumurta yerine 2. Yazılan kişi sayısında
hiç yuvarlama yapılmaz.

**Alışveriş.** İşaretlenen malzeme evde var demektir. Kalanlar Bugün'e ayrı görevler olarak eklenir; aynı adlı açık
görev varsa ikincisi açılmaz. İşaretler kaydedilmez.

**Pişirme.** Ekranda tek adım, büyük yazı, hep aynı yerde duran iki düğme. Adımın içinde geçen süre ("20 dakika")
sayaç düğmesi olur. Adım numarası adrestedir; telefon sekmeyi kapatıp açsa da aynı adımda kalınır. Tarayıcı izin
verirse ekran kararmaz, veremiyorsa sayfa bunu yazar.

## Antrenman

Program, hareketlerin listesidir: set, tekrar, dinlenme. "Başla" programdan bir antrenman kopyalar ve her sete geçen
seferki kiloyu yazar. Kopya olduğu için programı sonradan değiştirmek geçmişi değiştirmez; antrenman hareketlerin adını
da kendi taşır.

Setin "Tamam"ına basınca dinlenme başlar. Saklanan, kalan süre değil bitiş anıdır; telefon uyusa da dönünce doğru sayı
görünür. Bitiş anı `sessionStorage`dadır, bir dakikalık sayaç yedeğe girecek bir kayıt değildir.

Süren antrenmanın ayrı bir yeri yoktur, `finishedAt`i boş olan kayıttır. Her dokunuş hemen yazılır, sayfa kapansa da
kalınan setten sürer. Hareketin grafiği her antrenmandaki en ağır seti gösterir, son 12 antrenman. Geçmişe kimlikle
değil adla bakılır: aynı hareket iki programda ayrı kimlik taşır ama kullanıcı için tektir.

## Hava

Servis kapalı başlar; sayfada neyin nereye gideceği ve "Hava durumunu aç" düğmesi durur. Konum izni istenmez, yer adı
yazılarak aranır. Enlem ve boylam iki basamağa yuvarlanıp gönderilir, yaklaşık bir kilometre.

- Tahmin 30 dakika saklanır. Bağlantı yoksa eldeki tahminin bu saati ve ne zaman alındığı görünür.
- Saatler gidilen yerin saatidir ve `Date` ile çevrilmez; tarayıcı onları kendi saat dilimine göre okur, başka bir
  ülkenin havası kayardı.
- Sahne yalnız çizimdir: aynı bilgi yanında yazıyla durur. Hareket azaltma tercihi açıkken durur.
- Saatlik eğride fare, parmak ve ok tuşları aynı ipucunu açar ([scrubber.tsx](../../src/ui/charts/scrubber.tsx)).
- Bugün'de tek satır görünür. Servis kapalıysa ya da yer seçilmediyse o satır hiç çizilmez.

Veri [Open-Meteo](https://open-meteo.com/)'dan gelir. Ticari olmayan kullanımda ücretsizdir (günde 10.000 istek) ve
kaynak göstermeyi şart koşar (CC BY 4.0); sayfadaki kaynak satırı bu yüzden kaldırılmamalıdır. Uygulama ticari
olursa ücretli plan gerekir. [Koşullar](https://open-meteo.com/en/terms), 28 Aralık 2026'da okundu.

## Önemli kararlar

- **Malzemeler ve setler ayrı tablo değil.** Alternatifi `ingredients` ve `sets` tabloları. Artısı: hep birlikte
  okunur, birlikte silinir, geri alma tek kayıttır. Eksisi: tek alan değişince bütün kayıt yazılır; kayıtlar küçük.
- **Tarif servisi yok.** Alternatifi hazır tarif veren bir servis. Artısı: kullanıcının kendi defteri, ağ istemez.
  Eksisi: başta boştur.
- **Yer adıyla arama, konum izni değil.** Artısı: izin penceresi yok, tam konum hiçbir yere gitmez. Eksisi: yolculukta
  yer elle değişir.
- **Sıralama düğmeyle.** Tarif ve program satırları sürüklenmez, yukarı ve aşağı düğmeleri vardır. Islak elle ya da
  ayakta tek dokunuş yeter; eksisi, uzun listede çok basmaktır.

## Bilinen sınırlar

- "2-3 diş sarımsak" gibi aralıklar ölçeklenmez, yazıldığı gibi kalır.
- Aynı anda tek sayaç çalışır.
- Haftalık yemek planı ve birleşik alışveriş listesi yoktur
  ([L1](../yol-haritalari/uygulamanin-eksikleri.md#l1-haftalık-yemek-planı-ve-tek-alışveriş-listesi)).
- Tek yerin havası tutulur.
- Ekranı açık tutma ve sayaç sesi gerçek ortamda denenmedi. Hava servisi 29 Aralık 2026'da bir kez canlı denendi, testte sahte
  yanıtla sınanır.

## Nasıl genişletilir

**Yeni ölçü birimi:** `scale.ts`teki adımlara ekle (hangi değerlere yuvarlanacağı), `parse.ts`teki birim listesine adını
yaz, ikisinin testine birer örnek koy.

**Antrenmana yeni alan** (örneğin zorlanma): `workoutSchema.sets`e `.default(...)` ile ekle, `db.ts`te yeni bir
`version` ile eski kayıtları doldur, `set-rows.tsx`te göster.

**Hava kaynağını değiştirmek:** Yalnız `forecast.ts` servisi bilir; `loadForecast` ve `searchPlaces` aynı tipi döndürsün
yeter. Ayarlar'daki açıklama ve kaynak satırı `serviceInfo`dan gelir.

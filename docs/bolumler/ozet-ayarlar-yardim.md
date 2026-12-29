# Özet, Ayarlar ve Yardım

Özet, kullanıcının kendi kayıtlarından çıkan sayıları ve grafikleri gösterir. Ayarlar'da görünüm seçilir,
yedek alınır ya da yüklenir, örnek kayıtlar eklenip silinir. Yardım, sık sorulanları ve 100 projelik
listenin durumunu içerir.

Adresler: `/ozet`, `/ayarlar`, `/yardim`.

## Karşıladığı mini projeler

| No  | Listedeki adı                | Durum    | Buradaki karşılığı                  |
| --- | ---------------------------- | -------- | ----------------------------------- |
| 24  | FAQ Accordion                | Birleşti | Yardım sayfasının soruları          |
| 31  | JavaScript Color Change App  | Birleşti | Uygulamanın renk seçimi             |
| 71  | Notes App with Cloud Sync    | Birleşti | Bulut yerine yedek dosyası          |
| 75  | Data Visualization Dashboard | Girdi    | Özet: kendi kayıtlarının grafikleri |

## Dosyalar

| Dosya                                                                                                                                    | İşi                                                        |
| ---------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| [summary.ts](../../src/features/summary/summary.ts)                                                                                      | Dönem, karşılaştırma ve dağılım hesapları; `loadSummary`   |
| [summary-page.tsx](../../src/features/summary/summary-page.tsx)                                                                          | Dört sayı ve altı grafik                                   |
| [columns.tsx](../../src/ui/charts/columns.tsx), [bars.tsx](../../src/ui/charts/bars.tsx)                                                 | Ortak sütun ve çubuk grafik                                |
| [settings-page.tsx](../../src/features/settings/settings-page.tsx)                                                                       | Görünüm, yedek, tarayıcıdaki yer, örnekler, silme          |
| [services.ts](../../src/db/services.ts)                                                                                                  | Dış servislerin açıklaması, izni ve önbelleği              |
| [storage.ts](../../src/features/settings/storage.ts)                                                                                     | Kullanılan yer ve kalıcı depolama izni                     |
| [sample-actions.ts](../../src/features/settings/sample-actions.ts), [sample-banner.tsx](../../src/features/settings/sample-banner.tsx)   | Örnek ekleme ve silme, sayfa üstündeki şerit               |
| [backup-reminder.ts](../../src/features/settings/backup-reminder.ts), [backup-banner.tsx](../../src/features/settings/backup-banner.tsx) | Yedeği indirme, hatırlatma hesabı ve Bugün'deki şerit      |
| [preferences.ts](../../src/lib/preferences.ts)                                                                                           | Tema, renk ve son yedeğin günü                             |
| [backup.ts](../../src/db/backup.ts)                                                                                                      | Yedeğin yazılması, denetlenmesi, yüklenmesi                |
| [help-page.tsx](../../src/features/help/help-page.tsx)                                                                                   | Sık sorulanlar ve proje listesi                            |
| [catalog.json](../../src/features/help/catalog.json), [catalog.ts](../../src/features/help/catalog.ts)                                   | 100 projelik liste ve okuyucusu                            |
| [write-list.mjs](../../scripts/write-list.mjs)                                                                                           | Listeden [PROJE-LISTESI.md](../../PROJE-LISTESI.md) üretir |

Testler: [summary.test.ts](../../src/features/summary/summary.test.ts),
[backup-reminder.test.ts](../../src/features/settings/backup-reminder.test.ts) ve
[settings.test.tsx](../../src/test/flows/settings.test.tsx) (Ayarlar ile Yardım).

## Veri akışı

Özet kendine ait bir şey yazmaz. `loadSummary` bütün kayıtları tek okuma transaction'ında alır
(`focusSessions`, `tasks`, `reviews`, `entries`, `habits`, `habitLogs`); sayfa bunu Suspense'li canlı
sorguyla izler. Sorgu, seçilen dönemin yanında ondan önceki dönemi de okur. Para kayıtları ise en az altı
ay geriye gider, çünkü aylık grafik dönemden bağımsızdır.

Tema, renk ve son yedeğin günü IndexedDB'de değil `localStorage`dadır (`ajanda:tercihler`).
[index.html](../../index.html) içindeki kısa betik bunları ilk boyamadan önce uygular, sayfa bir an yanlış
renkte görünmez.

## Özet'in hesapları

- **Dönem.** 7 ve 30 gün günlük sütunlardır. “3 ay” 13 haftalık sütundur ve son hafta bugünde biter.
  Seçim adreste durur (`?donem=7`), varsayılan 30 yazılmaz.
- **Önceki dönem.** Aynı uzunlukta ve hemen öncesidir. Orada kayıt yoksa yüzde yazılmaz.
- **Biten görev.** `doneDay` alanına göre sayılır, görevin planlandığı güne göre değil.
- **Kart tekrarı.** `reviews` satırlarının sayısı ve hatırlananların yüzdesi.
- **Alışkanlık oranı.** Yalnız planlı günler sayılır, alışkanlığın kurulduğu günden önceki günler sayılmaz.
  Bugün, işaretlenene kadar hesaba girmez; sabah açılan sayfa oranı düşük göstermez:

```ts
const planned = days.filter(
  (day) => habit.weekdays.includes(weekdayIndex(day)) && (day !== today || done.has(day)),
);
```

- **Süre nereye gitti.** Odak oturumları görev adına göre toplanır, beşten sonrası “Diğer” olur. Silinmiş
  görevin süresi “Göreve bağlı değil” satırına gider.

## Grafik kararları

- Zaman içindeki değer sütunla, dağılım yatay çubukla gösterilir. Görev ve kategori adları uzundur, yatay
  çubukta kesilmeden okunur.
- Tek dizili grafik konusunun rengindedir: odak gül, görev mor. Gelir ve gider yan yana durduğu için bölümden
  bağımsız iki renk kullanır (`--chart-1`, `--chart-2`).
- Alışkanlık çubuklarında dolu hâl 100'dür, en yüksek alışkanlık değil. %60'lık alışkanlık tam dolu
  görünmez.
- Sütun grafiğin üstünde görünmez bir `<input type="range">` vardır; fare, parmak ve ok tuşları aynı ipucunu
  açar. Altında aynı verinin tablosu durur.
- Kayıt yoksa boş eksen yerine ne yapılacağı yazılır.

## Ayarlar

**Görünüm.** Tema cihazla aynı, açık ya da koyudur. Renk "Renkli" başlar: her bölüm kendi
rengindedir. Yedi hazır renkten biri ya da serbest bir renk seçilirse bütün bölümler o renge döner. Serbest renk, iki
temada da okunacak iki hâline kaydırılıp saklanır (`toColor`). Telefonda tarayıcı çubuğunun rengi (`theme-color`) masayı
izler.

**Yedek.** Dosya düz JSON'dur: uygulama adı, sürüm, tarih, tablolar ve belgeler. Yüklerken önce Zod
şemalarıyla denetlenir; bozuksa nedeni yazılır ve kayıtlara dokunulmaz. Geçerliyse tarihi ve kayıt sayısı
gösterilip onay istenir. Yükleme tek transaction'dır ve eski hâl “Geri al” için bellekte tutulur:

```ts
const restore = async (backup: Backup) => {
  const old = await createBackup();
  await restoreBackup(backup);
  toast('Yedek yüklendi.', () => restoreBackup(old));
};
```

**Yedek hatırlatması.** Son yedeğin, hiç alınmadıysa ilk kaydın üstünden iki hafta geçince Bugün'ün üstünde bir şerit çıkar;
dosya oradan da iner. "Haftaya hatırlat" yedi gün susturur. İlk kaydın günü ayrıca saklanmaz, kayıtlardan okunur
(`firstOwnDay`): bugüne kadar hiç yedek almamış biri de hatırlatmayı hemen görür. Örnekler sayılmaz. Şerit yalnız Bugün'dedir;
her sayfada duran uyarı bir süre sonra görülmez olur. Yüklenen yedek de son yedek sayılır.

**Tarayıcıdaki yer.** Kullanılan alan yazılır. Tarayıcı kalıcı depolamaya söz vermediyse izin isteme düğmesi
çıkar; kararı tarayıcı verir. Tarayıcıda bu özellik yoksa bölüm hiç görünmez.

**Dış veri.** Dört servisin anahtarı burada durur ve hepsi kapalı başlar. Her birinin yanında ne işe yaradığı ve açınca
neyin kime gittiği yazar (`serviceInfo`, [services.ts](../../src/db/services.ts)). Kapatınca o servisten saklanan
yanıtlar da silinir. Aynı düğme servisin kendi sayfasında da vardır, ikisi aynı belgeyi değiştirir.

**Örnek kayıtlar.** Kimlikleri `ornek-` ile başlar ([sample.ts](../../src/db/sample.ts)). Kullanıcının
kayıtlarının yanına eklenir; dolu bir CV'nin ya da bütçenin üstüne yazmaz. Silince yalnız örnekler ve
onlara bağlı kayıtlar gider. Değiştirilmiş örnek CV kullanıcınındır, kalır. Sayfanın üstündeki şerit,
ajanda boşken Bugün sayfasında örnekleri önerir; örnekler duruyorken her sayfada bunu söyler.

**Hepsini sil.** Onaydan sonra bütün tabloları boşaltır. Bildirim ekrandayken (10 saniye) geri alınabilir.

## Yardım ve 100 projelik liste

Sorular yerel `<details>` öğeleridir. Aynı `name` verildiği için biri açılınca öbürü kapanır, bunun için
JavaScript yazılmaz. Hesap çubuğu örnekleri çubuğun kendi listesinden
([evaluate.ts](../../src/features/command/evaluate.ts)) gelir.

Listenin tek kaynağı `catalog.json`dur. Her satır beş alanlı bir dizidir: numara, ad, durum, yer, not.
Yardım sayfası bunu `catalog.ts` üzerinden okur, `npm run list` aynı dosyadan depo kökündeki
PROJE-LISTESI.md'yi üretir. “Yer” alanı uygulama içi bir adrestir; hesap çubuğunda çalışanlarda `komut`,
dışarıda kalanlarda nedenin kısa kodudur. Şu an 41 proje girdi, 33'ü birleşti, 26'sı dışarıda. Sayılar iki
yerde de listeden hesaplanır, elle yazılmaz.

## Önemli kararlar

- **Toplamlar her seferinde hesaplanır.** Alternatifi günlük özet tablosu. Artısı: düzeltilen kayıt grafiğe
  hemen yansır, iki veri birbirinden kopmaz. Eksisi: dönemin bütün satırları her açılışta okunur.
- **Grafikler elle yazıldı.** Alternatifi bir grafik kütüphanesi. Artısı: iki küçük bileşen, uygulamanın
  renkleri ve klavye desteği. Eksisi: yeni bir grafik türü baştan yazılır.
- **Bulut yerine yedek dosyası.** Artısı: hesap ve sunucu yok. Eksisi: cihazlar eşitlenmez, yüklenen yedek
  birleştirilmez, eldekinin yerine geçer.
- **Liste JSON'da.** Alternatifi belgeyi ve sayfayı ayrı yazmak. Artısı: ikisi aynı veriden çıkar. Eksisi:
  JSON değişince `npm run list` elle çalıştırılır, `npm run check` bunu denetlemez.

## Bilinen sınırlar

- Hatırlatma dosyanın gerçekten kaydedildiğini bilemez, indirme düğmesine basılmasını yedek sayar. Yalnız tarihsiz görevi ya
  da tarifi olan ajandada çıkmaz: ne zamandır durdukları yazılı değildir.
- Yedek dosyası şifresizdir; notlar, CV ve fotoğraf içinde açık durur. Tema ve renk yedeğe girmez.
- Yedek yüklemenin ve “Hepsini sil”in geri alması bütün veritabanını eski hâline döndürür; bildirim
  ekrandayken eklenen kayıt da gider. Örnekleri silmenin geri alması yalnız örnekleri geri yazar.
- Silinen görev, Özet'teki “Biten görev” sayısından düşer; kart tekrarı ise silinen kartla birlikte düşmez.
- Son altı ay grafiğinde bu ayın ileri tarihli kayıtları da vardır, dönem harcamasında yoktur.
- Aynı adlı iki görev “Süre nereye gitti” listesinde tek satırdır.

## Nasıl genişletilir

**Özet'e yeni bir sayı ya da grafik:** Veriyi `SummaryData`ya ve `loadSummary`ye ekle, hesabı `summary.ts`te
saf bir işlev olarak yaz ve testini koy. `summary-page.tsx`te `Fact`, `Columns` ya da `Bars` ile göster.
Boş hâl için bir `Empty` metni yaz.

**Yeni bir görünüm tercihi:** `preferences.ts`teki şemaya `.catch(...)` ile varsayılanını ekle,
`applyPreferences`te uygula. İlk boyamada gerekiyorsa `index.html`deki betiğe de koy. Seçiciyi
`settings-page.tsx`teki `Appearance`a ekle.

**Listede bir projenin durumunu değiştirmek:** `catalog.json`da satırı düzelt, `npm run list` çalıştır.
Yeni bir adres kullandıysan `write-list.mjs`teki `YER` tablosuna adını ekle; betik eksik adreste durur ve hangisi
olduğunu yazar.

**Yeni soru:** `help-page.tsx`teki `questions` dizisine `question` ve `answer` ekle.

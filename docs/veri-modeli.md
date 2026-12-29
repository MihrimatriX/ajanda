# Veri modeli

Uygulamanın sunucusu yoktur. Bütün kayıtlar tarayıcıda, `ajanda` adlı IndexedDB veritabanında durur;
yalnız tema, renk, oyun sesi ve son yedeğin günü `localStorage`dadır, süren kısa sayaçlar `sessionStorage`dadır ([preferences.ts](../src/lib/preferences.ts)).
Şemalar [schema.ts](../src/db/schema.ts), bağlantı ve dizinler [db.ts](../src/db/db.ts) içindedir.
Tablo sorguları `db/` içinde değil, kaydı kullanan bölümdedir; örneğin
[tasks.ts](../src/features/today/tasks.ts) ya da [notes.ts](../src/features/notebook/notes.ts).

## Tablolar

İlk dizin birincil anahtardır. `gün` ile yazılan alanlar `YYYY-MM-DD` metnidir; `…At` ile bitenler
epoch milisaniyesidir. Para kuruş cinsinden tam sayıdır.

| Tablo           | Dizinler                     | Alanlar                                                                                                                               |
| --------------- | ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `tasks`         | id, day, doneDay             | `title`, `day` (gün ya da `null`: Sonra), `order`, `doneAt`, `doneDay`                                                                |
| `goals`         | id, order                    | `title`, `unit`, `target` (sıfırdan büyük), `order`                                                                                   |
| `goalLogs`      | id, day, goalId              | `goalId`, `day`, `value`; kimlik `hedef:gün`                                                                                          |
| `habits`        | id, order                    | `title`, `weekdays` (0 pazartesi, 6 pazar), `createdOn` (gün), `order`                                                                |
| `habitLogs`     | id, day, habitId             | `habitId`, `day`; kimlik `alışkanlık:gün`, varlığı "yapıldı" demek                                                                    |
| `countdowns`    | id, day                      | `title`, `day`                                                                                                                        |
| `notes`         | id, updatedAt, \*tags        | `kind` (`text`, `drawing`), `title`, `body`, `tags`, `strokes`, `pinned`, `createdAt`, `updatedAt`                                    |
| `entries`       | id, day                      | `kind` (`expense`, `income`), `amount`, `category`, `memo`, `day`                                                                     |
| `budgets`       | category                     | `limit` (sıfırdan büyük, aylık)                                                                                                       |
| `rates`         | code                         | `value` (1 birimin TL karşılığı), `day`                                                                                               |
| `decks`         | id, createdAt, applicationId | `title`, `applicationId` (mülakat destesiyse), `createdAt`                                                                            |
| `cards`         | id, deckId, due              | `deckId`, `front`, `back`, `ease`, `interval`, `repetitions`, `due` (gün), `createdAt`                                                |
| `reviews`       | id, day, deckId, cardId      | `cardId`, `deckId`, `day`, `remembered`; kart silinse de kalır                                                                        |
| `applications`  | id, stage                    | `company`, `role`, `stage` (`wish` … `closed`), `order`, `url`, `email`, `ad`, `notes`, `appliedOn`, `interviewOn` (gün ya da `null`) |
| `focusSessions` | id, day, taskId              | `taskId`, `day`, `startedAt`, `minutes`; molalar yazılmaz                                                                             |
| `recipes`       | id, title                    | `title`, `servings`, `minutes`, `ingredients` (`amount`, `unit`, `name`), `steps`, `notes`, `createdAt`                               |
| `programs`      | id, order                    | `title`, `order`, `exercises` (`name`, `sets`, `reps`, `rest` saniye)                                                                 |
| `workouts`      | id, day, programId           | `programId`, `title`, `day`, `startedAt`, `finishedAt` (`null`: sürüyor), `sets` (`exercise`, `weight` kg, `reps`, `done`)            |
| `plays`         | id, game, day                | `game`, `day`, `playedAt`, `outcome` (`win`, `loss`, `draw` ya da `null`), `score` ya da `null`, `detail`                             |
| `quizzes`       | id, updatedAt                | `title`, `intro`, `results`, `questions` (`options` ve her sonuca `points`), `updatedAt`                                              |
| `stories`       | id, updatedAt                | `title`, `intro`, `startId`, `scenes` (`choices`: `to`, `gives`, `needs`, `lacks`), `updatedAt`                                       |
| `storySaves`    | storyId                      | `sceneId`, `flags`, `path`, `updatedAt`: hikâyede kalınan yer                                                                         |
| `remoteCache`   | key                          | `value`, `fetchedAt`: dış servislerin son yanıtı; yedeğe girmeyen tek tablo                                                           |
| `documents`     | key                          | `value`: listesi olmayan, tek kopya kayıt                                                                                             |

`documents` satırları (hiç dokunulmamışsa depoda yoktur, okuyana `emptyDocuments`taki ilk hâl döner):

| Anahtar          | İçeriği                                                                                                      |
| ---------------- | ------------------------------------------------------------------------------------------------------------ |
| `cv`             | İletişim bilgileri, özet, beceriler, diller, `experience` ve `education` dizileri, fotoğraf ve imza anahtarı |
| `businessCard`   | `pattern`, `from`, `to`, `angle`, `company`; kişisel bilgiler CV'den okunur                                  |
| `signature`      | Çizim dizisi (`color`, `width`, `points`)                                                                    |
| `photo`          | Data URL; fotoğraf yoksa boş metin                                                                           |
| `bill`           | Hesap bölüşme: `people`, `items` (kuruş), `tipPercent`                                                       |
| `savings`        | Birikim hesaplayıcının sürgüleri; kayıt değil varsayım olduğu için kuruş değil TL                            |
| `services`       | Dört dış servisin izni; hepsi `false` başlar                                                                 |
| `weatherPlace`   | Hava için seçilen yer: `name`, `region`, `latitude`, `longitude`; seçilmediyse `null`                        |
| `chess`          | Süren satranç oyunu: `moves`, `side`, `level`                                                                |
| `blackjack`      | `chips`; para değil, puan                                                                                    |
| `drums`, `piano` | Son ritim (`bpm`, `steps`) ve son kayıt (`notes`: `note`, `at`, `length`)                                    |
| `timer`          | Odak sayacı: `phase`, `endsAt`, `remaining` (saniye), `completed`, `taskId`, `minutes`, `length`             |

Malzemeler, setler, sorular ve sahneler ayrı tablo değil, kaydın içinde dizidir: hep birlikte okunur ve silinir, geri
alma tek satırdır. Bedeli, tek alan değişince bütün kaydın yeniden yazılmasıdır. Oyunların galibiyet sayısı ve en iyi
puanı da saklanmaz, `plays` satırlarından hesaplanır.

## Neden IndexedDB ve Dexie

| Seçenek                       | Artısı                                                                        | Eksisi                                                                                             |
| ----------------------------- | ----------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| **IndexedDB + Dexie**         | Dizin, transaction, canlı sorgu; sekmeler arası yenileme; hesap ve ağ istemez | Kayıtlar tek tarayıcıda kalır; tarayıcı verisi silinirse gider; şema yükseltmesi istemcide yapılır |
| `localStorage`                | Eşzamanlı ve çok basit                                                        | Yalnız metin, yeri dar; her değişiklikte bütün liste yeniden yazılır; dizin ve transaction yok     |
| Sunucu + TanStack Query       | Cihazlar arası eşitleme, merkezî yedek                                        | API, hesap ve barındırma ister; yazmadan sonra hangi sorgunun eskidiğini kod söyler                |
| Zustand ya da Redux + persist | Eşzamanlı okuma, geliştirici araçları                                         | Bellekte ikinci bir kopya; açılışta her şey yüklenir; iki sekme ve yarım kalan yazma elle çözülür  |

Uygulama tek kişilik olduğu ve çizim, fotoğraf gibi iri kayıtlar tuttuğu için ilk satır seçildi. Kaynak
zaten tarayıcıda olduğundan araya bir önbellek ya da store girmez. İki uçucu durum (bildirim ve
tercihler) `useSyncExternalStore` ile okunan küçük modüllerdir. Cihazlar arası eşitleme istenirse bu
karar yeniden açılır; bugün taşımanın tek yolu yedek dosyasıdır.

## Okuma: canlı sorgu ve Suspense

```ts
export const useStoredDocument = <K extends DocumentKey>(key: K): Documents[K] =>
  useSuspendingLiveQuery(() => readDocument(key), ['document', key]);
```

- İlk değer gelene kadar bileşen Suspense'e düşer; bileşende "yükleniyor" dalı yoktur.
- Dexie sorgunun okuduğu aralıkları izler. O aralığa yazılınca, yazan başka bir sekme olsa da, sorgu
  yeniden çalışır. Yazdıktan sonra elle yenileme çağrısı yapılmaz.
- İkinci argüman bağımlılık listesi değil, bütün uygulamada tekil önbellek anahtarıdır. Aynı anahtarı
  kullanan bileşenler tek aboneliği paylaşır. İki farklı sorgu aynı anahtarı alırsa biri öbürünün
  sonucunu görür; sorgudaki her değişken anahtarda da bulunmalıdır.
- Bulunamayan kayıt `undefined` değil `null` döner (`useDeck`, `useApplication`); sayfa bununla
  "bulunamadı" ekranını çizer.

## Yazma kuralları

**Birden çok adım tek işlemdedir.** Sıra hesaplayan, belgenin bir alanını değiştiren ya da birkaç
tabloyu birlikte yazan işlevler `db.transaction('rw', …)` içindedir. Yarıda kalırsa hiçbiri yazılmaz,
iki sekme birbirini ezmez. Odak süresini bitiren `settleTimer`ı iki sekme aynı anda çağırsa da oturum
bir kez yazılır.

```ts
export function updateDocument<K extends DocumentKey>(
  key: K,
  change: (current: Documents[K]) => Documents[K],
): Promise<unknown> {
  return db.transaction('rw', db.documents, async () => {
    await writeDocument(key, change(await readDocument(key)));
  });
}
```

**Sıra düz bir sayıdır.** Yeni kayıt `nextOrder` ile sona eklenir, sürüklenen liste baştan numaralanır
([order.ts](../src/lib/order.ts)). Araya kesirli anahtar koyup tek kayıt yazmak listeler kısa ve
yazma yerel olduğu için gerekmedi.

**Günlük işaretin kimliği bileşiktir.** `habitLogs` ve `goalLogs` satırlarının kimliği `kayıt:gün`
olduğu için çift tıklama ikinci satır açmaz. Öbür `id`leri `newId` üretir
(`crypto.randomUUID`, güvenli olmayan adreste aynı biçimin elle kurulanı).

**Silme sormaz, geri alınır.** Kayıt silinir, onu geri yazan işlev bildirime verilir:
`toast('Görev silindi.', () => db.tasks.put(task))`. Bağlı satırları olan kayıtlar (deste, hedef,
alışkanlık) tek işlemde döner. Örnekleri silmek de böyledir: yalnız silinen satırlar geri
yazılır. Yalnız yedek yüklemek ve "Hepsini sil" önce onay ister; onların geri alması önceden alınan
yedeği yükler, arada yazılan kayıt bu yüzden silinir.

**Yazarken şema çalışmaz.** Zod yalnız formda ve yedek yüklenirken devrededir. Form `schema.ts`den
gevşekse geçersiz kayıt sessizce yazılır ve hata ancak o yedek geri yüklenirken çıkar.

## Gün anahtarı ve saat dilimi

Gün `DayKey`, yani yerel takvime göre `YYYY-MM-DD` metnidir ([dates.ts](../src/lib/dates.ts)).

- Alternatif: gün için `Date` ya da epoch saklamak. Bir ana karşılık geldiği için başka saat diliminde
  açılınca bir gün kayabilirdi.
- Artı: metnin alfabetik sırası tarih sırasıdır; dizinler ve `<=` doğrudan çalışır.
- Eksi: kayıt hangi saat diliminde yazıldığını bilmez. Yolculukta "bugün" cihazın saatine göre değişir.

Şu anki an güne yalnız `toDayKey` ile çevrilir; günler arası hesap UTC'de yapılır, yaz saati geçişi
gün atlatmaz. Bileşenler bugünü `useToday()` ile alır; gece yarısı kendiliğinden değişir.

## Yedek dosyası

Ayarlar'dan inen `ajanda-<gün>.json` tek bir JSON nesnesidir:

```ts
const backupSchema = z.object({
  app: z.literal('ajanda'),
  /** Dosya biçiminin sürümü; veritabanının `version(n)`inden ayrıdır. */
  version: z.literal(1),
  createdAt: z.string(),
  tables: z.object(tableSchemas),
  // Hiç dokunulmamış belge saklanmaz, yedekte de yoktur.
  documents: z.object(documentSchemas).partial(),
});
```

1. `createBackup`, `remoteCache` dışındaki bütün tabloları tek okuma işleminde alır; tablolar aynı anı gösterir.
2. `readBackup` dosyayı denetler, kayıtlara dokunmaz. Bozuksa ilk hatanın yolunu söyler, örneğin
   `tables › tasks › 0 › day`. Bir satır bozuksa bütün dosya reddedilir.
3. Kullanıcı yedeğin tarihini ve kayıt sayısını görüp onaylar.
4. `restoreBackup` tek işlemde bütün tabloları boşaltıp yedektekileri yazar. Birleştirme yoktur. Yazma
   yarıda kalırsa eski kayıtlar durur.

Dexie'nin dışa aktarma eklentisi yerine elle yazıldı; dosya, tiplerin de çıktığı şemalarla denetlenir.
Eksisi, yeni tablonun buraya elle eklenmesidir.

## Örnek kayıtlar

[sample.ts](../src/db/sample.ts) yalnız istenince iner; Yaşam'ın örnekleri [sample-life.ts](../src/db/sample-life.ts),
Mola'nınkiler [sample-play.ts](../src/db/sample-play.ts) dosyasındadır. Örnekler dış servisleri açmaz. Kimlikler `ornek-` ile başlar ve silme buna
bakar. Alternatif, her şemaya bir `isSample` alanı koymaktı; o alan yedeğe de girerdi. Örnek desteye
eklenen kart gibi bağlı kayıtlar da silinir. Kimliği olmayan bütçe ve belgeler içeriğinden tanınır:
değiştirilmemişse silinir, değiştirildiyse kullanıcınındır ve kalır. Yüklerken de var olan bütçeye ve
doldurulmuş belgeye dokunulmaz.

## Şema sürümü yükseltme

Şu an ikinci sürümdedir. `version(2)` Yaşam, Mola ve önbellek tablolarını ekler, eski başvurulara boş `email` alanı yazar.

Yeni tablo ya da alan eklerken sırayla:

1. [schema.ts](../src/db/schema.ts): şemayı ve tipini yaz. Var olan kayda eklenen alana
   `.default(...)` ver; yoksa eski yedekler reddedilir. Belgeyse `documentSchemas`a da ekle.
2. [db.ts](../src/db/db.ts): `version(1)` satırını silmeden altına yenisini ekle (sıradaki `version(3)`). `stores` yalnız
   yeni ya da dizini değişen tabloları ister. Yeni tabloyu `declare` ile bildir, yeni belgenin ilk
   hâlini `emptyDocuments`a yaz.
3. Eski satırları `.upgrade(...)` içinde doldur. Dexie şemadaki varsayılanı uygulamaz; `readDocument`
   da belgenin eksik alanını tamamlamaz. Dizini olmayan alan için de bu adım gerekir.
4. [backup.ts](../src/db/backup.ts): yeni tabloyu `tableSchemas`a `.default([])` ile ekle. Atlanırsa
   yedeğe girmez ve geri yüklemede boşalır. Eski dosyalar yeni şemaya uydurulamıyorsa `version`ı
   artır ve eski biçimi ayrıca oku.
5. [sample.ts](../src/db/sample.ts): `build` içine örneğini koy (tip denetimi eksikliği gösterir) ve
   tabloyu `clearSample` listesine ekle. İçerik sayılacaksa
   [sample-state.ts](../src/db/sample-state.ts) listesine de yaz.
6. Formun sınırlarını şemayla eşitle, [db.test.ts](../src/db/db.test.ts)ye eski kaydın yükseldiğini ve
   eski yedeğin açıldığını sınayan testleri ekle.

## Bilinen sınırlar

- Eşitleme ve otomatik yedek yoktur, uygulama yalnız hatırlatır; tema ve renk de yedeğe girmez. Ayarlar'daki "Kalıcı yer
  iste", izin verilirse tarayıcının yer açmak için kayıt silmesini önler.
- `tasks.day`, `goals.order`, `countdowns.day`, `cards.due`, `reviews.cardId` ve `focusSessions.taskId`
  dizinlerini şu an hiçbir sorgu kullanmaz.
- Görevler, notlar, kartlar ve başvurular bütün olarak belleğe okunur, süzme JavaScript'te yapılır.

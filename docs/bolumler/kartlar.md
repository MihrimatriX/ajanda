# Kartlar

Kullanıcı öğrenmek istediği şeyi soru ve cevap olarak yazar, kartları destelerde toplar. Uygulama her
kartı, unutulmaya yakın olduğu günde yeniden sorar. Aynı kartlardan çoktan seçmeli sınav da yapılır.
Bir iş başvurusundan açılan deste, hazır mülakat sorularıyla gelir; cevapları kullanıcı yazar.

Adresler: `/kartlar`, `/kartlar/:deckId`, `/kartlar/:deckId/calis`, `/kartlar/:deckId/sinav`.

## Karşıladığı mini projeler

| No  | Listedeki adı                 | Durum    | Buradaki karşılığı                           |
| --- | ----------------------------- | -------- | -------------------------------------------- |
| 36  | Online Quiz Portal            | Girdi    | Kendi kartlarından çoktan seçmeli sınav      |
| 79  | Interactive Flashcards App    | Girdi    | Aralıklı tekrar kartları                     |
| 100 | AI-Powered Interview Prep App | Birleşti | Başvuruya bağlı soru destesi, yapay zekâ yok |

## Dosyalar

| Dosya                                                     | İşi                                                                     |
| --------------------------------------------------------- | ----------------------------------------------------------------------- |
| [decks.ts](../../src/features/cards/decks.ts)             | Veri katmanı: sorgular, ekleme, silme, cevabı kaydetme, mülakat destesi |
| [srs.ts](../../src/features/cards/srs.ts)                 | Aralıklı tekrar hesabı (SM-2), saf işlev                                |
| [quiz.ts](../../src/features/cards/quiz.ts)               | Sınav sorularını ve şıkları kurar, saf işlev                            |
| [decks-page.tsx](../../src/features/cards/decks-page.tsx) | Deste listesi ve bugün sorulacak kart sayıları                          |
| [deck-page.tsx](../../src/features/cards/deck-page.tsx)   | Bir destenin kartları: ekleme, arama, düzenleme                         |
| [study-page.tsx](../../src/features/cards/study-page.tsx) | Çalışma oturumu                                                         |
| [quiz-page.tsx](../../src/features/cards/quiz-page.tsx)   | Sınav: başlangıç, soru, sonuç                                           |
| [cards.test.ts](../../src/features/cards/cards.test.ts)   | Hesapların testleri                                                     |
| [cards.test.tsx](../../src/test/flows/cards.test.tsx)     | Deste kurma, klavyeyle çalışma ve sınav akışlarının testleri            |

## Veri akışı

Üç tablo var. Biçimleri [schema.ts](../../src/db/schema.ts), indeksleri [db.ts](../../src/db/db.ts)
içindedir.

- `decks`: ad, kuruluş anı ve varsa `applicationId`.
- `cards`: soru, cevap ve kartın takvimi (`ease`, `interval`, `repetitions`, `due`).
- `reviews`: verilen her cevap için bir satır (gün, kart, deste, hatırlandı mı). Yalnız eklenir.

Okuma `useDecks`, `useCards`, `useDeck` ve `useDeckCards` ile yapılır. Dördü de Suspense'li canlı
sorgudur; bir yazma işleminden sonra ekranı ayrıca tazelemek gerekmez. Bugün sorulacak kartlar
saklanmaz, okunan listeden çıkar:

```ts
export const dueCards = (cards: readonly Card[], today: DayKey): Card[] =>
  cards
    .filter((card) => isReady(card) && card.due <= today)
    .toSorted((a, b) => a.due.localeCompare(b.due));
```

Çalışmada verilen cevap `gradeCard`, sınavda verilen cevap `recordAnswer` ile yazılır. İkisi de kartın
takvimini ve `reviews` satırını aynı transaction içinde yazar. [Özet sayfası](ozet-ayarlar-yardim.md)
kart sayısını ve hatırlama yüzdesini yalnız `reviews`ten okur.

## Aralıklı tekrar

Her kartın kolaylık katsayısı 2,5 ile başlar. Cevaptan sonra `review` yeni takvimi hesaplar:

| Düğme     | q   | Kolaylık    | Sonraki aralık                                                                 |
| --------- | --- | ----------- | ------------------------------------------------------------------------------ |
| Bilemedim | 1   | 0,54 azalır | Bugün yine; tekrar sayısı sıfırlanır                                           |
| Zor       | 3   | 0,14 azalır | Eski aralığın 1,2 katı (yukarı yuvarlanır), normal aralığı geçmez, en az 1 gün |
| Bildim    | 4   | Değişmez    | Sırayla 1 gün, 6 gün, sonra eski aralık × kolaylık                             |
| Kolay     | 5   | 0,10 artar  | “Bildim” ile aynı kural, artmış kolaylıkla                                     |

Kolaylığın formülü SM-2'nindir ve 1,3'ün altına inmez:

```ts
const ease = Math.max(MIN_EASE, card.ease + 0.1 - (5 - q) * (0.08 + (5 - q) * 0.02));
```

Örnek: hep “Bildim” denen kart 1, 6, 15 ve 38 gün sonra sorulur. Çalışma ekranı, düğmelerin altındaki
aralığı da aynı `review` ile hesaplar; düğmede ne yazıyorsa o kaydedilir.

Günü gelmemiş kart “Hepsini yine de çalış” ile çalışılırsa doğru cevap takvimini değiştirmez: erken
bilmek, aralık dolduğunda da bileceğini göstermez. “Bilemedim” ise kartı her zaman başa alır.

Çalışma oturumu bir kimlik kuyruğudur. “Bilemedim” denen kart kuyruğun sonuna eklenir ve bilinene kadar
oturum bitmez. Cevaplar tek tek kaydedildiği için oturum yarıda bırakılabilir.

## Sınav

`makeQuiz` kartları karıştırır, istenen sayıda kart alır ve her birine öbür kartların cevaplarından üç
çeldirici koyar:

```ts
const others = new Map(cards.map((other) => [fold(other.back), other.back]));
others.delete(fold(card.back));
const wrong = shuffle([...others.values()], int).slice(0, OPTION_COUNT - 1);
```

`Map`, sadeleştirilmiş metni anahtar aldığı için aynı cevap iki şık olarak çıkmaz. Destede dört farklı
cevap yoksa sınav açılmaz; deste sayfası kaç cevap eksik olduğunu söyler. Yanlış yapılan kart
“Bilemedim” denmiş gibi işlenir ve bugünün tekrarına düşer. Doğru cevap aralığı değiştirmez, çünkü dört
şıktan birini tanımak, cevabı hatırlamakla aynı şey değildir.

## Mülakat destesi

[Başvuru sayfasındaki](kariyer.md) düğme `openInterviewDeck`i çağırır. Bu işlev başvuruya bağlı deste
varsa onu açar; yoksa desteyi ve cevabı boş sekiz kartı kurar. Arama ve ekleme aynı transaction
içindedir, düğmeye iki kez basmak ikinci deste kurmaz. Cevabı boş kart (`isReady` değilse) çalışmada ve
sınavda sorulmaz. Başvuru silinirse deste kalır.

## Önemli kararlar

- **SM-2.** Alternatifi FSRS. Artısı: kart başına üç sayı yeter, formül tek satırdır ve kartın neden o
  güne düştüğü açıklanabilir. Eksisi: sabitler herkes için aynıdır, kişinin unutma hızına uymaz.
- **Kuyruk bellekte, cevaplar veritabanında.** Alternatifi oturumu da kaydetmek. Artısı: yarım kalmış
  oturum diye bir durum yok. Eksisi: sayfa yenilenince “kaç kart tamam” sayacı baştan başlar.
- **Çeldiriciler destenin kendisinden.** Alternatifi şıkları kullanıcıya yazdırmak. Artısı: ek iş yok.
  Eksisi: konusu dağınık bir destede yanlış şıklar kolay elenir.
- **Tekrar günlüğü silinmez.** Kart ya da deste silinince `reviews` satırları kalır. Artısı: Özet'teki
  geçmiş değişmez. Eksisi: tabloda artık var olmayan kartlara işaret eden satırlar bulunur.
- **Klavye.** Boşluk ya da Enter cevabı açar, 1-4 arası rakamlar not verir ya da şık seçer. Kısayollar
  sayfa düzeyindedir; hesap çubuğu gibi bir pencere açıkken devre dışı kalır.

## Bilinen sınırlar

- İlk iki tekrarda “Bildim” ile “Kolay” aynı aralığı verir (1 ve 6 gün); fark kolaylıkta birikir,
  üçüncü tekrarda görünür.
- `fold` Türkçe harfleri de sadeleştirir. “on” ile “ön” sınavda aynı cevap sayılır, biri öbürüne
  çeldirici olmaz.
- Kartlar düz metindir; resim, ses ve biçim yok. Kart içe ve dışa aktarma da yok, yalnız bütün ajandanın
  yedeği alınır.

## Nasıl genişletilir

**Yeni bir not düğmesi:** `srs.ts` içinde `Grade` tipine ve `quality` tablosuna ekle, aralık kuralı
farklıysa `review`de ele al. `study-page.tsx` içindeki `grades` dizisine etiketini yaz; rakam kısayolu
dizideki yerinden gelir. `study.module.css` içindeki `.grades` dört sütunludur, onu da değiştir.

**Başka bir algoritma:** Ekran yalnız `review` ve `intervalLabel`i tanır, değişiklik `srs.ts`te kalır.
Kartta yeni alan gerekiyorsa `cardSchema`ya ekle, `db.ts`te yeni bir `version` ile eski kartları yükselt
ve eski yedekler de açılsın diye alana şemada varsayılan değer ver.

**Mülakat soruları:** `decks.ts` içindeki `interviewQuestions` dizisini değiştir. Açılmış desteler
değişmez. Soru sayısı değişirse `application-page.tsx`teki “Sekiz soruluk” metnini de düzelt.

# Mola

İşe ara verince açılan bölüm: yedi oyun, üç "parmakların çalışsın" sayfası, dört "kendin yap" aracı ve kısa
bir ara. İş sayfalarından ayrı durur; Bugün, Özet ve bildirimler buradan hiçbir şey göstermez, oynamaya
çağırmaz. Biten oyunların sonucu cihazda tutulur, öbür kayıtlar gibi yedeğe girer.

Adresler: `/mola` (içindekiler) ve altında `xox`, `tas-kagit-makas`, `yirmi-bir`, `satranc`, `kosu`, `renk`,
`macera`, `yazma-hizi`, `davul`, `piyano`, `test`, `hikaye`, `gorsel-saka`, `uyum`, `ara`. Testlerin ve
hikâyelerin kendi sayfaları vardır: `/mola/test/:quizId(/duzenle)`, `/mola/hikaye/:storyId(/duzenle)`.

## Karşıladığı mini projeler

| No  | Listedeki adı               | Durum    | Buradaki karşılığı                |
| --- | --------------------------- | -------- | --------------------------------- |
| 5   | Blackjack Game              | Girdi    | Yirmi bir; fişler yalnız puan     |
| 11  | Cat Generator App           | Birleşti | Kısa ara: bir kedi fotoğrafı      |
| 12  | Chess Game                  | Girdi    | Satranç                           |
| 13  | Chuck Norris Joke Generator | Birleşti | Kısa ara: bir şaka                |
| 14  | Color Guessing Game         | Girdi    | Renk bulma                        |
| 20  | Dinosaur Game               | Girdi    | Dinozor koşusu                    |
| 21  | Drum Kit                    | Girdi    | Davul                             |
| 33  | Love Calculator App         | Girdi    | Uyum hesabı                       |
| 39  | Piano App                   | Girdi    | Piyano                            |
| 44  | Rock-Paper-Scissors         | Girdi    | Taş, kâğıt, makas                 |
| 46  | Tic Tac Toe                 | Girdi    | XOX                               |
| 58  | Typing Speed Test           | Girdi    | Yazma hızı                        |
| 85  | Interactive Story Builder   | Girdi    | Hikâyeler                         |
| 90  | Text-based Adventure Game   | Girdi    | Macera, hikâyelerle aynı oynatıcı |
| 91  | Personality Quiz Maker      | Girdi    | Testler                           |
| 92  | Meme Generator              | Girdi    | Görsel şaka                       |

## Ortak dosyalar

| Dosya                                                                                    | İşi                                                                                                          |
| ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| [play-list.ts](../../src/features/play/play-list.ts)                                     | Sayfaların tek listesi; içindekiler ve hesap çubuğu buradan okur                                             |
| [play-page.tsx](../../src/features/play/play-page.tsx)                                   | İçindekiler: dört grup, yanında en iyi ya da son sonuç                                                       |
| [game-page.tsx](../../src/features/play/game-page.tsx)                                   | Bütün oyunların kabuğu: başlık, ses düğmesi, "Nasıl oynanır", sonuç satırı (`Score`), tuş gösterimi (`Keys`) |
| [plays.ts](../../src/features/play/plays.ts)                                             | `plays` tablosu: sonuç yazma, özet, geri alınabilir silme                                                    |
| [use-sound.ts](../../src/features/play/use-sound.ts), [audio.ts](../../src/lib/audio.ts) | Kısa oyun sesleri; dosya yoktur, tarayıcının ses motoru üretir                                               |
| [keys.ts](../../src/lib/keys.ts)                                                         | Tek tuşlu kısayollar: yazı alanında, açık pencerede ve basılı tutarken çalışmaz                              |

Her oyunun kendi klasörü vardır ve düzeni aynıdır: kurallar React bilmeyen bir `.ts` dosyasında ve yanında
testi, ekran `<ad>-page.tsx`te. Akış testleri [games-a](../../src/test/flows/games-a.test.tsx),
[games-b](../../src/test/flows/games-b.test.tsx), [make](../../src/test/flows/make.test.tsx) ve
[stories](../../src/test/flows/stories.test.tsx) dosyalarındadır.

## Veri akışı

- **Sonuç.** Oyun bitince `addPlay` tek satır yazar: hangi oyun, gün, sonuç (`win`, `loss`, `draw`) ya da puan,
  kısa ayrıntı. Kaç kez kazanıldığı ve en iyi puan saklanmaz, satırlardan hesaplanır (`statsOf`).
- **Yazma çizimde değil, olay işleyicisinde olur.** React bir bileşeni iki kez çizse de oyun bir kez sayılır.
- **Süren oyun.** Yalnız satranç yarıda bırakılıp sürdürülebilir; hamle listesi `chess` belgesindedir. Fişler
  `blackjack`, ritim `drums`, piyano kaydı `piano` belgesindedir. Öbür oyunlarda sayfadan çıkmak oyunu bırakmaktır.
- **Rastgelelik dışarıdan gelir.** Kural işlevleri `Int = (max) => number` alır; sayfa `randomInt` verir, test
  istediği sırayı.
- **Ses tercihi** kayıt değil görünüm tercihidir, tema gibi `localStorage`dadır.

## Oyunlar

### XOX

[engine.ts](../../src/features/play/tic-tac-toe/engine.ts). Bilgisayara karşı üç düzeyde ya da aynı cihazda iki
kişi. Kolay, dört hamleden üçünü rastgele oynar. Orta üçlüyü görür ama iki hamle sonrasını görmez. Zor minimax
ile oynar ve hiç kaybetmez; test bütün oyunları gezerek bunu sayar.

Oyun yalnız hamle listesidir; tahta, sıra ve kazanan ondan hesaplanır, geri almak listenin sonunu kesmektir.
Bilgisayarın cevabı senin hamlenle aynı anda hesaplanır, yalnız çizimi gecikir.

Sınırı: bilgisayara karşı biten oyunun sonucu yazıldığı için son hamle geri alınmaz. İki kişilik oyunda alınır
ama sonuç tutulmaz.

### Taş, kâğıt, makas

[engine.ts](../../src/features/play/rock-paper-scissors/engine.ts). Üç ya da beş alanın kazandığı maçlar; kayda el
değil biten maç yazılır, berabere el sayılmaz. Kim kimi yener sorusunun tek kaynağı bir veri tablosudur.

İki rakip vardır. "Şans" eşit olasılıkla seçer. "Tahminci", son hamlenden sonra en çok ne oynadığına bakar ve onu
yenen hamleyi seçer; kuralını ekranda yazar ve o anki seçimini göremez. Yalnız sayfa açıkken öğrenir.

### Renk bulma

[engine.ts](../../src/features/play/color/engine.ts), [oklab.ts](../../src/features/play/color/oklab.ts). On soruda
koddan rengi ya da renkten kodu bulursun, HEX ya da RGB ile. Zorluk, seçeneklerin OKLab uzaklığıdır: Kolay'da üç
uzak renk, Orta ve Zor'da birbirine giderek yaklaşan altı renk.

Önce birbirine benzeyen renkler üretilir, doğru renk sonra içlerinden seçilir. Yanlışlar doğrunun çevresine
dizilseydi doğru renk hep ortada kalır, koda bakmadan bulunurdu. Cevaptan sonra bütün kodlar yazıyla görünür;
renkleri ayırmakta zorlanan biri için "Renkten koda" yönü vardır.

Sınırı: bırakılan oyun sayılmaz. "En iyi" bütün düzeylerin en iyisidir.

### Yirmi bir

[engine.ts](../../src/features/play/blackjack/engine.ts). Kasaya karşı altı deste: kart çek, dur, ikiye katla, bir
kez böl. Bütün el tek saf işlevden geçer (`play(durum, hamle)`), rastgelelik yalnız kutunun karılmasındadır. İlk iki
kartla 21, 3:2 öder; kasa on yedide durur.

Fişler yalnız puandır, para olmadığı sayfada hep yazılıdır. Fişler bitince 100 fişle baştan başlanır. Sigorta ve
teslim yoktur. Belge yalnız el bitince değişir; yarıda bırakılan el oynanmamış sayılır.

### Satranç

| Dosya                                                                                                    | İşi                                                                     |
| -------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| [game.ts](../../src/features/play/chess/game.ts)                                                         | chess.js'i hamle listesinden kurar, ekranın istediği düz veriye çevirir |
| [search-board.ts](../../src/features/play/chess/search-board.ts)                                         | Aramanın hızlı tahtası                                                  |
| [search.ts](../../src/features/play/chess/search.ts)                                                     | Rakibin seçimi: alfa-beta araması                                       |
| [worker.ts](../../src/features/play/chess/worker.ts), [think.ts](../../src/features/play/chess/think.ts) | Aramanın ayrı iş parçacığı ve ona soru sorma                            |
| [saved-game.ts](../../src/features/play/chess/saved-game.ts)                                             | Süren oyunun belgesi, bitince sonucu                                    |

Kuralların hakemi chess.js'tir. Rakip ayrı bir Worker'da düşünür, sayfa donmaz: Kolay bazen bilerek zayıf oynar,
Orta iki hamle ileriye bakar, Zor yaklaşık 1,2 saniye boyunca derinleşir. Worker açılamazsa arama aynı sayfada,
kısa süreyle yapılır.

chess.js aramaya yetecek kadar hızlı değildir: açık arayüzü saniyede birkaç bin konum gezer, üç dört hamle ileriyi
görmek yüz binlercesini ister. Arama bu yüzden kendi küçük tahtasını kullanır. Aynı kuralın iki yerde yazılı olması
risklidir; `search-board.test.ts`, iki tahtanın ürettiği hamle sayılarını bilinen konumlarda karşılaştırır.

Geri alma senin ve rakibin hamlesini birlikte alır. Bırakmak yenilgi yazar ama o da geri alınabilir. Belgedeki
hamle listesi bozuksa oyun baştan başlar. Taşlar sürüklenmez; taşa, sonra kareye dokunulur ya da ok tuşlarıyla gezilir.

### Dinozor koşusu

[engine.ts](../../src/features/play/dino/engine.ts), [draw.ts](../../src/features/play/dino/draw.ts),
[stage.ts](../../src/features/play/dino/stage.ts). Atkılı, uzun boyunlu bir otobur taşın, çalının, kütüğün, ağaç
kökünün ve termit yuvasının üstünden atlar. Kısa basış alçak, uzun basış yüksek zıplatır; yere inmeden basılan tuş
da sayılır.

Fizik saniyede 120 sabit adımla motorda ilerler, ekranın yenilenme hızına bağlı değildir. React yalnız aşamayı ve
puanı bilir; her karede bileşen çizilmez, tuvali `stage.ts` boyar. Engellerin arası her hızda bir zıplayıştan
uzundur; test, 60 ayrı dizide basit bir oyuncunun geçebildiğini denetler.

Yavaş mod zamanı yüzde 65'e indirir ve hatırlanır. Eğilme yoktur; yavaş modun puanları aynı listeye girer.

### Macera

[adventure.ts](../../src/features/play/story/adventure.ts). "Son sefer": yirmi sahne, üç son. Metni bu uygulama için
yazıldı. Ayrı bir motoru yoktur; Hikâyeler'in oynatıcısında açılan hazır bir hikâyedir.

## Parmakların çalışsın

### Yazma hızı

[measure.ts](../../src/features/play/typing/measure.ts), [texts.ts](../../src/features/play/typing/texts.ts). On dört
özgün Türkçe metin: dokuz konu ve Ğ, Ş, I ile İ, Ç, Ö ile Ü çalışmaları. Süre ilk harfle başlar; 30 saniye, 60 saniye
ya da bütün metin.

Yazı görünmez ama gerçek bir metin alanına gider: telefon klavyesi, ekran okuyucu ve düzeltme tuşu böylece
kendiliğinden çalışır. Beş doğru karakter bir kelime sayılır. Düzeltilen yanlış hızı düşürmez ama doğruluğu azaltır.
Sonda en çok karıştırılan harfler, üçüncü denemeden sonra son 12 denemenin grafiği görünür. On karakterden kısa
deneme kaydedilmez, yapıştırma kabul edilmez.

### Davul

[rhythm.ts](../../src/features/play/drums/rhythm.ts), [drum-sounds.ts](../../src/features/play/drums/drum-sounds.ts),
[use-sequencer.ts](../../src/features/play/drums/use-sequencer.ts). Sekiz ses; pedlere dokunarak ya da 1 ile 8
tuşlarıyla. On altı adımlık tablo çalarken de değişir, dört hazır ritim vardır.

Adımları zamanlayıcı değil ses saati çalar: zamanlayıcı 25 milisaniyede bir uyanır ve yalnız önündeki 0,12 saniyeyi
planlar. Sayfa meşgulken gecikse de ritim bozulmaz. Tempo 60 ile 180 arasındadır; sekme gizlenince çalma durur.

Sınırı: tek ritim saklanır, vuruş şiddeti ayarlanmaz.

### Piyano

[use-piano.ts](../../src/features/play/piano/use-piano.ts), [recording.ts](../../src/features/play/piano/recording.ts),
[notes.ts](../../src/features/play/piano/notes.ts). İki oktav; dokunarak, parmağı kaydırarak ya da klavyeyle, birkaç
nota birden. Tuşlar harfe değil klavyedeki yere bağlıdır, Q ve F klavyede aynı parmaklarla çalınır. Telefonda tek
oktav ve oktav düğmesi vardır.

En çok iki dakika kayıt yapılır, süre ilk notayla başlar. Sekme gizlenir ya da sayfadan çıkılırsa o ana kadarki kayıt
saklanır; eskisinin yerine geçtiyse geri alınabilir. Ses örnek değil, üretilmiş bir tondur ve yapay duyulur.

## Kendin yap

### Testler

[score.ts](../../src/features/play/quiz/score.ts), [check.ts](../../src/features/play/quiz/check.ts),
[quiz-editor-page.tsx](../../src/features/play/quiz/quiz-editor-page.tsx). "Hangisisin?" testi hazırlanır ve çözülür.
İlk hâlinde her şık bir sonuca bağlanır ve bir puan verir; "Ayrıntılı puan" açılınca her sonuca 0 ile 3 arası.
Eşitlikte önce yazılan sonuç çıkar: rastgele olsaydı aynı cevaplar iki kişide iki sonuç verirdi.

Düzenleyici eksikleri sayar ama kaydetmeyi engellemez: hiç çıkamayacak sonuç, puan vermeyen şık, boş metin. Cevaplar
saklanmaz, testin eğlence için olduğu sonucun yanında yazar.

Sınırı: "bu sonuç çıkabilir mi" hesabı, soru başına 200 ayrı puan durumuna kadar kesindir; daha büyük testte uyarı
vermez.

### Hikâyeler

[engine.ts](../../src/features/play/story/engine.ts), [check.ts](../../src/features/play/story/check.ts),
[export.ts](../../src/features/play/story/export.ts), [story-file.html](../../src/features/play/story/story-file.html).
Solda sahnelerin listesi, sağda açık sahne. Seçenek bir işaret verebilir, işarete bağlı görünüp gizlenebilir.
Okurken kalınan yer saklanır, bir adım geri dönülür.

Denetim hikâyeyi bütün yollardan gezer: hiç ulaşılamayan sahneyi ve okurun takılacağı yeri bulur. "Anahtar varsa" ile
"anahtar yoksa" yan yanaysa uyarı çıkmaz.

Hikâye iki biçimde iner: tek başına açılan bir web sayfası ya da başka bir Ajanda için JSON. Sayfaya hiçbir metin HTML
olarak girmez; hikâye JSON olarak gömülür ve `textContent` ile yazılır, `<` işaretleri kaçışlıdır.

Sınırları: seçeneklerin sırası değiştirilemez. İnen sayfanın içindeki oynatıcı, `engine.ts`teki kuralların sade
JavaScript kopyasıdır; biri değişince öbürü de değişmelidir. Aynı hikâyeyi ikisinde yürüten bir test bunu yakalar.

### Görsel şaka

[layout.ts](../../src/features/play/meme/layout.ts), [picture.ts](../../src/features/play/meme/picture.ts),
[templates.ts](../../src/features/play/meme/templates.ts). Kendi görselin ya da bu uygulama için çizilmiş dört sahne,
en çok sekiz yazı. Yazılar sürüklenir ya da ok tuşlarıyla taşınır. Önizleme ile inen PNG aynı tuvaldir, ikisi
ayrışamaz. Görsel cihazdan çıkmaz.

Sınırları: taslak saklanmaz. Uzun kenar en çok 1600 pikseldir. HEIC, SVG ve 25 MB üstü dosyalar alınmaz. İnternetteki
bilinen şaka görselleri başkasının olduğu için yoktur.

### Uyum hesabı

[compatibility.ts](../../src/features/play/match/compatibility.ts). İki addan 0 ile 100 arası bir yüzde ve harfler
hakkında kısa bir yorum. Rastgele değildir: harfler küçültülür, işaretler atılır, sıralanır; aynı iki ad hangi sırayla
yazılırsa yazılsın aynı sonucu verir. Yalnız eğlence olduğu sonucun yanında yazar, adlar kaydedilmez.

## Kısa ara

[break-page.tsx](../../src/features/play/break/break-page.tsx). Üstte bağlantı istemeyen bir mola önerisi, altında bir
kedi fotoğrafı ve bir şaka. İkisi dış servistir, ayrı ayrı açılır ([nasıl çalıştığı](../mimari.md#dışarıdan-veri)).
Kedi resmi `<img>` ile doğrudan gelir ve saklanmaz. Şakalar İngilizcedir ve yalnız `dev` (yazılım) kategorisindendir;
servisin öbür kategorilerinde herkese uygun olmayanlar var.

## Önemli kararlar

- **Ayrı bölüm.** Alternatifi oyunları ayrı bir uygulama yapmak. Artısı: aynı kabuk, yedek ve tema; iki uygulama
  bakılmaz. Eksisi: ajandanın konusunu genişletir. Bu yüzden sekmesi en sondadır, telefonda "Diğer"in altındadır ve
  kodu yalnız açılınca iner.
- **Oyun motoru kütüphanesi yok.** Alternatifi Phaser gibi bir çatı. Artısı: koşu 12 kB, öbürleri sıradan React
  bileşeni. Eksisi: çarpışma ve ses planlaması elle yazıldı.
- **Hazır satranç motoru yok.** En bilineninin GPL lisansı uygulamayı da bağlardı. Eksisi: rakip kulüp oyuncusunu
  yenmez.
- **Sesler üretilir.** Alternatifi ses dosyası. Artısı: indirilecek dosya ve lisans yok. Eksisi: yapay duyulur.
- **Bilinen karakter ve melodi yok.** Dinozor, hikâye, metinler ve çizimler bu uygulama için yapıldı.

## Bilinen sınırlar

- Ses, sürükleme, çoklu dokunma, tuval ve Worker gerçek bir tarayıcıda denenmedi; testler kuralları ve ekranı jsdom'da
  sınar. Plan: [A1](../yol-haritalari/uygulamanin-eksikleri.md#a1-gerçek-tarayıcıda-test).
- Oyun başına yukarıda yazılanlar. Kapatma sırası: [L2](../yol-haritalari/uygulamanin-eksikleri.md#l2-molanın-kenarları).

## Nasıl genişletilir

**Yeni oyun:**

1. `src/features/play/<ad>/engine.ts`: kuralları saf işlev olarak yaz, rastgeleliği parametreyle al, testini koy.
2. `<ad>-page.tsx`: `GamePage` ile başla; `help` metni ve klavye yolu zorunlu say.
3. Sonucu tutulacaksa [schema.ts](../../src/db/schema.ts)teki `games` listesine adını ekle ve oyun bitince olay
   işleyicisinden `addPlay` çağır. Tablo değişmediği için yeni `version` gerekmez.
4. [routes.tsx](../../src/app/routes.tsx)e adresi, [play-list.ts](../../src/features/play/play-list.ts)e satırı ekle.
   İçindekiler ve hesap çubuğu kendiliğinden tanır.
5. Adresi [routes.test.tsx](../../src/test/routes.test.tsx) listesine yaz.

**Yeni yazma metni:** `texts.ts`e ekle; `texts.test.ts` uzunluğu ve klavyede olmayan işaretleri denetler.

**Yeni ritim ya da ses:** `rhythm.ts`teki `presets` ve `voices`; sesin kendisi `drum-sounds.ts`te.

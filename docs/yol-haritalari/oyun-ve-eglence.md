# Oyun ve eğlence

Bu 13 proje sunucu istemez, teknik engeli de yoktur. Dışarıda kalmalarının nedeni konu: gün boyu
açık duran bir ajandada oyun, uygulamanın sakinliğini bozar.

## Önerilen ev: ayrı bir uygulama

Hepsi tek bir küçük uygulamada toplanabilir; Ajanda'nın iskeleti (Vite, React Compiler, Oxlint, Vitest,
`src/ui`) oraya kopyalanır. Boyu ortadır.

1. `src/features/<oyun>/` altında üç parça: `engine.ts` (kurallar), `engine.test.ts`, `<oyun>-page.tsx`.
2. Kurallar saf işlevdir: `(durum, hamle) => durum`. React yalnız çizer. Rastgelelik dışarıdan verilir ki
   testte aynı oyun yeniden kurulabilsin.
3. Ortak kabuk: puan tablosu (Dexie), ses aç kapa, duraklat, klavye yardımı.
4. Sırası: önce sıra tabanlılar (46, 44, 14), sonra ses (21, 39), sonra gerçek zamanlı (20), en son satranç (12).

**Seçim:** Hamle durumları için `useReducer` yeter. XState çok aşamalı oyunlarda (Blackjack) geçerli hamleleri
çizmeyi kolaylaştırır, ama küçük oyunlara ağırdır.

## Sıra tabanlı

### 46 Tic Tac Toe

- **Neden dışarıda:** Oyun.
- **Nereye girer:** Oyun uygulamasının ilk oyunu; iskelet bununla denenir.
- **Adımlar:**
  1. Dokuz hücrelik dizi, kazanan denetimi, beraberlik.
  2. Bilgisayar: minimax. Kolay seviyede arada bilerek hata yapar.
  3. Geri alma ve hamle geçmişi.
  4. Izgara ok tuşlarıyla gezilir, her hücre "2. satır 3. sütun, boş" diye okunur.
- **Seçim:** 9 hücrede minimax anında biter; açılış kitaplığı ya da kısıtlı derinlik gerekmez.
- **Boy:** küçük. **Bitti:** testte minimax bütün olası oyunlarda hiç kaybetmiyor.

### 44 Rock-Paper-Scissors

- **Neden dışarıda:** Oyun.
- **Nereye girer:** Oyun uygulaması.
- **Adımlar:**
  1. Kazanma tablosu veri olarak; "taş, kâğıt, makas, kertenkele, Spock" aynı kodla çalışır.
  2. `crypto.getRandomValues` ile seçim (`lib/random.ts`teki işlev taşınır).
  3. İkinci seviye: son hamlelerine bakıp tahmin eden rakip.
- **Seçim:** Eşit olasılıklı rakip adildir ama sıkıcıdır; tahmin eden rakip oyunu ilginç kılar, kuralı açıkça yazılmalı.
- **Boy:** küçük. **Bitti:** 10.000 turluk testte her seçim eşit çıkıyor.

### 14 Color Guessing Game

- **Neden dışarıda:** Oyun.
- **Nereye girer:** Oyun uygulaması. HEX ve RGB çevirileri `lib/color.ts`te hazır.
- **Adımlar:**
  1. Rastgele bir renk, altı seçenek, HEX ya da RGB yazısı.
  2. Yanlış seçenekler OKLCH'te doğru renge yakın seçilir; uzaklık zorluğu belirler.
  3. Renk körlüğü için ikinci kip: yazıdan renge değil, renkten yazıya.
- **Seçim:** Seçenekleri RGB'de rastgele üretmek kolaydır ama bazı turlar anlamsız kolay, bazıları imkânsız olur.
- **Boy:** küçük. **Bitti:** iki seçenek hiçbir turda ayırt edilemeyecek kadar yakın değil.

### 5 Blackjack Game

- **Neden dışarıda:** Oyun. Ayrıca kumar oyunudur; gerçek ya da satın alınan para hiçbir biçimde girmez.
- **Nereye girer:** Oyun uygulaması, puansız ya da sanal jetonla.
- **Adımlar:**
  1. Deste, Fisher-Yates karıştırma, asın 1 ya da 11 sayılması.
  2. Tur aşamaları ayrı durum: dağıtım, oyuncu, kurpiyer, sonuç.
  3. İkiye katlama ve bölme; sigorta en son.
  4. Kart görselleri SVG ile kendin çizilir, ekran okuyucuya "kupa kızı" diye okunur.
- **Seçim:** Aşamalar için XState burada değer katar: "dağıtım sırasında kart iste" gibi geçersiz hamle hiç kurulamaz.
- **Boy:** orta. **Bitti:** asların bütün birleşimleri testte.

### 12 Chess Game

- **Neden dışarıda:** Oyun, listedeki en büyük oyun.
- **Nereye girer:** Oyun uygulamasının son oyunu ya da kendi başına bir uygulama.
- **Adımlar:**
  1. Kurallar `chess.js` (1.4.0, BSD-2) ile: geçerli hamle, şah, rok, geçerken alma.
  2. Tahta `react-chessboard` (5.12.4) ya da kendi ızgaran; klavyeyle kare seçme şart.
  3. Rakip: Stockfish Worker içinde. Paketi GPL-3.0'dır; dağıtılan uygulamanın lisansını etkiler.
  4. PGN içe ve dışa aktarma, hamle listesi, saat.
- **Seçim:** GPL istenmiyorsa üç dört hamle derinliğinde kendi alfa-beta aramanı yaz. Zayıf oynar ama lisans derdi yoktur.
- **Boy:** büyük. **Bitti:** rakip düşünürken arayüz donmuyor; `chess.js` olmadan kural yazılmadı.

## Gerçek zamanlı ve ses

### 20 Dinosaur Game

- **Neden dışarıda:** Oyun. Chrome'un oyunu ve çizimi Google'ındır; karakter ve engeller kendin tasarlanır.
- **Nereye girer:** Oyun uygulaması.
- **Adımlar:**
  1. Canvas ve `requestAnimationFrame`; fizik sabit zaman adımıyla, 60 ve 144 Hz ekranda aynı hız.
  2. Kare başına React durumu değişmez, bileşen yalnız puanı ve bitişi bilir.
  3. Çarpışma için dikdörtgenler, zıplama tamponu (yere değmeden az önce basılan tuş sayılır).
  4. Sekme gizlenince duraklar.
- **Seçim:** DOM öğeleriyle de yapılır ama hareketli engeller arttıkça takılır; canvas daha düzgündür, erişilebilirliği
  ayrıca düşünülür (yavaş kip, tek tuş).
- **Boy:** orta. **Bitti:** bir dakikalık oyunda kare atlaması ölçüldü.

### 21 Drum Kit

- **Neden dışarıda:** Müzik oyuncağı, ajandada işi yok.
- **Nereye girer:** Oyun uygulamasında "Sesler" bölümü; 39 ile aynı ses motorunu kullanır.
- **Adımlar:**
  1. Web Audio ile sesleri üret ya da CC0 örnekler kullan; `<audio>` etiketi gecikir.
  2. Tuşlar ve dokunma `pointerdown` ile; `keydown`ın tekrarı yok sayılır.
  3. On altı adımlık dizici: zamanlama `setInterval` ile değil, ses saatine göre ileriye planlanır.
- **Seçim:** Tone.js (15.1.22) dizici ve zamanlamayı hazır verir ama tek davul için büyüktür. Önerim düz Web Audio ile
  başlayıp dizicide Tone.js'e geçmek.
- **Boy:** küçük, diziciyle orta. **Bitti:** iki el aynı anda basınca iki ses de çıkıyor.

### 39 Piano App

- **Neden dışarıda:** Müzik oyuncağı.
- **Nereye girer:** 21 ile aynı bölüm.
- **Adımlar:**
  1. İki oktav, bilgisayar klavyesi eşlemesi; `event.code` kullanılır ki Türkçe Q ve F'de aynı tuşlar kalsın.
  2. Nota başına osilatör ve zarf (attack, release); bırakınca tıklama sesi çıkmaz.
  3. Kayıt ve çalma: zaman damgalı nota listesi olarak.
  4. İstenirse Web MIDI ile gerçek klavye.
- **Seçim:** Örneklenmiş piyano sesi gerçekçidir ama birkaç megabayttır; osilatör anında yüklenir, sesi yapaydır.
- **Boy:** orta. **Bitti:** sekme değişince asılı kalan nota yok.

## Eğlence

### 33 Love Calculator App

- **Neden dışarıda:** Eğlence; sonucu gerçek değil.
- **Nereye girer:** Oyun uygulaması, şaka olduğu ekranda yazılı.
- **Adımlar:**
  1. İki addan her zaman aynı sonucu veren hesap (adların harflerinden özet).
  2. Büyük küçük harf, boşluk ve sıra sonucu değiştirmez; Türkçe harfler için `lib/text.ts`.
  3. Sonuç kartını görsel olarak paylaşma.
- **Seçim:** Rastgele yüzde yerine sabit sonuç daha inandırıcı bir şakadır, test edilmesi de kolaydır.
- **Boy:** küçük. **Bitti:** "Işık" ve "IŞIK" aynı sonucu veriyor, adlar hiçbir yere kaydedilmiyor.

### 91 Personality Quiz Maker

- **Neden dışarıda:** Eğlence. Psikolojik değerlendirme gibi sunulmaz.
- **Nereye girer:** Oyun uygulaması; paylaşım istenirse 99'un (anket) altyapısı.
- **Adımlar:**
  1. Şema: sonuçlar, sorular, her şıkkın hangi sonuca kaç puan verdiği.
  2. Düzenleyici ve anında deneme.
  3. Eşitlikte ne olacağı kuralı ve hiç ulaşılamayan sonuç uyarısı.
  4. Paylaşım: test, sıkıştırılıp adresin `#` kısmına yazılır; sunucu istemez, uzunluk sınırlıdır.
- **Seçim:** Adrese gömmek bedavadır ama uzun testte adres şişer; o noktada sunucu gerekir.
- **Boy:** orta. **Bitti:** her sonuca en az bir yanıt yoluyla ulaşılıyor, düzenleyici bunu denetliyor.

### 92 Meme Generator

- **Neden dışarıda:** Eğlence. Bilinen şablonların çoğu teliflidir, uygulamayla dağıtılmaz.
- **Nereye girer:** Oyun uygulaması. Kariyer › Fotoğraf'taki kırpma ve indirme kodu kaynak olur.
- **Adımlar:**
  1. Kullanıcı kendi görselini yükler, dosya cihazda kalır.
  2. Canvas üzerinde yazı: konturlu, satır kıran, sürüklenen kutular. Aynı konum klavyeden de verilir.
  3. PNG indirme, `navigator.share` ile paylaşma.
- **Seçim:** Yazıyı HTML ile gösterip kaydederken canvas'a çizmek düzenlemeyi kolaylaştırır ama iki çizim
  zamanla ayrışır. Baştan canvas daha güvenli.
- **Boy:** orta. **Bitti:** indirilen görsel ekrandakinin aynısı.

### 85 Interactive Story Builder

- **Neden dışarıda:** Eğlence.
- **Nereye girer:** Kendi başına bir uygulama; 90 bunun oynatıcısı olur.
- **Adımlar:**
  1. Veri: sahneler, seçimler, koşullar (bayrak ve sayaç).
  2. Düzenleyici: önce liste görünümü; harita görünümü `@xyflow/react` ile sonra.
  3. Denetim: çıkışı olmayan ya da ulaşılamayan sahneler.
  4. Tek HTML dosyası olarak dışa aktarma.
- **Seçim:** Ink dilini (`inkjs` 2.4.1) kullanmak yazarlar için güçlüdür ve oyun motorlarıyla uyumludur; görsel
  düzenleyici ise başlangıçta daha kolaydır.
- **Boy:** büyük. **Bitti:** dışa aktarılan hikâye uygulama olmadan açılıyor.

### 90 Text-based Adventure Game

- **Neden dışarıda:** Oyun.
- **Nereye girer:** 85'in oynatıcısı ya da Ink ile yazılmış tek hikâye.
- **Adımlar:**
  1. Hikâye önce kâğıtta: on beş yirmi sahne, üç son.
  2. Ink dosyası, `inkjs` ile React'te oynatma.
  3. Kayıt: tek düğme, kaldığı yerden sürme; geçmiş metin yukarı kaydırılınca okunur.
  4. Yeni metin ekran okuyucuya `aria-live` ile bildirilir, odak seçimlere gider.
- **Seçim:** Serbest yazılan komut ("kapıyı aç") Türkçe ekleri yüzünden zordur; seçimli hikâye daha az hayal kırıklığı yaratır.
- **Boy:** orta; asıl iş yazmak. **Bitti:** üç sona da testte ulaşılıyor.

Paket sürümleri ve lisansları 28 Aralık 2026'da npm'den alındı.

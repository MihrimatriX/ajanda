# Konusu ayrı olanlar

Bu 8 proje yapılabilir ama ajandanın konusu değildir. Bir kısmının içeri girebilecek küçük bir çekirdeği
var; önce o yazıldı.

### 43 Recipe App

- **Neden dışarıda:** Yemek tarifi ayrı bir uygulama konusu.
- **Nereye girer:** Küçük çekirdek: Defter'de "tarif" etiketli not ve malzemeleri Bugün'e alışveriş görevi
  olarak aktarma. Tamamı ayrı uygulama.
- **Adımlar:**
  1. Notta "Malzemeler" başlığı altındaki listeyi görevlere çeviren düğme.
  2. Ayrı uygulama: tarif, malzeme (miktar, birim, ad), adım tabloları; kişi sayısına göre miktar çarpma.
  3. Pişirme kipi: ekran kapanmaz (Screen Wake Lock), büyük yazı, adım zamanlayıcısı.
  4. Haftalık plan ve birleşik alışveriş listesi; aynı malzeme toplanır.
- **Seçim:** TheMealDB hazır tarif verir; test anahtarı `1` denemek içindir, yayında destekçi anahtarı ister (10
  sterlin). İçeriği İngilizcedir; kendi tariflerini yazmak bu yüzden daha kullanışlı.
- **Boy:** çekirdek küçük, uygulama büyük. **Bitti:** "2 su bardağı" ile "200 ml" yan yana toplanmıyor, ayrı duruyor.

### 82 Workout Planner

- **Neden dışarıda:** Set ve ağırlık takibi ayrı bir uygulama konusu. "Bugün spor yaptım" demek için Bugün'deki
  alışkanlıklar yetiyor.
- **Nereye girer:** Ayrı uygulama; telefon öncelikli.
- **Adımlar:**
  1. Hareket listesi: free-exercise-db 800'den fazla hareketi, herkese açık (Unlicense) JSON olarak verir; adlar
     İngilizcedir, Türkçeleri eklenir.
  2. Program: gün, hareket, set, tekrar, dinlenme.
  3. Antrenman ekranı: tek elle kullanılır, son seferki ağırlık hazır gelir, dinlenme sayacı.
  4. Gelişim: hareket başına en iyi set ve haftalık hacim; `ui/charts` taşınır.
- **Seçim:** Telefon için React Native (Expo) dinlenme bitince kilit ekranında haber verebilir; web uygulaması bunu
  güvenilir yapamaz. Önerim bu yüzden mobil.
- **Boy:** büyük. **Bitti:** salonda ağ yokken bütün antrenman kaydedilebiliyor.
- **Dikkat:** Sağlık ya da kilo hedefi önerisi verilmez, yalnız kullanıcının yazdığı takip edilir.

### 97 Podcast Player with Transcripts

- **Neden dışarıda:** Dinleme ayrı bir uygulama konusu.
- **Nereye girer:** Ayrı uygulama. Ajanda'ya uyan parça, dinlerken Defter'e zaman damgalı not almaktır (62 ile aynı fikir).
- **Adımlar:**
  1. RSS okuma; çoğu akış tarayıcıdan okunmaya kapalıdır, ince sunucu gerekir.
  2. Oynatıcı: hız, 15 saniye ileri geri, kaldığı yer, Media Session ile kilit ekranı düğmeleri.
  3. Metin: akıştaki `podcast:transcript` etiketinden (SRT, VTT ya da JSON olabilir); çalan cümle vurgulanır,
     cümleye basınca oraya gidilir.
  4. Metni olmayan bölümde bu açıkça yazılır, uydurulmaz.
- **Seçim:** Eksik metni konuşma tanımayla üretmek mümkün ama bir saatlik bölüm için pahalı ya da yavaştır. İlk
  sürümde yalnız yayıncının verdiği metin.
- **Boy:** büyük. **Bitti:** sayfa değişince ses kesilmiyor.

### 69 E-commerce Shopping Cart

- **Neden dışarıda:** Mağaza ve ödeme ister. Ödemesiz sepeti "alışveriş" diye göstermek sahte sonuç olurdu.
- **Nereye girer:** Ayrı uygulama ya da portföy çalışması; "deneme mağazası" olduğu açıkça yazılır.
- **Adımlar:**
  1. Next.js 16 ile ürün listesi ve ayrıntı sunucuda çizilir.
  2. Sepet: adet, varyant, `useOptimistic`; giriş yapınca misafir sepetiyle birleşme.
  3. Fiyat ve stok her zaman sunucuda yeniden hesaplanır, istemciden gelen tutara güvenilmez.
  4. Ödeme sağlayıcının deneme (sandbox) ortamı ve barındırılan ödeme sayfası; kart numarası uygulamaya hiç girmez.
  5. Sonuç, yönlendirmeye değil sağlayıcının bildirimine (webhook) göre yazılır.
- **Seçim:** Stripe'ın desteklediği ülkeler arasında Türkiye yok; Türkiye'deki işletme için iyzico ya da PayTR gibi
  yerel bir sağlayıcı bakılmalı (koşulları doğrulanmadı).
- **Boy:** büyük. **Bitti:** aynı bildirim iki kez gelince sipariş iki kez oluşmuyor.
- **Dikkat:** Gerçek satış mesafeli satış sözleşmesi ve KVKK metni ister; bunlar bir hukukçunun işidir.

### 58 Typing Speed Test

- **Neden dışarıda:** Günlük işle bağı yok.
- **Nereye girer:** Oyun uygulaması ([oyun-ve-eglence.md](oyun-ve-eglence.md)) ya da Kartlar'da "yazarak çalış" kipi:
  cevabı yazarsın, hem bilgini hem hızını görürsün.
- **Adımlar:**
  1. Türkçe metinler: telifsiz ya da kendi yazdığın; Q ve F klavye ayrımı.
  2. Ölçüm `performance.now()` ile; dakikadaki kelime = doğru karakter / 5 / dakika.
  3. Yanlış yapılan harfler ve bigram ısı haritası.
  4. Girdi tek bir gizli `<textarea>` üzerinden; bileşik tuşlar (^, ¨) `compositionend` ile doğru sayılır.
- **Seçim:** `keydown` dinlemek kolaydır ama bileşik tuşlarda ve telefonda bozulur; `beforeinput` ve `textarea` daha sağlamdır.
- **Boy:** orta. **Bitti:** "â" ve "ê" tek hata olarak sayılmıyor.

### 41 Random User Generator

- **Neden dışarıda:** Sahte kişi üretmenin ajandada kullanım yeri yok.
- **Nereye girer:** Geliştirme aracı olarak `src/db/sample.ts`in yanına: çok kayıtla hız denemesi.
- **Adımlar:**
  1. `npm run dev` altında çalışan `?doldur=5000` anahtarı; üretim derlemesine girmez.
  2. Tohumlu rastgelelik: aynı tohum aynı kayıtları verir.
  3. 5.000 görev ve 2.000 notla açılış ve arama süresi ölçülür (bkz. "Çok kayıtla hız").
- **Seçim:** Faker geniş bir hazır veri kümesi verir, Türkçesi vardır; birkaç alan için kendi küçük listen yeter.
- **Boy:** küçük. **Bitti:** üretim paketinde bu koddan iz yok.

### 26 Glassmorphism Animation Form

- **Neden dışarıda:** Bir iş değil, görsel stil denemesi. Bulanık cam yüzeyler ayrıca "basılı ajanda" görünümüne
  ters düşer ve yazı karşıtlığını arkadaki görsele bırakır.
- **Nereye girer:** Kişisel sitede bir laboratuvar sayfası.
- **Adımlar:**
  1. `backdrop-filter` ile yüzey; desteklenmeyince opak zemin.
  2. En açık ve en koyu arka planda yazı karşıtlığını ölç, gerekirse arkaya düz renk katmanı koy.
  3. Hareket yalnız `transform` ve `opacity`; `prefers-reduced-motion` ve `prefers-reduced-transparency` için düz hâl.
- **Seçim:** Canvas ya da WebGL kırılma etkisi daha etkileyicidir ama form gibi okunması gereken bir yerde gereksiz.
- **Boy:** küçük. **Bitti:** en kötü arka planda bile yazı 4,5:1 karşıtlığı tutuyor.

### 27 Google.com Clone

- **Neden dışarıda:** Başka bir markanın kopyası. Adı, logosu ve görünümü birebir kullanılırsa taklit sayfa gibi durur.
- **Nereye girer:** Öğretici yanı zaten içeride: hesap çubuğu tek kutudan arama, hesap ve komut yapıyor. Eksik olan not
  ve görev araması [uygulamanin-eksikleri.md](uygulamanin-eksikleri.md) içinde.
- **Adımlar:**
  1. Hesap çubuğuna kayıt araması.
  2. "Web'de ara" satırı: yazılanı kullanıcının seçtiği arama motorunda yeni sekmede açar.
  3. Arama sonucu sayfası istenirse kendi adı ve görünümüyle, kendi kayıtların üzerinde.
- **Seçim:** Düzeni öğrenmek için kopyalamak iyi bir alıştırmadır; yayınlanacaksa marka öğeleri çıkarılır.
- **Boy:** küçük. **Bitti:** hiçbir ekranda başka markanın adı ya da logosu yok.

## Kaynaklar

28 Aralık 2026'da okundu:

- TheMealDB: <https://themealdb.com/documentation>
- free-exercise-db: <https://github.com/yuhonas/free-exercise-db>
- Stripe'ın ülkeleri: <https://stripe.com/global>

`podcast:transcript` etiketinin biçim listesi kendi belgesinden okunmadı:
<https://github.com/Podcastindex-org/podcast-namespace/blob/main/docs/tags/transcript.md>.

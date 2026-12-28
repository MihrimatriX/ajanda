# Dışarıdan veri isteyenler

Bu 13 projenin ortak yanı, gösterecekleri bilginin başkasının sunucusunda durması. Ajanda'nın bugünkü
sözü "kayıtların bu cihazdan çıkmaz, ağ olmadan da iş görür". Bu yüzden hiçbiri içeri alınmadı ve
yerlerine sahte sonuç konmadı.

Koşullar 28 Aralık 2026'da kaynağından okundu; kaynaklar en alttadır. Okunamayanların yanında
"doğrulanmadı" yazar.

## Ortak ilk iş: dış veri katmanı

Aşağıdakilerden ilki yapılmadan önce bir kez kurulur, sonrakiler üstüne oturur. Boyu ortadır.

1. `src/lib/remote.ts`: adresi, Zod şemasını ve zaman aşımını alan tek bir `fetch` işlevi. Gelen veri
   şemadan geçmeden bileşene ulaşmaz.
2. `db.ts`e `version(2)` ile `remoteCache` tablosu: `key`, `value`, `fetchedAt`. Ağ yoksa son bilinen
   değer, alındığı saatle birlikte gösterilir.
3. Ayarlar'a "Dış veri" bölümü. Her servis ayrı ayrı ve kapalı başlar; yanında kime hangi bilginin
   gittiği yazar (IP adresi, seçilen şehir, arama metni).
4. Üç durumun tasarımı: yükleniyor, eski değer gösteriliyor, hiç alınamadı.
5. Testte ağa çıkılmaz; yanıtlar `msw` ile verilir (3.0.13).

**Seçim:** Bir iki servis için bu katman yeter. Üçüncüden sonra TanStack Query (5.109.0) mantıklıdır:
yeniden deneme, eskime süresi ve istek birleştirme hazır gelir. Eksisi, Dexie'nin canlı sorgusunun
yanına ikinci bir veri akışı koymasıdır.

**Anahtar kuralı:** İstemcide duran anahtar gizli değildir; ağ sekmesinde görünür. Anahtar isteyen her
servis için önce [sunucu-isteyenler.md](sunucu-isteyenler.md) içindeki ince sunucu gerekir.

## Anahtarsız başlanabilenler

### 47 Weather App

Dışarıda, çünkü hava verisi başkasının sunucusundan gelir.

- **Gereken:** Open-Meteo. Anahtar istemez; ticari olmayan kullanımda ücretsizdir, sınırı günde
  10.000, saatte 5.000, dakikada 600 istektir. Veri CC BY 4.0 lisanslıdır, kaynağı yazmak gerekir.
- **Nereye girer:** Bugün sayfasının başlığına tek satır: "14°, öğleden sonra yağmur". Ayrı sayfa değil.
- **Adımlar:**
  1. Dış veri katmanı.
  2. Ayarlar'da şehir araması (Open-Meteo'nun yer arama adresi). Konum izni istenmez, şehir elle seçilir.
  3. Güncel sıcaklık ve on iki saatlik yağış olasılığı; saat başı bir istek.
  4. Hava kodlarını Türkçe cümleye çeviren saf işlev ve testi.
- **Seçim:** MGM'nin herkese açık, belgeli bir API'si bulunamadı (doğrulanmadı). Anahtar isteyen
  servisler sunucu ister, bu iş için gereksizdir.
- **Boy:** küçük (katman hazırsa). **Bitti:** ağ kapalıyken son bilinen değer ve saati görünüyor.
- **Dikkat:** Uygulama ticari olursa Open-Meteo'nun ücretli planı gerekir.

### 73 Animated Weather Dashboard

47 ile aynı veriyi kullanır, bu yüzden aynı nedenle dışarıda.

- **Gereken:** 47'nin tamamlanmış hâli.
- **Nereye girer:** Bugün'deki hava satırına basınca açılan `/hava` sayfası.
- **Adımlar:**
  1. Yedi günlük tahmin ve saatlik sıcaklık eğrisi; mevcut `ui/charts` bileşenleri yeter.
  2. Hareket olarak yalnız eğrinin çizilişi ve gün değişimi (`<ViewTransition>`).
  3. `prefers-reduced-motion` açıkken hareketsiz hâl.
- **Seçim:** Yağmur ve bulut canlandırması için canvas kullanılabilir. Dikkat çeker ama pil yer ve
  "basılı ajanda" görünümüne uymaz; önerim eğriyle yetinmek.
- **Boy:** orta. **Bitti:** hareket kapalıyken de bütün bilgi okunuyor.

### 74 Crypto Price Tracker

Dışarıda, çünkü canlı fiyat servisi ister.

- **Gereken:** CoinGecko. Anahtarsız uç, IP başına paylaşılan havuzdan dakikada yaklaşık 5 istek verir
  ve kaynak göstermeyi şart koşar. Ücretsiz Demo anahtarı sınırı yükseltir ama anahtar sunucuda durmalıdır.
- **Nereye girer:** Para › Kur sayfasına ikinci bir liste: elle yazılan kurların yanında, kaynağı belli
  kripto kurları.
- **Adımlar:**
  1. Dış veri katmanı; istek yalnız sayfa açıkken ve en sık beş dakikada bir.
  2. Kullanıcının seçtiği en çok on para; fiyat ve son bir günlük değişim.
  3. "Elimde şu kadar var" alanı ve lira karşılığı.
- **Seçim:** Borsaların kendi uçları daha sık güncellenir ama her biri ayrı biçimdedir ve tarayıcıdan
  erişime çoğu zaman kapalıdır (doğrulanmadı).
- **Boy:** küçük. **Bitti:** sınır aşılınca (429) hata yerine son fiyat ve saati görünüyor.
- **Dikkat:** Alım satım önerisi ya da "al/sat" rengi konmaz, yalnız bilgi gösterilir.

### 28 GitHub Profile Finder

Dışarıda, çünkü GitHub'ın servisine bağlıdır.

- **Gereken:** GitHub REST API. Kimliksiz IP başına saatte 60, kimlikle 5.000 istek.
- **Nereye girer:** Kariyer › CV sayfasına "GitHub'dan projeleri al" düğmesi. Tek başına profil arama
  sayfası bu uygulamada işe yaramaz.
- **Adımlar:**
  1. Kullanıcı adını al, `/users/{ad}/repos` yanıtından herkese açık depoları listele.
  2. Kullanıcı işaretlediklerini CV'nin projeler bölümüne aktarır; metin elle düzenlenir.
  3. Yanıttaki kalan istek başlığını okuyup sınır dolunca ne zaman açılacağını yaz.
- **Seçim:** GraphQL tek istekte daha çok bilgi verir ama kimliksiz çalışmaz. Kimliksiz REST yeterlidir.
- **Boy:** küçük. **Bitti:** olmayan kullanıcı, boş profil ve dolmuş sınır ayrı ayrı anlatılıyor.

### 11 Cat Generator App

Dışarıda, çünkü resimler başkasının servisinden gelir ve ajandada bir işi yoktur.

- **Gereken:** Kedi resmi veren herkese açık servisler var (thecatapi.com, cataas.com); güncel
  sınırları ve lisansları doğrulanmadı.
- **Nereye girer:** Odak'ın mola ekranına, istenirse açılan "Molada bir kedi" seçeneği.
- **Adımlar:**
  1. Servisin koşullarını ve resim lisansını oku.
  2. Dış veri katmanından tek resim; genişlik ve yükseklik baştan ayrılır ki sayfa zıplamasın.
  3. Anlamlı `alt` metni ("Rastgele kedi fotoğrafı") ve resim gelmezse sessizce gizlenme.
- **Seçim:** Ağ istemeyen yol, izinli yirmi otuz fotoğrafı uygulamayla dağıtmaktır. Daha öngörülebilir,
  ama paketi büyütür. Önerim bu.
- **Boy:** küçük. **Bitti:** ayar kapalıyken hiç istek çıkmıyor.

### 13 Chuck Norris Joke Generator

Dışarıda, çünkü şakalar başkasının servisinden ve İngilizce gelir.

- **Gereken:** chucknorris.io uzun süredir herkese açık bir servis; bugünkü koşulları doğrulanmadı.
- **Nereye girer:** 11 ile aynı yer: mola ekranı.
- **Adımlar:**
  1. Servisin çalıştığını ve koşullarını doğrula.
  2. Mola başına bir istek, 11'in ayarıyla aynı aç kapa.
  3. İçerik süzgeci: servis kategori veriyorsa uygunsuz olanları dışarıda bırak.
- **Seçim:** Kendi yazacağın elli kısa Türkçe mola cümlesi, ağ ve çeviri sorunu olmadan aynı işi görür.
  Önerim bu; o zaman 11 ile birleşir.
- **Boy:** küçük. **Bitti:** mola ekranı ağ olmadan da eksik görünmüyor.

### 9 Breaking Bad Characters

Dışarıda, çünkü tek bir dizinin karakter listesidir. Üstelik bu işte hep kullanılan
breakingbadapi.com'un kapandığı yazılıyor (kaynak bir geliştirici yazısı, servisin kendi duyurusu değil).

- **Gereken:** Yaşayan bir kaynak. Dizi ve oyuncu bilgisi için TMDB kullanılabilir (bkz. 25).
- **Nereye girer:** Kendi başına girmez; 25 yapılırsa bir yapımın oyuncu listesi olarak onun içine düşer.
- **Adımlar:**
  1. 25'in kendisi.
  2. Yapım sayfasına oyuncu ve karakter listesi, arama ve süzme.
- **Seçim:** Ders amaçlı yapılacaksa karakterleri kendin yazdığın bir JSON dosyası yeterlidir. Dizinin
  görselleri telifli olduğu için dağıtılmaz.
- **Boy:** küçük (25'ten sonra). **Bitti:** karakter araması 25'in içinde çalışıyor.

## Önce ince sunucu isteyenler

### 25 Film Finder

Dışarıda, çünkü film servisi anahtar ister ve anahtar tarayıcıda duramaz.

- **Gereken:** TMDB anahtarı. Ticari olmayan kullanım ücretsizdir; "This product uses the TMDB API but
  is not endorsed or certified by TMDB." cümlesi ve logoları zorunludur, ticari kullanım ayrı lisans ister.
- **Nereye girer:** Bugün'ün "izlenecekler" listesi ya da ayrı bir `/izle` sekmesi. Sekme eklemek
  telefondaki alt çubuğu etkilemez, "Diğer"in altına düşer.
- **Adımlar:**
  1. İnce sunucuda `/api/film/ara`; anahtar ortam değişkeninde, yanıt önbellekte.
  2. Arama (250 ms bekleme, eski istek `AbortController` ile iptal), sonuç kartı, ayrıntı.
  3. "İzleyeceğim / izledim" kaydı yerel veritabanında; ağ yokken liste yine açılır.
  4. Zorunlu kaynak cümlesi Yardım sayfasında.
- **Seçim:** OMDb daha basittir ama görselleri ve Türkçe başlıkları zayıftır (doğrulanmadı).
- **Boy:** orta. **Bitti:** derlenmiş pakette anahtar araması boş dönüyor.

### 34 Movie App

25 ile aynı iş; ayrı bir uygulama olarak düşünülmedi.

- **Gereken:** 25 ile aynı anahtar ve sunucu.
- **Nereye girer:** 25'in açılış ekranı: arama yapılmadan önce görünen "bu hafta öne çıkanlar".
- **Adımlar:**
  1. 25'i bitir.
  2. Öne çıkanlar listesi, tür süzgeci, sonsuz kaydırma yerine "Daha fazla" düğmesi (klavye ve geri
     düğmesi için daha güvenli).
- **Seçim:** İki ayrı sayfa yerine tek sayfa: arama kutusu boşken keşfet, doluyken bul.
- **Boy:** küçük (25'ten sonra). **Bitti:** geri dönünce liste kaldığı yerde duruyor.

### 30 Image Finder

Dışarıda, çünkü görsel servisleri anahtar ister.

- **Gereken:** İki yol var. Openverse aramanın çoğu için kimlik istemez, kayıtlı anahtar sınırı yükseltir
  (sayılar doğrulanmadı). Unsplash'in anahtarı gizli tutulmalıdır; resimler kendi adresinden gösterilir,
  fotoğrafçıya ve Unsplash'e bağlantı verilir, seçilen resim için indirme adresine istek atılır.
- **Nereye girer:** Defter'de "Görsel ekle" penceresinin bir sekmesi. Önce notlara resim ekleme gerekir
  ([uygulamanin-eksikleri.md](uygulamanin-eksikleri.md), "Notlara resim").
- **Adımlar:**
  1. Notlara resim ekleme.
  2. Openverse ile arama; sonuçta lisans ve sahibi görünür.
  3. Eklenen resmin altına kaynak satırı kendiliğinden yazılır.
- **Seçim:** Openverse ile başlamak sunucuyu gereksiz kılabilir. Unsplash'in görselleri daha tutarlıdır
  ama sunucu ve kuralları iş yükü getirir.
- **Boy:** orta. **Bitti:** kaynağı yazılmamış resim nota eklenemiyor.

### 87 Stock Market Portfolio Tracker

Dışarıda, çünkü canlı borsa verisi ister.

- **Gereken:** Borsa İstanbul verisi sözleşmeyle dağıtılır; gecikmeli veri için de yetkili bir dağıtıcının
  alt dağıtıcısı olmak gerekir. İnternetteki resmî olmayan "ücretsiz BIST API"leri bu yüzden önermiyorum.
- **Nereye girer:** Para › Birikim'in yanına "Portföy" sekmesi.
- **Adımlar:**
  1. Fiyatsız sürüm: alış tarihi, adet, birim fiyat ve komisyon kaydı. Güncel fiyatı kullanıcı yazar,
     yanında yazdığı gün durur (Kur sayfasındaki yöntemin aynısı). Kâr zarar ve dağılım hesaplanır.
  2. Aracı kurumun hesap özetini CSV olarak içe alma.
  3. Lisansı alınmış bir kaynak bulunursa fiyatı oradan çekme.
- **Seçim:** İlk adım sunucusuz ve bugün yapılabilir. ABD borsaları için ücretsiz uçlar var ama görüntüleme
  hakları planlara göre değişir (doğrulanmadı).
- **Boy:** ilk adım orta, canlı fiyat büyük. **Bitti:** kısmi satış, bölünme ve temettü testlerle doğrulandı.
- **Dikkat:** Yatırım önerisi verilmez; yalnız kullanıcının yazdığı hesaplanır.

### 76 AI-Powered News Aggregator

Dışarıda, çünkü hem haber hem yapay zekâ servisi ister.

- **Gereken:** Haber kaynağı. NewsAPI'nin ücretsiz planı yalnız geliştirme içindir (günde 100 istek, 24
  saat gecikme), en ucuz ücretli planı ayda 449 dolardır. Sitelerin kendi RSS akışları daha gerçekçidir,
  ama tarayıcıdan okunmaları çoğu zaman engellidir; ince sunucu okur.
- **Nereye girer:** Ayrı `/haber` sekmesi ya da Bugün'de "okunacaklar" kutusu.
- **Adımlar:**
  1. İnce sunucuda RSS okuyucu: izinli kaynak listesi, 15 dakikalık önbellek.
  2. Uygulamada başlık listesi, okundu işareti, "Defter'e aktar".
  3. Aynı haberi gruplama: önce başlık benzerliği, yapay zekâsız.
  4. İstenirse özet: [yapay-zeka.md](yapay-zeka.md) içindeki ortak uç üzerinden.
- **Seçim:** RSS bedava ve öngörülebilir ama kaynak kaynak eklenir. Toplayıcı servis tek adrestir ama pahalıdır.
- **Boy:** büyük. **Bitti:** yapay zekâ kapalıyken de kullanılabiliyor; her başlık kaynağına bağlı.
- **Dikkat:** Haberin tamamı kopyalanmaz, başlık ve kısa özetle yetinilir.

## Güncel verisi kalmayan

### 17 Corona Tracker

Dışarıda, çünkü dayandığı veri artık güncel değil: Johns Hopkins 10 Mart 2023'te toplamayı bıraktı.
Canlı tablo gibi göstermek yanıltıcı olurdu.

- **Gereken:** Kapanmış veri kümesi arşivden indirilebilir; Dünya Sağlık Örgütü'nün bugünkü yayın sıklığı
  doğrulanmadı.
- **Nereye girer:** Girmez. Yapılacaksa ayrı bir veri görselleştirme çalışması olur.
- **Adımlar:**
  1. Arşivi indirip ülke ve hafta bazında küçült (derleme sırasında çalışan bir betik).
  2. Başlıkta dönemi açıkça yaz: "22 Ocak 2020 ile 10 Mart 2023 arası".
  3. Tek grafik, ülke karşılaştırması ve veri tablosu.
- **Seçim:** Aynı grafik emeği Özet sayfasındaki kendi verilerine harcanırsa daha çok işe yarar. Önerim bu
  projeyi hiç yapmamak.
- **Boy:** orta. **Bitti:** hiçbir yerde "bugün" ya da "canlı" kelimesi geçmiyor.

## Kaynaklar

28 Aralık 2026'da okundu:

- Open-Meteo koşulları: <https://open-meteo.com/en/terms>
- CoinGecko anahtarsız erişim: <https://docs.coingecko.com>
- GitHub REST sınırları: <https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api>
- TMDB soruları: <https://developer.themoviedb.org/docs/faq>
- Unsplash kuralları: <https://help.unsplash.com/api-guidelines/unsplash-api-guidelines>
- NewsAPI fiyatları: <https://newsapi.org/pricing>
- Borsa İstanbul veri dağıtımı: <https://borsaistanbul.com/sss/veri-dagitim-ve-endeks-lisanslama>
- Johns Hopkins duyurusu: <https://hub.jhu.edu/2023/03/10/coronavirus-resource-center-data-hub-ends>
- Breaking Bad API: <https://dev.to/ahmadswalih/never-ever-trust-a-third-party-api-fec>

Openverse bilgisi kendi sitesinden değil, üçüncü bir katalogdan alındı; başlamadan önce
<https://api.openverse.org> okunmalı.

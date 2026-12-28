# Dışarıdan veri isteyenler

Bu 8 projenin ortak yanı, gösterecekleri bilginin başkasının sunucusunda durması. Uygulamada dışarıdan
veri alan dört yer zaten var: hava durumu, GitHub araması, kedi resmi ve şaka. Hepsi anahtarsızdır ve kullanıcı
açmadan çalışmaz. Burada kalanlar ya anahtar, ya ince sunucu, ya da artık olmayan bir kaynak ister. Yerlerine
sahte sonuç konmadı.

Koşullar 28 Aralık 2026'da kaynağından okundu; kaynaklar en alttadır. Okunamayanların yanında
"doğrulanmadı" yazar.

## Hazır olan: dış veri katmanı

Yeni bir servis bunun üstüne oturur; anlatımı [mimari.md](../mimari.md#dışarıdan-veri) içindedir. Eklemek
için:

1. `servicesSchema`ya adını yaz ([schema.ts](../../src/db/schema.ts)), `serviceInfo`ya neye yaradığını ve
   kime ne gittiğini ekle ([services.ts](../../src/db/services.ts)). Ayarlar'daki anahtar kendiliğinden çıkar,
   kapalı başlar.
2. Yanıtın Zod şemasını ve `fetchJson` çağrısını bölümün kendi dosyasına koy.
3. Sayfada `useRemote` ile oku, kapalıyken `ServiceGate` göster, altına `SourceLine` ile kaynağı yaz.
4. Testte ağa çıkılmaz; sahte yanıtı [outside.ts](../../src/test/outside.ts) içindeki `mockServices`e ekle.

**Seçim:** Dört servis için bu ince katman yetti. Yeniden deneme, sayfalama ya da istek birleştirme gerekirse
TanStack Query (5.109.0) mantıklıdır. Eksisi, Dexie'nin canlı sorgusunun yanına ikinci bir veri akışı koymasıdır.

**Anahtar kuralı:** İstemcide duran anahtar gizli değildir; ağ sekmesinde görünür. Anahtar isteyen her
servis için önce [sunucu-isteyenler.md](sunucu-isteyenler.md) içindeki ince sunucu gerekir.

## Anahtarsız başlanabilen

### 74 Crypto Price Tracker

Dışarıda, çünkü canlı fiyat servisi ister.

- **Gereken:** CoinGecko. Anahtarsız uç, IP başına paylaşılan havuzdan dakikada yaklaşık 5 istek verir
  ve kaynak göstermeyi şart koşar. Ücretsiz Demo anahtarı sınırı yükseltir ama anahtar sunucuda durmalıdır.
- **Nereye girer:** Para › Kur sayfasına ikinci bir liste: elle yazılan kurların yanında, kaynağı belli
  kripto kurları.
- **Adımlar:**
  1. Yeni servis (katman hazır); istek yalnız sayfa açıkken ve en sık beş dakikada bir.
  2. Kullanıcının seçtiği en çok on para; fiyat ve son bir günlük değişim.
  3. "Elimde şu kadar var" alanı ve lira karşılığı.
- **Seçim:** Borsaların kendi uçları daha sık güncellenir ama her biri ayrı biçimdedir ve tarayıcıdan
  erişime çoğu zaman kapalıdır (doğrulanmadı).
- **Boy:** küçük. **Bitti:** sınır aşılınca (429) hata yerine son fiyat ve saati görünüyor.
- **Dikkat:** Alım satım önerisi ya da "al/sat" rengi konmaz, yalnız bilgi gösterilir.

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

- CoinGecko anahtarsız erişim: <https://docs.coingecko.com>
- TMDB soruları: <https://developer.themoviedb.org/docs/faq>
- Unsplash kuralları: <https://help.unsplash.com/api-guidelines/unsplash-api-guidelines>
- NewsAPI fiyatları: <https://newsapi.org/pricing>
- Borsa İstanbul veri dağıtımı: <https://borsaistanbul.com/sss/veri-dagitim-ve-endeks-lisanslama>
- Johns Hopkins duyurusu: <https://hub.jhu.edu/2023/03/10/coronavirus-resource-center-data-hub-ends>
- Breaking Bad API: <https://dev.to/ahmadswalih/never-ever-trust-a-third-party-api-fec>

Openverse bilgisi kendi sitesinden değil, üçüncü bir katalogdan alındı; başlamadan önce
<https://api.openverse.org> okunmalı.

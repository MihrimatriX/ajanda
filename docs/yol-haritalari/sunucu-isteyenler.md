# Sunucu isteyenler

Bu 8 projede bilgi birden çok kişi arasında dolaşır ya da kullanıcı yokken de çalışmak gerekir. Ajanda
durağan dosyalardan oluştuğu için ikisini de yapamaz.

## Ortak ilk iş: ince sunucu

Bir kez kurulur; dış veri anahtarları, yapay zekâ ve aşağıdaki projeler aynı sunucuyu kullanır. Boyu büyüktür.

1. Ayrı bir `sunucu/` klasörü ve kendi `package.json`u ya da projesi. İstek ve yanıt biçimleri Zod
   şemasıyla paylaşılır.
2. Uçlar `/api/...` altında; anahtarlar yalnız ortam değişkeninde.
3. İstek sınırı (IP ve hesap başına), gövde boyu sınırı, yalnız kendi adresimize açık CORS.
4. Hesap: e-posta bağlantısı ya da geçiş anahtarı (passkey). Parola saklamamak en az iş çıkaran yoldur.
5. Yedekleme, hata kaydı ve kişisel verinin silinme yolu. Türkiye'deki kullanıcılar için KVKK
   aydınlatma metni gerekir; metni bir hukukçu görmelidir.

| Seçenek                                | Artısı                                                                                  | Eksisi                                                                                             |
| -------------------------------------- | --------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| ASP.NET Core Minimal API ve PostgreSQL | Tam denetim, güçlü tip sistemi, arka plan işi (`BackgroundService`) aynı süreçte        | Barındırma, yedek ve güncelleme sende; istemciyle tip paylaşımı OpenAPI üretimi ister              |
| Supabase                               | Hesap, veritabanı, dosya ve uçlar hazır; ücretsiz planı 500 MB veritabanı ve 1 GB dosya | Ücretsiz proje bir hafta kullanılmazsa durur, Pro 25 dolardan başlar; satır güvenliği dikkat ister |
| Hono ve Drizzle                        | İstemciyle aynı dil, Zod şemaları doğrudan ortak, kenar sunucularında da çalışır        | Hesap ve arka plan işini ayrıca kurarsın                                                           |

**Önerim:** Yalnız anahtar saklamak için Hono; hesap ve paylaşım gerekiyorsa Supabase; sürekli çalışan
arka plan işi olacaksa ASP.NET Core.

### 3 Basic Contact Form

Dışarıda, çünkü mesajı iletecek bir sunucu ister.

- **Gereken:** Bir uç ve e-posta gönderen servis.
- **Nereye girer:** Ajanda tek kişiliktir, iletişim formunun alıcısı yoktur. Kişisel sitede işe yarar;
  buradaki `useFormAction` ve Zod düzeni oraya aynen taşınabilir.
- **Adımlar:**
  1. Ad, e-posta, mesaj; hata mesajları alanın altında, ilk hataya odak.
  2. Aynı Zod şeması sunucuda ikinci kez çalışır; istemci denetimine güvenilmez.
  3. Spam için gizli alan ve gönderim süresi denetimi, yetmezse Turnstile.
  4. Başarıda form temizlenir, hatada yazılanlar kalır.
- **Seçim:** Hazır form servisi en hızlısıdır ama mesajlar üçüncü bir yerde durur. `mailto:` sunucusuzdur
  ama kullanıcının e-posta programına bağlıdır.
- **Boy:** küçük (ince sunucu hazırsa). **Bitti:** ağ koptuğunda yazılan mesaj kaybolmuyor.

### 8 Blog Application

Dışarıda, çünkü yayın için sunucu ister. Yazma kısmını Defter karşılıyor.

- **Gereken:** Yazıları herkese açan bir yer. Sunucu şart değil, durağan üretim de olur.
- **Nereye girer:** Defter'de "Yayına hazırla": not, ön bilgisiyle birlikte Markdown dosyası olarak iner.
- **Adımlar:**
  1. Nota başlık, özet, tarih ve adres (slug) alanları; hepsi Markdown ön bilgisi olarak yazılır.
  2. Blog ayrı depoda, Next.js ya da Astro ile; dosya oraya konunca yayınlanır.
  3. RSS, site haritası, paylaşım görseli.
- **Seçim:** Dosyadan üretilen blog bedava barınır ve sürüm geçmişi vardır. Panelden yazılan blog (Payload,
  Supabase) telefondan yazmayı kolaylaştırır ama sunucu ister. Önerim dosyadan üretmek.
- **Boy:** ilk adım küçük, blog orta. **Bitti:** Defter'de yazılan not elle düzeltmeden yayınlanıyor.

### 70 Blog Comment System

Dışarıda, çünkü çok kullanıcı ve sunucu ister.

- **Gereken:** 8 numaradaki blog ve ince sunucu.
- **Nereye girer:** Ajanda'ya değil, bloga.
- **Adımlar:**
  1. `comments` tablosu: yazı, üst yorum, yazan, metin, durum.
  2. İlk yorum onay bekler; onay ekranı ve toplu silme.
  3. `useOptimistic` ile anında görünme, reddedilince geri alma.
  4. Metin düz yazı olarak saklanır, HTML kabul edilmez; bağlantılara `rel="nofollow ugc"`.
- **Seçim:** GitHub Discussions'a dayanan giscus sunucusuzdur ama yorum için GitHub hesabı ister. Teknik bir
  blogda önerim odur.
- **Boy:** giscus küçük, kendi sistemin büyük. **Bitti:** iç içe yorumlar klavye ve ekran okuyucuyla geziliyor.

### 99 Online Survey Creator

Dışarıda, çünkü yanıtları toplayacak sunucu ister.

- **Gereken:** İnce sunucu, hesap ve herkese açık yanıt adresi.
- **Nereye girer:** Ayrı uygulama. Ortak olabilecek parça form bileşenleridir (`ui/field`, `ui/form`).
- **Adımlar:**
  1. Soru türleri: tek seçim, çok seçim, kısa metin, puan. Anket, ayırıcı birleşimli (discriminated
     union) Zod şemasıyla JSON olarak saklanır.
  2. Düzenleyici: sürükleyerek sıralama (`ui/sortable-lists` hazır), önizleme.
  3. Yanıtlama sayfası: girişsiz, telefonda tek soru tek ekran.
  4. Sonuçlar: soru başına çubuk grafik ve CSV.
  5. Yayınlanan anket değişince eski yanıtların hangi sürüme ait olduğu tutulur.
- **Seçim:** `survey-core` (3.5.0) soru mantığını hazır verir; düzenleyicisi ayrı lisanslıdır (doğrulanmadı).
  Dört soru türü için kendi şeman yeterlidir.
- **Boy:** büyük. **Bitti:** yarım bırakılan yanıt sayfaya dönünce kaldığı yerden sürüyor.

### 93 File Sharing App

Dışarıda, çünkü dosyayı taşıyacak sunucu ister.

- **Gereken:** Dosya deposu (S3 uyumlu) ve süreli bağlantı üreten uç. Ya da iki tarayıcıyı buluşturan küçük
  bir sinyal sunucusu.
- **Nereye girer:** Ayrı uygulama. Ajanda'ya uyan kısmı yedek dosyasını öbür cihaza geçirmektir, onu
  eşitleme zaten çözer ([uygulamanin-eksikleri.md](uygulamanin-eksikleri.md)).
- **Adımlar:**
  1. Dosya tarayıcıda şifrelenir (WebCrypto, AES-GCM), anahtar adresin `#` kısmında kalır; sunucu içeriği göremez.
  2. İmzalı yükleme adresi, parça parça gönderim, ilerleme çubuğu, iptal.
  3. Süre ve indirme sayısı sınırı; dolunca dosya silinir.
  4. Kötüye kullanım bildirimi ve boyut sınırı.
- **Seçim:** WebRTC ile doğrudan aktarım (`peerjs` 1.5.5) depolama istemez ama iki taraf aynı anda açık olmalı
  ve bazı ağlarda aktarıcı (TURN) gerekir. Depolu yol daha güvenilirdir.
- **Boy:** büyük. **Bitti:** sunucudaki dosya anahtar olmadan açılamıyor.

### 66 Social Media Post Scheduler

Dışarıda, çünkü hesap izinleri ve sürekli çalışan sunucu ister.

- **Gereken:** Her ağın geliştirici hesabı ve onayı. X'te gönderi başına 0,015 dolar, bağlantılı gönderide
  0,200 dolar alınıyor. Meta'nın uçları uygulama incelemesi ister (ayrıntısı doğrulanmadı).
- **Nereye girer:** Bugün'e "paylaşılacaklar" görevi olarak: metni hazırlar, saatinde hatırlatır, gönderimi
  kullanıcı yapar. Kendiliğinden gönderim ayrı uygulamadır.
- **Adımlar:**
  1. Sunucusuz sürüm: taslak, ağ başına karakter sayacı, "Kopyala ve ağı aç".
  2. OAuth ile hesap bağlama; jetonlar sunucuda şifreli.
  3. Kuyruk: gönderim anahtarı (idempotency) ile aynı gönderi iki kez çıkmaz, hata olunca kullanıcıya haber verilir.
- **Seçim:** Postiz gibi açık kaynak araçlar bu işi kendi sunucunda yapar (lisansı ve kurulumu doğrulanmadı);
  sıfırdan yazmadan önce denenmeli.
- **Boy:** ilk adım küçük, tamamı büyük. **Bitti:** sunucu yeniden başlasa da kuyruktaki gönderi kaybolmuyor.

### 83 Online Code Compiler

Dışarıda, çünkü kodu çalıştıracak bir yer ister.

- **Gereken:** Yalnız JavaScript ve Python için sunucu gerekmez. Öbür diller için yalıtılmış bir çalıştırıcı şarttır.
- **Nereye girer:** Defter'deki kod bloklarına "Çalıştır" düğmesi.
- **Adımlar:**
  1. JavaScript: kum havuzlu (`sandbox="allow-scripts"`) iframe içinde Worker, beş saniye sınırı, konsol çıktısı.
  2. Python: Pyodide (314.0.8), yalnız ilk kullanımda iner; birkaç megabayttır, kullanıcıya söylenir.
  3. Düzenleyici: CodeMirror 6.
  4. Başka dil gerekirse ayrı bir makinede Judge0 ya da Piston.
- **Seçim:** Piston'un herkese açık API'si 15 Şubat 2026'da kapandı; kendi sunucunda MIT lisansıyla,
  ayrıcalıklı Docker kapsayıcısında çalışır. Judge0 GPL-3.0 lisanslıdır, ücretli barındırılan sürümü de var.
  Önerim ilk iki adımla yetinmek.
- **Boy:** ilk iki adım orta, sunucu büyük. **Bitti:** sonsuz döngü sayfayı kilitlemiyor.
- **Dikkat:** Kullanıcı kodu uygulamanın kendi sayfasında (`eval`) hiçbir zaman çalıştırılmaz.

### 62 Video Downloader

Dışarıda. Sunucu istemesinin ötesinde kuralla da çelişir: YouTube'un geliştirici politikası, yazılı izin
olmadan video indirmeyi ve saklamayı yasaklar (III.E.1).

- **Gereken:** Yalnız hakkı sende olan içerik: kendi videoların ya da açık lisanslı dosyalar.
- **Nereye girer:** Girmez. Onun yerine Defter'e "Video notu": videonun adresi, zaman damgaları ve notlar.
- **Adımlar:**
  1. Nota video adresi; oynatıcı, sitenin kendi gömme koduyla ve ancak kullanıcı basınca yüklenir.
  2. "Şu anı not et" düğmesi: zaman damgası ve metin.
  3. Damgaya basınca video o ana gider.
- **Seçim:** İndirici yazmak için bir yol haritası vermiyorum; meşru ihtiyacın çoğunu video notu karşılar.
- **Boy:** orta. **Bitti:** kullanıcı basmadan video sitesine hiçbir istek gitmiyor.

## Kaynaklar

28 Aralık 2026'da okundu:

- Supabase planları: <https://supabase.com/pricing>
- X API fiyatları: <https://docs.x.com/x-api/getting-started/pricing>
- Piston: <https://github.com/engineer-man/piston>
- Judge0: <https://github.com/judge0/judge0>
- YouTube geliştirici politikaları: <https://developers.google.com/youtube/terms/developer-policies>

Paket sürümleri aynı gün npm'den alındı.

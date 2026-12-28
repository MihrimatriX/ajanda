# Ajanda'nın kendi eksikleri

İçeri alınan 74 proje çalışıyor; burada, çalışan uygulamanın henüz yapmadığı işler var. Her biri bölüm
belgelerindeki "Bilinen sınırlar"dan alındı. Kodlar (A1, B2 …) iş açarken başlık olarak kullanılabilir.

Boy: **küçük** bir iki dosya, **orta** yeni bir parça ya da tablo, **büyük** yeni bir altyapı.

## A. Güvence

### A1 Gerçek tarayıcıda test

Bugünkü testler jsdom'da çalışır: kuralları, formları ve ekran okuyucu adlarını sınar ama ekrana çizmez.
Sürükleme, fotoğraf kırpma, çizim, PDF, yazdırma, ses ve satrancın ayrı iş parçacığı gerçek bir tarayıcıda
sınanmadı. Görünüm ve koyu tema Chrome'da bir kez gözden geçirildi; kendiliğinden yinelenen bir denetimi yoktur.

- **Adımlar:**
  1. `@playwright/test` (1.66.1); Chromium, Firefox ve WebKit, bir masaüstü ve bir telefon boyu.
  2. Önce jsdom'un yapamadıkları: görev sürükleme, başvuru kartı taşıma, fotoğraf kırpıp indirme, imza çizme,
     PDF'ten not, CV'yi yazdırma önizlemesi, satrançta Zor düzeyde bir hamle, dinozor koşusunda bir tur,
     davulun ve piyanonun sesi, görsel şakada yazı sürükleme.
  3. `@axe-core/playwright` (4.14.1) ile her sayfada karşıtlık denetimi, açık ve koyu temada.
  4. Ekran görüntüsü karşılaştırması yalnız birkaç sayfada; yazı tipi farkları yüzünden tek işletim sisteminde.
  5. [Ekran görüntüleri](../ekran-goruntuleri/README.md) `page.screenshot()` ile, tek komutla alınır; bugünküler
     Chrome'dan alındı ama onları üreten betik depoda değil.
- **Seçim:** Vitest'in tarayıcı kipi bileşen denemesi için iyidir, mevcut testlere daha yakındır. Uçtan uca
  akış, çok sekme ve yazdırma için Playwright daha uygundur.
- **Boy:** orta. **Bitti:** `npm run test:e2e` üç tarayıcıda geçiyor.

### A2 Gerçek telefonda deneme

- **Adımlar:**
  1. `npm run dev -- --host` ile aynı ağdaki telefondan aç. `http://` üzerinden bazı yetenekler (pano, kamera)
     kapalıdır; onlar yayındaki adresten denenir.
  2. Liste: alt çubuk çentikle çakışıyor mu, klavye açılınca alan görünüyor mu, parmakla sürükleme kaydırmayla
     karışıyor mu, kronometre ekran kapanıp açılınca doğru mu.
  3. TalkBack ya da VoiceOver ile görev ekleme ve kart çalışma.
- **Boy:** küçük. **Bitti:** bulunanlar iş olarak yazıldı.

### A3 Her gönderimde otomatik denetim

- **Adımlar:**
  1. `.github/workflows/denetim.yml`: `npm ci` ve `npm run check`; Node 22 ve 24.
  2. A1'den sonra ayrı iş olarak tarayıcı testleri, yalnız `main`e giden isteklerde.
  3. Bağımlılık güncelleme isteği (Dependabot), haftada bir ve gruplu.
- **Seçim:** Özel depoda çalışma süresi ücretsiz planda aylık 12 dolarlık kullanımla sınırlıdır, herkese açık
  depoda ücretsizdir. Kota derdi varsa aynı komut commit öncesi yerelde çalıştırılır.
- **Boy:** küçük. **Bitti:** kırmızı denetim birleştirmeyi durduruyor.

### A4 Yayının güvenlik başlıkları

Uygulama GitHub Pages'e çıkar ([mimari](../mimari.md#yayın)), ama Pages yanıt başlığı yazdırmaz: içerik güvenliği
kuralı ve önbellek süresi yoktur.

- **Adımlar:**
  1. `Content-Security-Policy`yi derlemede `<meta http-equiv>` ile yaz: `index.html` içindeki tema betiği için hash;
     `connect-src` ve `img-src` yalnız dört dış servise açık.
  2. Zod şemaları hızlandırmak için kod üretmeyi dener, kural bunu engelleyip konsola yazar: `z.config({ jitless: true })`.
  3. Kartvizit indirme, PDF okuma, satranç ve kedi resmi kural açıkken gerçek tarayıcıda denenir.
- **Seçim:** `<meta>` yazmak barındırmayı değiştirmez ama `frame-ancestors` orada geçersizdir. Cloudflare Pages ve Netlify
  gerçek başlık ve önbellek süresi verir.
- **Boy:** küçük. **Bitti:** konsolda CSP hatası yok, dört özellik de çalışıyor.
- **Dikkat:** Kayıtlar adrese bağlıdır. Alan adı değişirse eski kayıtlar yeni adreste görünmez; önce yedek alınır.

### A5 Dış servislerle canlı deneme

Hava durumu, GitHub, kedi resmi ve şaka yazılırken servislere ulaşılamadı; istekler belgelerine göre kuruldu ve
sahte yanıtlarla sınandı.

- **Adımlar:**
  1. Ayarlar › Dış veri'den dördünü tek tek aç, ağ sekmesinde yalnız yazan bilginin gittiğine bak.
  2. Hava: yer ara, sayfayı yenile, sonra ağı kes; son değer saatiyle kalmalı.
  3. GitHub: olan ve olmayan bir ad; saatlik 60 isteklik sınır dolunca çıkan yazı.
  4. Yanıtın biçimi değişmişse ekranda "beklenmeyen bir yanıt" yazar; şema düzeltilir, sahte yanıt da güncellenir.
- **Boy:** küçük. **Bitti:** dördü de gerçek yanıtla çalıştı.

## B. Kayıtların güvenliği

### B1 Ağ olmadan açılış ve kurulum

Kayıtlar cihazda durur ama uygulamanın kodu ağdan gelir; ağ yoksa açılmaz.

- **Adımlar:**
  1. `vite-plugin-pwa` (2.0.0): bildirim dosyası, simgeler, derleme çıktısının ön belleğe alınması.
  2. PDF okuyucu gibi büyük parçalar ilk kullanımda önbelleğe girer, kurulumda değil.
  3. Yeni sürüm hazır olunca "Yenile" düğmeli bildirim; odak sürerken ya da form açıkken kendiliğinden yenilenmez.
  4. Kısayollar: "Görev ekle", "Odağı başlat".
- **Seçim:** Serwist (9.6.0) service worker'ı kendin yazdırır, daha esnektir. Bu ihtiyaçta hazır eklenti yeter.
- **Boy:** orta. **Bitti:** uçak kipinde açılıyor, kayıt eklenip yenilenince duruyor.

### B2 Yeni sürümde açık kalmış sekme

Sekme eski sürümdeyken yeni sürüm yayınlanırsa, açılmamış bir sayfanın kodu bulunamaz. Bugün hata ekranı yenilemeyi önerir.

- **Adımlar:**
  1. Vite'ın `vite:preloadError` olayını dinle, kaydedilmemiş form yoksa bir kez yenile.
  2. Sonsuz yenilemeye karşı `sessionStorage` işareti.
  3. B1 yapılırsa eski dosyalar önbellekte kaldığı için sorun büyük ölçüde biter; önce B1.
- **Boy:** küçük. **Bitti:** testte bir parça silinip gezinince sayfa kendiliğinden toparlanıyor.

### B3 Kendiliğinden ve şifreli yedek

Yedek bugün elle alınır, şifresizdir; tema ve kapak rengi içine girmez.

- **Adımlar:**
  1. Son yedeğin tarihini sakla; iki haftayı geçince Bugün'de tek satır hatırlatma.
  2. Yedek biçimine `version: 2` ve `preferences`; eski dosyalar okunmaya devam eder.
  3. İsteğe bağlı parola: PBKDF2 ile anahtar, AES-GCM ile şifre. Parola unutulursa dosyanın açılamayacağı açıkça yazılır.
  4. Chrome ve Edge'de seçilen klasöre haftalık yazma (File System Access API); öbür tarayıcılarda indirme sürer.
- **Seçim:** Bulut klasörüne yazmak eşitlemeye en ucuz yaklaşımdır: klasörü OneDrive ya da Google Drive taşır.
- **Boy:** ilk iki adım küçük, tamamı orta. **Bitti:** yanlış parola, bozuk dosya ve eski biçim ayrı ayrı anlatılıyor.

### B4 Cihazlar arası eşitleme

- **Adımlar:**
  1. Kayıtlara `changedAt` ve silme işareti; şema `version(2)`. Silinen kayıt öbür cihazda dirilmemeli.
  2. Aynı kaydın iki cihazda değişmesi kuralı: alan bazında son yazan. Not metninde iki kopya saklanır, seçim kullanıcıya kalır.
  3. Dexie Cloud ile deneme: `dexie-cloud-addon` (4.4.16).
  4. Uçtan uca şifreleme isteniyorsa sunucu yalnız şifreli kayıt taşır; o zaman kendi eşitleme ucun gerekir.
- **Seçim:** Dexie Cloud en az kodla biter: ücretsiz sürümü 3 kullanıcı ve 100 MB, sonrası kullanıcı başına ayda 0,12
  avro (25'lik paketle 3 avro), kendi sunucuna kurma lisansı 3.495 avrodan başlar. Kendi sunucunu yazmak veriyi sende
  tutar ama çakışma ve silme kurallarının tamamı sana kalır.
- **Boy:** büyük. **Bitti:** iki cihaz ağsızken aynı görevi değiştirip bağlanınca hiçbir değişiklik sessizce kaybolmuyor.

### B5 Geri almanın kapsamı

"Hepsini sil" ve yedek yüklemenin geri alması bütün veritabanını döndürür; bildirim ekrandayken eklenen kayıt da gider.

- **Adımlar:**
  1. Geri almadan önce, silmeden sonra eklenen kayıtları bul (`changedAt`, bkz. B4).
  2. Eski kayıtları geri yaz, yenilere dokunma.
- **Boy:** küçük (B4'ün ilk adımından sonra). **Bitti:** bu durumu yazan test geçiyor.

## C. Hız ve düzen

### C1 Çok kayıtla hız

Görevler, notlar, kartlar ve başvurular bütün olarak belleğe okunur. Birkaç yüz kayıtta sorun değildir, binlercesinde ölçülmedi.

- **Adımlar:**
  1. Önce ölç: 5.000 görev ve 2.000 not ekleyen, yalnız geliştirirken çalışan bir `?doldur=5000` anahtarıyla.
  2. Yavaşsa dizinleri kullan: `tasks.day`, `cards.due` ve `reviews.cardId` tanımlı ama sorgular kullanmıyor.
  3. Uzun listelerde yalnız görünen satırlar: `@tanstack/react-virtual` (3.15.4).
  4. Kullanılmayan dizinleri kaldır; her dizin yazmayı biraz yavaşlatır.
- **Boy:** orta. **Bitti:** ölçülen sayılar `docs/test.md`de.

### C2 Bölümler arası sınır

Bir bölüm başka bölümün iç dosyasını içe aktarabilir; katman kuralını araç değil dikkat korur.

- **Adımlar:**
  1. Her bölüme dışa açık bir `index.ts`; yalnız gerekli işlevler.
  2. Oxlint'in `no-restricted-imports` kuralıyla `@/features/*/*` yolunu bölüm dışından yasakla.
  3. Yukarı doğru iki istisnayı (`NotFound`, bölüm listesi) `ui` ya da `lib`e indir.
- **Seçim:** `index.ts` yanlış kullanılırsa kod bölmeyi bozar; sayfalar oradan dışa aktarılmaz.
- **Boy:** küçük. **Bitti:** derleme boyutları değişmedi, yasak içe aktarma lint'te kırmızı.

### C3 İlk açılıştaki boş ekran

Sayfanın kodu inene kadar yalnız kapak rengi görünür.

- **Adımlar:** `index.html`e kapak, sayfa kâğıdı ve sekme çizgilerini satır içi CSS ile koy; React çizince yerini alsın.
- **Boy:** küçük. **Bitti:** yavaş ağ benzetiminde ilk boyama ile son hâl arasında sıçrama yok.

## D. Bugün

### D1 Biten görevlerin geçmişi

Önceki günlerde biten görevler görünmez, yalnız sayıları Özet'tedir.

- **Adımlar:** Bugün'e `?gun=2026-12-20` süzgeci ve önceki/sonraki gün düğmeleri; geçmiş gün yalnız okunur, "yeniden aç" vardır.
- **Boy:** orta. **Bitti:** adres paylaşılınca aynı gün açılıyor.

### D2 Alışkanlıkta geçmiş hafta

Tablo yalnız bu haftayı gösterir; geçen haftanın unutulan günü işaretlenemez.

- **Adımlar:** Hafta ileri geri düğmesi, gelecek günler kapalı; zincir hesabı zaten bütün kayıtlardan yapıldığı için değişmez.
- **Boy:** küçük. **Bitti:** yıl dönümündeki hafta testte.

### D3 Ondalıklı sayaç adımı

2,5 litrelik hedef birer birer sayılır.

- **Adımlar:** Hedefe `step` alanı (varsayılan 1); toplam, kayan nokta hatası olmasın diye tam sayı katlarıyla tutulur.
- **Boy:** küçük. **Bitti:** on kez 0,1 eklenince 1 görünüyor.

### D4 Geri sayım ve kapanmış başvurular

Kapanmış bir başvurunun ileri tarihli görüşmesi Bugün'de listelenir; geçmiş geri sayımlar gizlenir ama silinmez.

- **Adımlar:** Sorguda aşama süzgeci; "Geçmiş günler" açılır listesi ve oradan silme.
- **Boy:** küçük. **Bitti:** reddedilen başvurunun görüşmesi görünmüyor.

## E. Odak

### E1 Sistem bildirimi

Süre dolunca yalnız uygulama açık bir sekmedeyse haber verilir.

- **Adımlar:**
  1. İzin, ilk odak başlatılınca ve nedeni yazılarak istenir; sayfa açılınca değil.
  2. Sekme arka plandayken `Notification`.
  3. Uygulama tamamen kapalıyken haber vermek Web Push ve sunucu ister ([sunucu-isteyenler.md](sunucu-isteyenler.md)):
     başlatınca sunucuya bitiş anı yazılır, sunucu o anda gönderir (`web-push` 4.0.0).
- **Seçim:** Üçüncü adım yalnız bir zil için ağır. Önerim ilk ikisi; telefonda kesin çalması gerekiyorsa mobil uygulama.
- **Boy:** ilk iki adım küçük, sonrası büyük. **Bitti:** izin verilmezse uygulama bir daha sormuyor.

### E2 Oturumları düzeltme ve görev değişimi

Kayıt silinemez, düzeltilemez; süre sırasında görev değişince bütün süre son göreve yazılır.

- **Adımlar:**
  1. Oturum satırına düzenle ve sil (geri alınabilir).
  2. Görev değişince o ana kadarki süre eski göreve ayrı bir kayıt olarak yazılır, sayaç durmadan yeni göreve sürer.
  3. "Başa al" bir dakikadan uzun süre varsa "kaydet / sil" diye sorar.
- **Boy:** orta. **Bitti:** Özet'teki toplam, parçaların toplamına eşit.

## F. Defter

### F1 Notlara resim

- **Adımlar:**
  1. `files` tablosu: `Blob`, tür, boyut, sahibi olan not. Nota `![açıklama](ajanda:kimlik)` yazılır.
  2. Yapıştırma ve sürükleyip bırakma; eklerken uzun kenar 1600 piksele indirilir, konum bilgisi (EXIF) silinir.
  3. Yedek dosyası zip'e döner (`jszip` 3.10.2), eski JSON okunmaya devam eder.
  4. Nottan silinen resim bir sonraki açılışta temizlenir.
- **Seçim:** Base64 olarak nota gömmek kolaydır ama metni şişirir, aramayı yavaşlatır.
- **Boy:** orta. **Bitti:** resimli yedek başka tarayıcıda açılıyor.

### F2 Taranmış PDF'ten metin

- **Adımlar:** Sayfada metin yoksa "karakter tanımayı dene" düğmesi; `tesseract.js` (7.0.0) ve Türkçe verisi ilk
  kullanımda iner, sayfa sayfa ilerler, durdurulabilir. Satır sonu tiresi birleştirilmeden önce kullanıcı metni görür.
- **Seçim:** Bulut servisleri daha doğrudur ama belgeyi dışarı yollar.
- **Boy:** orta. **Bitti:** 20 sayfalık taramada arayüz donmuyor.

### F3 Çizim

Geri alma geçmişi nottan çıkınca kaybolur, hızlı silgi ince çizgiyi atlar, çizim klavyeyle yapılamaz.

- **Adımlar:**
  1. Silgide nokta yerine son iki konum arasındaki doğru parçasıyla kesişim.
  2. Son 20 adım nota yazılır, gerisi atılır.
  3. Klavyeyle çizmek yerine eşdeğer yol: şekil ekleme (dikdörtgen, ok, yazı) ve okla taşıma.
- **Boy:** orta. **Bitti:** tek hızlı hareketle beş çizgi siliniyor.

## G. Hesap çubuğu

### G1 Kayıtlarda arama ve geçmiş

Çubuk sayfa adlarını bulur, not ve görevlerin içinde aramaz; önceki sonuç kullanılamaz.

- **Adımlar:**
  1. Sonuçlara üç küme: notlar, görevler, kartlar; her birinden en çok beş. `lib/text.ts`teki `matches` yeter.
  2. Son on satır, yukarı okla; parola üretilen satır saklanmaz.
  3. `sonuç` kelimesi önceki sayıyı verir: `sonuç * 1,2`.
- **Boy:** küçük. **Bitti:** 2.000 notta her tuşta gecikme hissedilmiyor (`useDeferredValue`).

## H. Para

### H1 Yinelenen kayıtlar

Kira ve maaş her ay yeniden yazılır.

- **Adımlar:**
  1. `recurring` tablosu: tutar, kategori, sıklık, başlangıç, bitiş.
  2. Uygulama açılınca günü gelenler **öneri** olarak listelenir, kullanıcı onaylar; kendiliğinden yazılmaz.
  3. Ayın 31'i olmayan aylarda son gün kuralı.
- **Boy:** orta. **Bitti:** üç ay açılmayan uygulamada üç öneri çıkıyor, iki kez yazılmıyor.

### H2 Aya bağlı bütçe

Sınır değişince geçmiş aylar da yeni sınırla görünür.

- **Adımlar:** Bütçeye `from` (ay) alanı; bir ayın bütçesi, o aydan önceki son kayıttır. Eski kayıtlar şema yükseltmesinde en eski aya bağlanır.
- **Boy:** küçük. **Bitti:** geçmiş ayın grafiği sınır değişince değişmiyor.

### H3 Kurun kendiliğinden gelmesi

- **Adımlar:**
  1. Dış veri katmanına yeni servis; katman hazır ([disaridan-veri.md](disaridan-veri.md)).
  2. Frankfurter: anahtar istemez, kaynakları arasında TCMB vardır. Günde bir istek, yanında tarih ve kaynak.
  3. Elle yazılan kur önceliklidir ve öyle işaretlenir.
  4. Kur geçmişi tablosu; geçmiş kaydın kuru sonradan değişmez.
- **Seçim:** TCMB'nin kendi EVDS servisi resmî kaynaktır ama anahtar ister. Frankfurter açık kaynaktır, istenirse kendi sunucuna kurulur.
- **Boy:** küçük. **Bitti:** hafta sonu "Cuma kuru" diye yazıyor.
- **Not:** İstekler bu projeyi yazarken denenemedi, belgesinden okundu.

### H4 Bölüşme'nin kenarları

Sonradan eklenen kişi eski kalemlere girmez, tek kalem silinince geri alınamaz, artan kuruş hep ilk kişilere yazılır.

- **Adımlar:** Kişi eklenirken "önceki kalemlere de ekle" seçeneği; kalem silmeye geri alma; kuruş, kalem sırasına göre dönüşümlü dağıtılır.
- **Boy:** küçük. **Bitti:** rastgele yüz hesapta payların toplamı tutara eşit.

## I. Kartlar

### I1 İçe ve dışa aktarma

- **Adımlar:** Önce CSV ve sekmeyle ayrılmış metin (Anki ikisini de okur ve yazar); önizleme ve sütun seçimi; aynı ön yüz varsa atla ya da güncelle.
- **Seçim:** Anki'nin `.apkg` dosyası SQLite içerir, okumak için ayrı bir kütüphane ister; sonraya kalsın.
- **Boy:** orta. **Bitti:** dışa aktarılan deste geri alınınca aynı.

### I2 Biçimli kart ve resim

- **Adımlar:** Kart yüzlerinde Defter'in Markdown çizimi; resim F1'in tablosundan. Sınavda karşılaştırma düz metin üzerinden yapılır.
- **Boy:** küçük (F1'den sonra). **Bitti:** eski düz kartlar aynı görünüyor.

### I3 Tekrar aralığı yöntemi

Bugünkü SM-2 türevinde ilk iki tekrarda "Bildim" ile "Kolay" aynı aralığı verir.

- **Adımlar:**
  1. `ts-fsrs` (6.0.1, MIT) ile hesap; tekrar geçmişi zaten `reviews` tablosunda duruyor, geçmişten yeniden kurulur.
  2. Ayarlar'da hedef hatırlama oranı (varsayılan yüzde 90).
  3. İki yöntemi aynı geçmişte karşılaştıran küçük bir ölçüm.
- **Seçim:** FSRS daha az tekrarla aynı sonucu hedefler ama aralıkları açıklamak zordur; SM-2 kısa ve okunaklıdır.
- **Boy:** orta. **Bitti:** hiçbir kartın sıradaki günü geçişte kaybolmuyor.

## J. Kariyer

### J1 Kelime eşleştirme

"kitap" ile "kitabı" ayrı sayılır; "React/Next.js" tek kelimedir.

- **Adımlar:** Önce bölme (`/` ve `,` ile ayrılanlar), sonra yumuşama ve ünlü düşmesi için küçük kural listesi, en son eş anlamlı tablo (JS ile JavaScript).
- **Seçim:** Tam bir Türkçe kök bulucu daha doğrudur ama megabaytlarca sözlük ister.
- **Boy:** küçük. **Bitti:** yirmi gerçek ilandan oluşan test kümesinde yanlış "eksik" sayısı düştü.

### J2 Kartviziti matbaaya hazırlama

Taşma payı yoktur, SVG'deki yazılar yola çevrilmez; matbaada yazı tipi değişebilir.

- **Adımlar:** 3 mm taşma ve kesim çizgileri seçeneği; yazıyı yola çevirme (`opentype.js` 2.0.2); PDF çıktısı; karekod içeriği seçimini saklama.
- **Seçim:** Tarayıcı CMYK üretmez. Renk önemliyse dosya bir baskı programından geçer; ekranda bu yazılmalı.
- **Boy:** orta. **Bitti:** yazı tipi yüklü olmayan bilgisayarda aynı görünüyor.

### J3 CV ve fotoğraf

Fotoğraf yeniden kırpılacaksa dosya bir daha seçilir; bazı tarayıcılarda ikinci sayfa kâğıdın kenarından başlar.

- **Adımlar:** Özgün fotoğrafı `files` tablosunda sakla (F1), kırpma değerlerini ayrı yaz; yazdırmayı A1'deki testle üç tarayıcıda denetle.
- **Boy:** küçük. **Bitti:** kırpma sonradan değiştirilebiliyor.

## K. Özet

### K1 Sayıların kenarları

Silinen görev sayıdan düşer, aynı adlı görevler tek satırdır, ileri tarihli harcama yalnız grafikte görünür.

- **Adımlar:** Süreyi ada değil kimliğe göre topla, aynı adda tarihi yanına yaz; grafikte gelecek kayıtları ayrı tonla göster;
  silinen görev için yalnız sayaç tutan günlük özet tablosu.
- **Boy:** orta. **Bitti:** aynı dönemin iki yerdeki toplamı eşit.

## L. Yaşam ve Mola

### L1 Haftalık yemek planı ve tek alışveriş listesi

Bir tarifin eksikleri Bugün'e görev olarak gider; iki tarifte aynı malzeme varsa iki satır olur.

- **Adımlar:**
  1. `meals` tablosu: gün, öğün, tarif, kişi sayısı. Yaşam'a haftalık görünüm.
  2. Seçili günlerin malzemeleri toplanır: aynı ad ve aynı birim birleşir, farklı birimler yan yana kalır.
  3. Liste tek görev olarak ya da satır satır Bugün'e gider.
- **Boy:** orta. **Bitti:** "2 su bardağı" ile "200 ml" toplanmıyor, ayrı duruyor.

### L2 Mola'nın kenarları

Davulda tek ritim, piyanoda tek kayıt durur; satranç taşı sürüklenmez, koşunun yavaş modu aynı listeye yazılır,
hikâyede seçeneklerin sırası değişmez, görsel şakanın taslağı saklanmaz.

- **Adımlar:**
  1. Davul ve piyano belgeleri adlı kayıtların durduğu birer tabloya taşınır.
  2. Koşunun sonucuna mod yazılır (`detail` alanı hazır), "En iyi" moda göre ayrılır.
  3. Satrançta sürükleme, dokunup seçmenin yanına ikinci yol olarak eklenir.
  4. Hikâyede `sortable-lists.tsx` ile seçenek sıralama.
- **Boy:** her biri küçük. **Bitti:** eski tek kayıtlar yükseltmede kaybolmuyor.

## Kaynaklar

28 Aralık 2026'da okundu:

- Dexie Cloud fiyatları: <https://dexie.org/pricing>
- GitHub Actions kullanımı: <https://docs.github.com/en/billing/managing-billing-for-your-products/managing-billing-for-github-actions/about-billing-for-github-actions>
- Frankfurter ve TCMB: <https://frankfurter.dev/providers/tcmb/>

Paket sürümleri aynı gün npm'den alındı. Başlamadan önce her kütüphanenin güncel belgesine bakılmalı.

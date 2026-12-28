# Tarayıcı yeteneğine takılanlar

Bu 3 projede sorun veri ya da sunucu değil, bir web sayfasının neye izinli olduğudur.

### 55 Speech-to-Text Converter

Dışarıda, çünkü tarayıcının konuşma tanıması sesi kendi sunucusuna gönderebilir. "Kayıtların cihazdan
çıkmaz" diyen bir uygulamada bunu sormadan yapmak doğru olmazdı.

- **Gereken:** Web Speech API'nin cihazda çalışma seçeneği (`processLocally`). Masaüstü Chrome'da 139'dan,
  Edge'de 139'dan, Firefox'ta 160'tan beri görünüyor; Safari'de ve telefon tarayıcılarında yok. Türkçe
  paketinin olup olmadığı doğrulanmadı, `available()` ile çalışırken sorulur.
- **Nereye girer:** Defter'de ve hızlı görev eklemede mikrofon düğmesi.
- **Adımlar:**
  1. Denetim: API var mı, Türkçe cihazda kullanılabiliyor mu. İkisi de değilse düğme görünmez.
  2. `processLocally = true`; dil paketi yoksa `install()` için kullanıcıdan onay.
  3. Ara sonuç soluk, kesinleşen metin normal renkte; imlecin olduğu yere yazılır.
  4. Mikrofon açıkken görünür işaret ve sayfadan ayrılınca kendiliğinden kapanma.
- **Seçim:** Whisper'ın küçük bir sürümü Transformers.js (4.3.2) ile her tarayıcıda çalışır, ses yine cihazda
  kalır. Eksisi büyük bir indirme ve zayıf cihazda gecikme.
- **Boy:** orta. **Bitti:** ağ sekmesinde konuşma sırasında hiçbir istek görünmüyor.

### 86 Emoji Keyboard Extension

Dışarıda, çünkü tarayıcı eklentisidir, web uygulaması değil. Uygulamanın içinde emoji ararken buna gerek
yok: Windows'ta `Win + .` aynı işi görür.

- **Gereken:** Ayrı bir proje ve Chrome Web Mağazası hesabı.
- **Nereye girer:** Kendi deposuna. Ajanda'yla ortak olabilecek fikir, sağ tıklayıp "Ajanda'ya not al" diyen
  bir eklentidir.
- **Adımlar:**
  1. WXT (0.21.5) ile iskelet; React açılır pencerede çalışır, Manifest V3.
  2. Unicode'un emoji listesinden Türkçe adlarla (CLDR) arama verisi, derleme sırasında üretilir.
  3. Seçilen emojiyi panoya kopyalama; ikinci adımda etkin alana yazma (`activeTab` izni yeter).
  4. Son kullanılanlar `storage.local` içinde.
  5. Firefox derlemesi, mağaza görselleri, gizlilik açıklaması.
- **Seçim:** WXT hem Chrome hem Firefox çıktısı verir ve geliştirirken yeniden yükler. Çıplak Vite daha az
  bağımlılık ister ama bildirim dosyasını ve yeniden yüklemeyi sen kurarsın.
- **Boy:** orta. **Bitti:** eklenti yalnız `activeTab` ve `storage` izniyle çalışıyor.

### 95 Voice Controlled Web Browser

Dışarıda, çünkü bir web sayfası tarayıcının kendisini yönetemez: sekme açamaz, başka siteye tıklayamaz.

- **Gereken:** Uygulama içi sürüm için 55; tarayıcının tamamı için eklenti.
- **Nereye girer:** Hesap çubuğunun sesli girişi. "Odağı başlat", "görev ekle süt al", "paraya git" gibi
  komutlar zaten yazıyla var; ses yalnız yeni bir giriş yolu olur.
- **Adımlar:**
  1. 55'i bitir.
  2. Tanınan metni `evaluate()` işlevine ver; komutlar ikinci kez yazılmaz.
  3. Uygulamadan önce ne anlaşıldığını göster, silme gibi işlerde onay iste.
  4. Tarayıcı geneli istenirse 86'daki iskeletle ayrı eklenti: sekme değiştirme, kaydırma, geri.
- **Seçim:** İşletim sisteminin kendi sesli erişimi (Windows'ta Ses erişimi, macOS'ta Voice Control) bütün
  ekranı yönetir. Erişilebilirlik için gereken buysa yeniden yazılmamalı.
- **Boy:** uygulama içi küçük (55'ten sonra), eklenti büyük. **Bitti:** yanlış anlaşılan komut hiçbir kaydı
  değiştirmiyor.

## Kaynaklar

28 Aralık 2026'da okundu:

- `SpeechRecognition.processLocally`: <https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition/processLocally>
- Tarayıcı desteği: <https://caniuse.com/mdn-api_speechrecognition_processlocally>

WXT ve Transformers.js sürümleri aynı gün npm'den alındı.

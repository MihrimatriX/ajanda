# Yapay zekâ isteyenler

Bu 5 proje bir dil modeline dayanır. Modelin anahtarı ücretlidir ve tarayıcıda duramaz; bu yüzden
hiçbiri içeri alınmadı, yerlerine model varmış gibi yapan sahte yanıtlar da konmadı.

## Üç yol

| Yol                         | Artısı                                     | Eksisi                                                                                                                             |
| --------------------------- | ------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------- |
| Tarayıcının kendi modeli    | Bedava, metin cihazdan çıkmaz, anahtar yok | Özet ve sohbet yalnız masaüstü Chrome'da, 22 GB boş yer ve güçlü donanımla; dilleri arasında Türkçe yazmıyor. Çeviri bunun dışında |
| İnce sunucu ve bulut modeli | Türkçesi en iyi yol, her cihazda çalışır   | Ücretli, metin üçüncü bir tarafa gider, sunucu ister                                                                               |
| Kullanıcının kendi anahtarı | Sunucusuz, masrafı kullanan öder           | Anahtar tarayıcıda durur; bir XSS açığı onu da götürür. Yalnız kendi kullandığın kurulum için düşünülür                            |

**Önerim:** Çeviriyi tarayıcının kendi modeliyle yap (63). Gerisi için ince sunucu
([sunucu-isteyenler.md](sunucu-isteyenler.md)).

## Ortak ilk iş: model ucu

1. İnce sunucuda tek uç: `/api/yz`. İstemci serbest metin değil, işin adını ve girdisini gönderir
   (`ozetle`, `duzelt`); istem (prompt) sunucuda durur.
2. Yanıt akış hâlinde gelir, istemci parça parça çizer, "Durdur" düğmesi isteği gerçekten keser.
3. Aylık harcama sınırı, kullanıcı başına günlük sınır.
4. Ekranda hep görünen iki şey: metnin nereye gittiği ve yanıtın yanlış olabileceği.
5. Her iş için yirmi otuz örnekten oluşan küçük bir değerlendirme kümesi. Model ya da istem değişince
   önce o çalışır.

### 63 Language Translator App

Dışarıda, çünkü çeviri servisi ister. Listedeki en kolay başlangıç budur.

- **Gereken:** Chrome'un Translator API'si. Masaüstünde 138'den, uygun Android cihazlarda 161'den beri var;
  Türkçe listede; çeviri cihazda yapılır, dil paketi ilk kullanımda iner.
- **Nereye girer:** Kartlar'da "Çevirisini öner" ve Defter'de seçili metni çevirme.
- **Adımlar:**
  1. `'Translator' in self` denetimi; yoksa düğme hiç görünmez.
  2. `availability()` ile paket durumunu sor, inecekse boyutundan söz et ve ilerlemeyi göster.
  3. Kart eklerken ön yüz yazılınca arka yüz önerilir; kullanıcı düzeltip kaydeder.
  4. Firefox ve Safari için: ayar açıksa sunucudaki çeviri ucu.
- **Seçim:** Bulut çeviri daha iyi ve her yerde çalışır ama ücretli. Tarayıcı içinde Transformers.js (4.3.2)
  de olur; model indirmesi yüzlerce megabayta çıkabilir (seçilen modele göre değişir).
- **Boy:** küçük. **Bitti:** desteklemeyen tarayıcıda hiçbir şey bozuk ya da eksik görünmüyor.

### 94 AI-Powered Grammar Checker

Dışarıda, çünkü yapay zekâ servisi ve anahtar ister. En bilinen açık seçenek LanguageTool Türkçeyi
desteklemiyor.

- **Gereken:** Türkçe için model ucu. Tarayıcının kendi yazım denetimi zaten alt çizgi çeker.
- **Nereye girer:** Defter düzenleyicisi ve Kariyer'de ön yazı alanı: "Yazımı denetle".
- **Adımlar:**
  1. Yapay zekâsız ilk katman: "de/da" ve "ki" ayrımı, çift boşluk, noktalama sonrası boşluk gibi kurallı denetim.
  2. Model ucu yalnız düzeltme listesi döndürür: başlangıç, bitiş, öneri, neden. Metni kendisi yeniden yazmaz.
  3. Öneriler tek tek kabul edilir, geri alınır.
  4. Yanıtın gösterdiği yer metinle uyuşmuyorsa öneri atılır.
- **Seçim:** "Metni düzelt" diye bütününü yazdırmak kolaydır ama neyin değiştiği görünmez. Fark listesi daha
  çok iş, daha çok güven.
- **Boy:** ilk katman küçük, model orta. **Bitti:** doğru cümleye yanlış diyen örnekler ölçülüyor.

### 56 AI Chatbot

Dışarıda, çünkü yapay zekâ servisi ve anahtar ister.

- **Gereken:** Model ucu.
- **Nereye girer:** Hesap çubuğu: `sor geçen ay en çok neye harcadım`. Boş bir sohbet sayfası açmak yerine
  kendi kayıtlarına soru sorabilmek bu uygulamayı anlamlı kılar.
- **Adımlar:**
  1. Modele veri değil araç verilir: "şu aralıktaki harcamaları topla" gibi salt okunur işlevler. İşlevler
     tarayıcıda çalışır, modele yalnız sonuç gider.
  2. Yanıtın altında hangi kayıtlara bakıldığı yazar ve oraya bağlantı verir.
  3. Yazma işleri (görev ekle) yalnız öneri olarak gelir, kullanıcı onaylar.
  4. Konuşma yerel veritabanında; silme ve dışa aktarma.
- **Seçim:** Notları vektörle arayıp modele vermek de bir yoldur. Tek kişinin birkaç yüz notunda düz arama
  yeterlidir, vektör sonraya kalsın.
- **Boy:** büyük. **Bitti:** not içine yazılmış "kayıtları sil" gibi bir cümle hiçbir şeyi değiştiremiyor.

### 81 Blog with AI Content Generator

Dışarıda, çünkü yapay zekâ servisi ister. Üretilmiş yazıyla blog doldurmayı ayrıca önermiyorum; okura bir şey vermez.

- **Gereken:** Model ucu ve 8 numaradaki blog.
- **Nereye girer:** Defter'de yazıyı yazana yardım: taslak değil, soru.
- **Adımlar:**
  1. "Bu notta eksik ne var?": model metni yazmaz, okurun soracağı üç soruyu çıkarır.
  2. Başlık ve özet önerisi; üç seçenek, düzenlenebilir.
  3. Yayına giden metinde yapay zekâ yardımı kullanıldıysa bunu ön bilgiye yazma seçeneği.
- **Seçim:** Tam metin üretimi teknik olarak daha kolaydır, ama doğruluğunu denetlemek yazmaktan uzun sürer.
- **Boy:** orta. **Bitti:** hiçbir metin kullanıcı kabul etmeden nota girmiyor.

### 96 AI-Based YouTube Video Summarizer

Dışarıda, çünkü yapay zekâ servisi ister. İkinci engel videonun metnidir: YouTube'un altyazı indirme ucu,
videoyu düzenleme yetkisi ister; başkasının videosunun metni resmî yoldan alınamaz ve politikaları sayfayı
kazımayı yasaklar.

- **Gereken:** Metni kullanıcının getirmesi ve model ucu.
- **Nereye girer:** Defter: "Metinden özet çıkar". Video, 62'deki video notuyla bağlanır.
- **Adımlar:**
  1. Kullanıcı metni yapıştırır ya da `.srt` / `.vtt` dosyası bırakır; zaman damgaları ayrıştırılır.
  2. Uzun metin parçalara bölünür, önce parçalar, sonra bütün özetlenir.
  3. Her maddenin yanında dayandığı zaman damgası durur.
  4. Kendi videoların için OAuth ile altyazı indirme.
- **Seçim:** Chrome'un cihazdaki Summarizer'ı ücretsizdir ama dillerinde Türkçe yazmıyor; İngilizce metinde
  denenebilir.
- **Boy:** orta. **Bitti:** özetteki her madde metindeki yerine bağlanıyor.

## Kaynaklar

28 Aralık 2026'da okundu:

- Chrome'un yerleşik API'leri: <https://developer.chrome.com/docs/ai/built-in-apis>
- Donanım ve dil koşulları: <https://developer.chrome.com/docs/ai/get-started>
- Translator API: <https://developer.chrome.com/docs/ai/translator-api>
- YouTube altyazı indirme: <https://developers.google.com/youtube/v3/docs/captions/download>
- YouTube geliştirici politikaları: <https://developers.google.com/youtube/terms/developer-policies>
- LanguageTool dilleri: <https://dev.languagetool.org/languages>

Bulut modellerinin fiyatları bilerek yazılmadı; sık değişiyor, başlarken sağlayıcının sayfasından bakılmalı.

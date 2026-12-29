# Ajanda

100 mini React projesinden 74'ünü tek bir uygulamada birleştiren, tek kişilik günlük ajanda: görev,
odak süresi, defter, para, ezber kartları, iş başvuruları, tarif ve antrenman; mola için de oyunlar.

**[Tanıtım sayfası](https://mihrimatrix.github.io/ajanda/)** ·
**[Uygulamayı aç](https://mihrimatrix.github.io/ajanda/uygulama/)**

Hesap ve sunucu yoktur; her kayıt kullanılan tarayıcıda, o cihazda durur. Hava durumu, GitHub profili, kedi resmi ve
şaka internetten gelir; dördü de kapalı başlar, Ayarlar'da neyin nereye gittiği yazar.

Bir kez açıldıktan sonra [bağlantı yokken de açılır](docs/mimari.md#ağ-olmadan-açılış), telefona ve bilgisayara uygulama gibi
kurulur. İki hafta yedek alınmazsa Bugün sayfası hatırlatır.

| Bugün                                                                                                  | Özet                                                                                                                 |
| ------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------- |
| <img src="docs/ekran-goruntuleri/bugun-bilgisayar.webp" width="430" alt="Bugün sayfası, bilgisayarda"> | <img src="docs/ekran-goruntuleri/ozet-bilgisayar-koyu.webp" width="430" alt="Özet sayfası, bilgisayarda, koyu tema"> |

| Bugün                                                                                            | Para                                                                                                     | Kartlar                                                                                                 | Kariyer                                                                                                  |
| ------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| <img src="docs/ekran-goruntuleri/bugun-telefon.webp" width="200" alt="Bugün sayfası, telefonda"> | <img src="docs/ekran-goruntuleri/para-birikim-telefon.webp" width="200" alt="Birikim hesabı, telefonda"> | <img src="docs/ekran-goruntuleri/kartlar-cevap-telefon.webp" width="200" alt="Kart çalışma, telefonda"> | <img src="docs/ekran-goruntuleri/kariyer-kartvizit-telefon.webp" width="200" alt="Kartvizit, telefonda"> |

| Hava                                                                                                       | Satranç                                                                                                 |
| ---------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| <img src="docs/ekran-goruntuleri/yasam-hava-bilgisayar.webp" width="430" alt="Hava sayfası, bilgisayarda"> | <img src="docs/ekran-goruntuleri/mola-satranc-bilgisayar.webp" width="430" alt="Satranç, bilgisayarda"> |

Bütün bölümler: [docs/ekran-goruntuleri](docs/ekran-goruntuleri/README.md).

## Çalıştırma

Node.js 22.22.2, 24.15 ya da 26 ve sonrası gerekir (Windows'ta `winget install OpenJS.NodeJS.LTS`).

```powershell
npm install
npm run dev
```

Sonra <http://localhost:5173> adresini aç. Uygulama boş gelir; Bugün sayfasındaki "Örnek kayıtlarla
gez" her bölümü doldurur, tek tıkla geri silinir.

- PowerShell "running scripts is disabled" derse aynı komutları `npm.cmd` ile yaz ya da Komut İstemi'ni kullan.
- `dist/index.html` çift tıklanarak açılmaz, bir sunucu ister: `npm run build`, ardından `npm run preview`.
- Kayıtlar adrese bağlıdır. `localhost:5173`, `localhost:4173`, `localhost:8080` ve yayındaki adres ayrı ajandalardır.

| Komut                   | Ne yapar                                                           |
| ----------------------- | ------------------------------------------------------------------ |
| `npm run dev`           | Geliştirme sunucusu                                                |
| `npm run build`         | Tip denetimi ve `dist/` içine üretim derlemesi                     |
| `npm run preview`       | Derlenmiş hâli yerelde açar                                        |
| `npm run build:pages`   | Tanıtım sayfası ve uygulama, GitHub Pages için `dist-pages/` içine |
| `npm run preview:pages` | Onu yerelde açar: <http://localhost:4173/ajanda/>                  |
| `npm test`              | Bütün testler; `npm run test:watch` değişeni izler                 |
| `npm run lint`          | Oxlint, tip bilgisiyle                                             |
| `npm run format`        | Prettier                                                           |
| `npm run check`         | Tip, lint, biçim, test ve derleme; göndermeden önce bu çalışır     |
| `npm run list`          | [PROJE-LISTESI.md](PROJE-LISTESI.md) dosyasını yeniden üretir      |

### Docker ile

Node.js kurmadan, arka planda sürekli açık durur:

```powershell
docker compose up -d --build
```

Sonra <http://localhost:8080> adresini aç. Docker Desktop açılınca kendiliğinden başlar; kapatmak için
`docker compose down`. Kayıtlar kapsayıcıda değil tarayıcıdadır, kapsayıcı silinince kaybolmaz.
Ayrıntısı: [mimari](docs/mimari.md#docker).

## İçinde ne var

| Bölüm                                                         | Ne işe yarar                                                                             | Listeden aldıkları                                                                                                  |
| ------------------------------------------------------------- | ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| [Bugün](docs/bolumler/bugun.md)                               | Görev, sayaç, alışkanlık, geri sayım                                                     | To-Do List with Drag & Drop, Daily Goals Tracker, Habit Tracker, Custom Countdown Timer ve 5 proje daha             |
| [Odak](docs/bolumler/odak.md)                                 | Odak süresi, mola, saat                                                                  | Pomodoro Timer, Digital Clock, Battery Percentage Indicator                                                         |
| [Defter](docs/bolumler/defter.md)                             | Markdown not, etiket, çizim, PDF'ten metin                                               | Notes Keeping App, Virtual Whiteboard, PDF to Text Extractor, Emoji Keyboard Extension ve 2 proje daha              |
| [Para](docs/bolumler/para.md)                                 | Gelir gider, bütçe, birikim, bölüşme, kur                                                | Expense Tracker, Personal Finance Dashboard, Expense Splitter, Currency Converter ve 3 proje daha                   |
| [Kartlar](docs/bolumler/kartlar.md)                           | Aralıklı tekrar ve sınav                                                                 | Interactive Flashcards App, Online Quiz Portal, AI-Powered Interview Prep App                                       |
| [Kariyer](docs/bolumler/kariyer.md)                           | Başvuru panosu, CV, ilan karşılaştırma, şirkete ileti, GitHub, fotoğraf, kartvizit, imza | Job Application Tracker, Interactive Resume Builder, QR Code Generator, Digital Signature Generator ve 8 proje daha |
| [Yaşam](docs/bolumler/yasam.md)                               | Tarif, antrenman, hava                                                                   | Recipe App, Workout Planner, Weather App, Animated Weather Dashboard                                                |
| [Mola](docs/bolumler/mola.md)                                 | Oyunlar, yazma hızı, davul, piyano, test ve hikâye yapma                                 | Chess Game, Dinosaur Game, Typing Speed Test, Personality Quiz Maker ve 12 proje daha                               |
| [Hesap çubuğu](docs/bolumler/komut-satiri.md)                 | Ctrl K: hesap, birim, tarih, parola, örnek kişi, komut                                   | Calculator App, Password Generator, Age Calculator, BMI Calculator ve 6 proje daha                                  |
| [Özet, Ayarlar, Yardım](docs/bolumler/ozet-ayarlar-yardim.md) | Dönem özeti, tema, yedek, sorular                                                        | Data Visualization Dashboard, JavaScript Color Change App, Notes App with Cloud Sync, FAQ Accordion                 |

Hangi projenin nereye girdiği tek tek [PROJE-LISTESI.md](PROJE-LISTESI.md) içinde. Dışarıda kalan 26
proje ve uygulamanın 33 eksiği için adımlar [docs/yol-haritalari](docs/yol-haritalari/README.md) altında.

Beş proje sunucu ya da yapay zekâ istiyordu; sahte sonuç göstermek yerine şöyle değiştirilerek alındı:

- **Currency Converter:** Kuru kullanıcı yazar, yanında yazıldığı gün durur.
- **AI-Based Resume Analyzer:** Yapay zekâ değil, ilandaki kelimeleri CV'de arayan görünür kurallı bir karşılaştırma.
- **AI-Powered Interview Prep App:** Soruları model üretmez; başvuruya bağlı bir kart destesiyle çalışılır.
- **Basic Contact Form:** İletiyi uygulama göndermez; metni hazırlar, kullanıcının kendi e-posta programında açar.
- **Notes App with Cloud Sync:** Eşitleme yerine yedek dosyası. Eşitleme [yol haritasında](docs/yol-haritalari/uygulamanin-eksikleri.md#b4-cihazlar-arası-eşitleme).

## Neden bu araçlar

Sürümler 28 Aralık 2026'da npm'den ve resmî belgelerden denetlendi.

| İş           | Seçim                                                                 | Yerine ne olabilirdi           | Neden                                                                                                                                                                    |
| ------------ | --------------------------------------------------------------------- | ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Çatı         | React 19.3, Vite 8.4, React Router 8.5                                | Next.js 16                     | Bütün veri tarayıcıda, sunucuda çizilecek bir şey yok. Next.js, herkese açık ve aranabilir sayfalar olsaydı doğru seçimdi                                                |
| Performans   | React Compiler 1.0                                                    | Elle `useMemo`, `useCallback`  | Belleğe almayı derleyici yapar, kod sade kalır. Babel üzerinden çalıştığı için derleme biraz uzar                                                                        |
| Kayıt        | Dexie 4.4 (IndexedDB) ve canlı sorgu                                  | Redux, Zustand, TanStack Query | Tek doğru kaynak veritabanı; değişince ekran kendiliğinden yenilenir, ikinci kopya tutulmaz. Sunucu gelirse TanStack Query yeniden düşünülür                             |
| Form         | `useActionState` ve Zod 4.6                                           | React Hook Form                | Formlar kısa, React'in kendi yolu yetiyor. Çok alanlı, canlı denetimli formlarda React Hook Form daha rahattır                                                           |
| Doğrulama    | Zod'un klasik sürümü                                                  | `zod/mini`                     | Okuması kolay. `mini` paketi küçültür ama zincirleme yazımı bırakır                                                                                                      |
| Bileşen      | shadcn/ui'dan uyarlanan parçalar, altında Radix UI 1.10               | Hepsini elle yazmak            | Pencere, menü ve kutuların klavye, odak ve ekran okuyucu davranışı hazır ve sınanmış gelir. Açılışa 52 kB (sıkıştırılmış) ekler                                          |
| Stil         | CSS değişkenleri; ortak parçalarda Tailwind 4, sayfalarda CSS Modules | Her yerde Tailwind             | Her bölümün rengi tek özellikle (`data-tone`) değişir, bütün tonlar iki değişkenden türer. Cetvel ve takvim yaprağı gibi özel biçimler düz CSS'te daha okunur            |
| Sürükleme    | dnd-kit 0.5                                                           | Pragmatic drag and drop        | Klavye ve dokunma hazır. 1.0 öncesi olduğu için tek dosyaya ([sortable-lists.tsx](src/ui/sortable-lists.tsx)) kapatıldı; değişirse yalnız orası değişir                  |
| Dış veri     | `fetch`, Zod ve Dexie üstünde kendi ince katmanı                      | TanStack Query                 | Dört istek var ve önbelleğin çevrimdışı da durması gerekiyor. Tekrar deneme ve istek paylaşma sade kaldı; dış veri artarsa TanStack Query doğru seçimdir                 |
| Ağsız açılış | Kendi service worker'ı                                                | `vite-plugin-pwa`              | Hazır eklenti yüzlerce paket getirir, gereken bir dosya listesi ve üç kuraldır. Saklama kurallarını elle yazmak dikkat ister                                             |
| Satranç      | Kurallar chess.js 1.4, rakip kendi araması                            | Hazır motor (Stockfish)        | Motorun GPL lisansı uygulamayı da bağlar ve dosyası megabaytlarcadır. Kendi araması 6 kB'dır ama iyi bir oyuncuyu yenmez                                                 |
| Denetim      | TypeScript 7.1, Oxlint 1.100                                          | ESLint 10 ve TypeScript 6      | Tip bilgili denetim saniyeler sürüyor. ESLint'in eklenti çeşidi daha geniş                                                                                               |
| Test         | Vitest 5.1, Testing Library, axe                                      | Playwright                     | Hızlı ve kurulum istemez; ekrana çizmediği için görünümü sınayamaz. Playwright [yol haritasında](docs/yol-haritalari/uygulamanin-eksikleri.md#a1-gerçek-tarayıcıda-test) |

Ayrıntılı gerekçeler ilgili belgede: [mimari](docs/mimari.md), [veri modeli](docs/veri-modeli.md),
[tasarım sistemi](docs/tasarim-sistemi.md), [testler ve lint kuralları](docs/test.md).

## Kod nasıl okunur

Belgeler nedeni, dosyaların başındaki Türkçe açıklamalar o dosyanın işini anlatır. Şu sırayla
bakılırsa bütün görülür:

1. [src/app/routes.tsx](src/app/routes.tsx): hangi adres hangi sayfayı açar.
2. [src/db/schema.ts](src/db/schema.ts) ve [src/db/db.ts](src/db/db.ts): kayıtlar ve canlı sorgu.
3. [src/features/today](src/features/today): bir bölümün tamamı, sorgudan ekrana.
4. [src/lib/form.ts](src/lib/form.ts) ve [src/ui/form.tsx](src/ui/form.tsx): bütün formların ortak akışı.
5. [docs/yeni-ozellik-ekleme.md](docs/yeni-ozellik-ekleme.md): aynı düzende yeni bir şey eklemek.

Adlar ve dosyalar İngilizce, ekrandaki yazılar, adresler ve açıklamalar Türkçedir.

## Sınananlar ve sınanmayanlar

- **Sınandı:** Kurallar, her bölümün baştan sona kullanımı, 52 adresin boş ve dolu açılışı, erişilebilirlik
  kuralları (axe), klavyeyle sıralama, yedek alma ve yükleme. Bölüm renklerinin yazı karşıtlığı hesapla denetlenir.
- **Gözle bakıldı:** Bütün sayfalar, koyu tema da içinde, bilgisayar ve telefon boyunda Chrome'da açılıp
  [ekran görüntülerinde](docs/ekran-goruntuleri/README.md) gözden geçirildi. Ağsız açılış, sürüm geçişi ve dört dış servis
  de Chrome'da bir kez denendi; testlerde servislerin yanıtı sahtedir.
- **Sınanmadı:** Gerçek telefon, Firefox ve Safari. Fareyle sürükleme, çoklu dokunma, çizim, fotoğraf kırpma, yazdırma, ses,
  PDF okuma, satrançta bilgisayarın hamlesi, ekranı açık tutma ve e-posta programının açılması denenmedi.
- **Yayın:** `main`e her gönderim [GitHub Pages](docs/mimari.md#yayın)'e çıkar. Testler ayrı bir
  [denetimde](docs/test.md#kendiliğinden-denetim), her gönderimde çalışır; geçmeyen değişiklik `main`e giremez.

## Lisans

[MIT](LICENSE). Kullanılan kütüphanelerin ve Archivo yazı tipinin kendi lisansları geçerlidir.

# Ajanda

100 mini React projesinden 50'sini tek bir uygulamada birleştiren, tek kişilik günlük ajanda: görev,
odak süresi, defter, para, ezber kartları ve iş başvuruları.

Hesap ve sunucu yoktur; her kayıt kullanılan tarayıcıda, o cihazda durur.

| Bugün                                                                                                  | Özet                                                                                                                 |
| ------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------- |
| <img src="docs/ekran-goruntuleri/bugun-bilgisayar.webp" width="430" alt="Bugün sayfası, bilgisayarda"> | <img src="docs/ekran-goruntuleri/ozet-bilgisayar-koyu.webp" width="430" alt="Özet sayfası, bilgisayarda, koyu tema"> |

| Bugün                                                                                            | Para                                                                                                     | Kartlar                                                                                                 | Kariyer                                                                                                  |
| ------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| <img src="docs/ekran-goruntuleri/bugun-telefon.webp" width="200" alt="Bugün sayfası, telefonda"> | <img src="docs/ekran-goruntuleri/para-birikim-telefon.webp" width="200" alt="Birikim hesabı, telefonda"> | <img src="docs/ekran-goruntuleri/kartlar-cevap-telefon.webp" width="200" alt="Kart çalışma, telefonda"> | <img src="docs/ekran-goruntuleri/kariyer-kartvizit-telefon.webp" width="200" alt="Kartvizit, telefonda"> |

Bütün bölümler: [docs/ekran-goruntuleri](docs/ekran-goruntuleri/README.md).

## Çalıştırma

Node.js 22.12 ya da üstü gerekir (Windows'ta `winget install OpenJS.NodeJS.LTS`).

```powershell
npm install
npm run dev
```

Sonra <http://localhost:5173> adresini aç. Uygulama boş gelir; Bugün sayfasındaki "Örnek kayıtları
ekle" her bölümü doldurur, tek tıkla geri silinir.

- PowerShell "running scripts is disabled" derse aynı komutları `npm.cmd` ile yaz ya da Komut İstemi'ni kullan.
- `dist/index.html` çift tıklanarak açılmaz, bir sunucu ister: `npm run build`, ardından `npm run preview`.
- Kayıtlar adrese bağlıdır. `localhost:5173` ile `localhost:4173` ayrı ajandalardır.

| Komut             | Ne yapar                                                       |
| ----------------- | -------------------------------------------------------------- |
| `npm run dev`     | Geliştirme sunucusu                                            |
| `npm run build`   | Tip denetimi ve `dist/` içine üretim derlemesi                 |
| `npm run preview` | Derlenmiş hâli yerelde açar                                    |
| `npm test`        | Bütün testler; `npm run test:watch` değişeni izler             |
| `npm run lint`    | Oxlint, tip bilgisiyle                                         |
| `npm run format`  | Prettier                                                       |
| `npm run check`   | Tip, lint, biçim, test ve derleme; göndermeden önce bu çalışır |
| `npm run list`    | [PROJE-LISTESI.md](PROJE-LISTESI.md) dosyasını yeniden üretir  |

## İçinde ne var

| Bölüm                                                         | Ne işe yarar                                                      | Listeden aldıkları                                                                                                  |
| ------------------------------------------------------------- | ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| [Bugün](docs/bolumler/bugun.md)                               | Görev, sayaç, alışkanlık, geri sayım                              | To-Do List with Drag & Drop, Daily Goals Tracker, Habit Tracker, Custom Countdown Timer ve 5 proje daha             |
| [Odak](docs/bolumler/odak.md)                                 | Odak süresi, mola, saat                                           | Pomodoro Timer, Digital Clock, Battery Percentage Indicator                                                         |
| [Defter](docs/bolumler/defter.md)                             | Markdown not, etiket, çizim, PDF'ten metin                        | Notes Keeping App, Virtual Whiteboard, PDF to Text Extractor, Markdown to HTML Converter, Word Counter App          |
| [Para](docs/bolumler/para.md)                                 | Gelir gider, bütçe, birikim, bölüşme, kur                         | Expense Tracker, Personal Finance Dashboard, Expense Splitter, Currency Converter ve 3 proje daha                   |
| [Kartlar](docs/bolumler/kartlar.md)                           | Aralıklı tekrar ve sınav                                          | Interactive Flashcards App, Online Quiz Portal, AI-Powered Interview Prep App                                       |
| [Kariyer](docs/bolumler/kariyer.md)                           | Başvuru panosu, CV, ilan karşılaştırma, fotoğraf, kartvizit, imza | Job Application Tracker, Interactive Resume Builder, QR Code Generator, Digital Signature Generator ve 6 proje daha |
| [Hesap çubuğu](docs/bolumler/komut-satiri.md)                 | Ctrl K: hesap, birim, tarih, parola, komut                        | Calculator App, Password Generator, Age Calculator, BMI Calculator ve 5 proje daha                                  |
| [Özet, Ayarlar, Yardım](docs/bolumler/ozet-ayarlar-yardim.md) | Dönem özeti, tema, yedek, sorular                                 | Data Visualization Dashboard, JavaScript Color Change App, Notes App with Cloud Sync, FAQ Accordion                 |

Hangi projenin nereye girdiği tek tek [PROJE-LISTESI.md](PROJE-LISTESI.md) içinde. Dışarıda kalan 50
proje ve uygulamanın 33 eksiği için adımlar [docs/yol-haritalari](docs/yol-haritalari/README.md) altında.

Dört proje sunucu ya da yapay zekâ istiyordu; sahte sonuç göstermek yerine şöyle değiştirilerek alındı:

- **Currency Converter:** Kuru kullanıcı yazar, yanında yazıldığı gün durur.
- **AI-Based Resume Analyzer:** Yapay zekâ değil, ilandaki kelimeleri CV'de arayan görünür kurallı bir karşılaştırma.
- **AI-Powered Interview Prep App:** Soruları model üretmez; başvuruya bağlı bir kart destesiyle çalışılır.
- **Notes App with Cloud Sync:** Eşitleme yerine yedek dosyası. Eşitleme [yol haritasında](docs/yol-haritalari/uygulamanin-eksikleri.md#b4-cihazlar-arası-eşitleme).

## Neden bu araçlar

Sürümler 28 Aralık 2026'da npm'den ve resmî belgelerden denetlendi.

| İş         | Seçim                                  | Yerine ne olabilirdi           | Neden                                                                                                                                                                    |
| ---------- | -------------------------------------- | ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Çatı       | React 19.3, Vite 8.4, React Router 8.5 | Next.js 16                     | Bütün veri tarayıcıda, sunucuda çizilecek bir şey yok. Next.js, herkese açık ve aranabilir sayfalar olsaydı doğru seçimdi                                                |
| Performans | React Compiler 1.0                     | Elle `useMemo`, `useCallback`  | Belleğe almayı derleyici yapar, kod sade kalır. Babel üzerinden çalıştığı için derleme biraz uzar                                                                        |
| Kayıt      | Dexie 4.4 (IndexedDB) ve canlı sorgu   | Redux, Zustand, TanStack Query | Tek doğru kaynak veritabanı; değişince ekran kendiliğinden yenilenir, ikinci kopya tutulmaz. Sunucu gelirse TanStack Query yeniden düşünülür                             |
| Form       | `useActionState` ve Zod 4.6            | React Hook Form                | Formlar kısa, React'in kendi yolu yetiyor. Çok alanlı, canlı denetimli formlarda React Hook Form daha rahattır                                                           |
| Doğrulama  | Zod'un klasik sürümü                   | `zod/mini`                     | Okuması kolay. `mini` paketi küçültür ama zincirleme yazımı bırakır                                                                                                      |
| Stil       | CSS Modules ve değişkenler             | Tailwind CSS                   | Kapak rengi çalışırken değişiyor, bütün tonlar tek değişkenden türüyor. Tailwind daha hızlı yazılır, işaretleme kalabalıklaşır                                           |
| Sürükleme  | dnd-kit 0.5                            | Pragmatic drag and drop        | Klavye ve dokunma hazır. 1.0 öncesi olduğu için tek dosyaya ([sortable-lists.tsx](src/ui/sortable-lists.tsx)) kapatıldı; değişirse yalnız orası değişir                  |
| Denetim    | TypeScript 7.1, Oxlint 1.100           | ESLint 10 ve TypeScript 6      | Tip bilgili denetim saniyeler sürüyor. ESLint'in eklenti çeşidi daha geniş                                                                                               |
| Test       | Vitest 5.1, Testing Library, axe       | Playwright                     | Hızlı ve kurulum istemez; ekrana çizmediği için görünümü sınayamaz. Playwright [yol haritasında](docs/yol-haritalari/uygulamanin-eksikleri.md#a1-gerçek-tarayıcıda-test) |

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

- **Sınandı:** Kurallar, her bölümün baştan sona kullanımı, 23 adresin boş ve dolu açılışı, erişilebilirlik
  kuralları (axe), klavyeyle sıralama, yedek alma ve yükleme. Kapak renginin yazı karşıtlığı hesapla denetlenir.
- **Sınanmadı:** Gerçek tarayıcı ve gerçek telefon. Fareyle sürükleme, çizim, fotoğraf kırpma, yazdırma, ses,
  PDF okuma denenmedi. Görünüm, koyu tema da içinde, yalnız [ekran görüntülerinde](docs/ekran-goruntuleri/README.md)
  gözden geçirildi; onlar da tarayıcıdan alınmadı.
- **Yayınlanmadı:** Uygulama hiçbir sunucuya kurulmadı.

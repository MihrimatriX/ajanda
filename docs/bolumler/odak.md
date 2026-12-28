# Odak

Kullanıcı bir görev seçer, süreyi başlatır ve süre bitene kadar o işle uğraşır (`/odak`). Süre dolunca
zil çalar, geçen dakikalar göreve yazılır, sıra molaya gelir. Dört odakta bir mola uzundur. Başka bir
sayfaya geçilse de süre üst çubukta görünmeye devam eder.

Görevle bağı iki yerden kurulur: bu sayfadaki seçici ya da Bugün'deki görevin menüsünden "Buna odaklan".

## Karşıladığı mini projeler

| No  | Özgün ad                     | Durum    | Buradaki karşılığı                                     |
| --- | ---------------------------- | -------- | ------------------------------------------------------ |
| 54  | Pomodoro Timer               | Girdi    | Sayaç; süre göreve yazılır                             |
| 4   | Battery Percentage Indicator | Birleşti | Pil yüzdesi, yalnız destekleyen tarayıcıda             |
| 18  | Custom Range Slider          | Birleşti | Süre sürgüleri; ortak bileşen, asıl yeri Para, Birikim |
| 19  | Digital Clock                | Birleşti | Sayfadaki saat ve sürenin biteceği an                  |

## Dosyalar

| Dosya                                                                   | İşi                                                            |
| ----------------------------------------------------------------------- | -------------------------------------------------------------- |
| [timer.ts](../../src/features/focus/timer.ts)                           | Sayacın kuralları (saf işlevler) ve odağı kaydeden iki işlem   |
| [focus-page.tsx](../../src/features/focus/focus-page.tsx)               | Sayfa: sayaç, cetvel, düğmeler, saat ve pil, kayıtlar, süreler |
| [focus-page.module.css](../../src/features/focus/focus-page.module.css) | Sayfanın yerleşimi, cetvelin çizgileri                         |
| [focus-badge.tsx](../../src/features/focus/focus-badge.tsx)             | Üst çubuktaki süre; bitişi yakalar, zili ve bildirimi başlatır |
| [sessions.ts](../../src/features/focus/sessions.ts)                     | Kayıtların okunması: güne göre, göreve göre                    |
| [chime.ts](../../src/features/focus/chime.ts)                           | Web Audio ile üretilen iki notalık zil                         |
| [use-battery.ts](../../src/features/focus/use-battery.ts)               | Pil bilgisi, yoksa `null`                                      |
| [timer.test.ts](../../src/features/focus/timer.test.ts)                 | Kalan süre, duraklatma, uzun mola, kaydın bir kez yazılması    |
| [focus.test.tsx](../../src/test/flows/focus.test.tsx)                   | Ekrandan başlatma, duraklatma, erken bitirme ve göreve yazılma |

## Veri akışı

Sayacın durumu `documents` tablosundaki tek `timer` kaydıdır:

| Alan        | Anlamı                                                                        |
| ----------- | ----------------------------------------------------------------------------- |
| `phase`     | `focus`, `short` ya da `long`                                                 |
| `endsAt`    | Çalışıyorsa bitiş anı (epoch, ms), duruyorsa `null`                           |
| `remaining` | Dururken kalan saniye. Çalışırken okunmaz                                     |
| `completed` | Biten odak sayısı; uzun molanın sırası bundan çıkar                           |
| `taskId`    | Sürenin yazılacağı görev ya da `null`                                         |
| `minutes`   | Üç aşamanın ayarlı dakikası; ilk hâli 25, 5 ve 15                             |
| `length`    | İçinde bulunulan aşamanın dakikası. Ayar sonradan değişse de kayda bu yazılır |

Biten odaklar `focusSessions` tablosuna eklenir (`taskId`, `day`, `startedAt`, `minutes`). Molalar
kaydedilmez.

1. Sayfadaki düğme `updateDocument('timer', …)` ile kaydı değiştirir. Yeni hâl aynı transaction içinde
   okunan kayıttan hesaplanır, ekrandaki kopyadan değil.
2. `useStoredDocument('timer')` canlı sorgudur. Sayfa ve üst çubuktaki `FocusBadge`, açık diğer
   sekmelerle birlikte yenilenir.
3. `FocusBadge` bitiş anına tek bir `setTimeout` kurar. Süre dolunca `settleTimer` odağı yazar ve
   sıradaki aşamaya geçer.
4. "Bitir, molaya geç" aynı işi erken yapar (`skipPhase`) ve yalnız geçen dakikaları yazar.

Kayıtları üç yer okur: bu sayfadaki bugünün listesi (`useSessionsOn`), [Bugün](bugun.md) sayfasındaki
görev satırları (`useFocusByTask`) ve [Özet](ozet-ayarlar-yardim.md).

## Önemli kararlar

### Geri sayım değil, bitiş anı

```ts
export const remainingSeconds = (timer: Timer, now: number): number =>
  timer.endsAt === null ? timer.remaining : Math.max(0, (timer.endsAt - now) / 1000);
```

- Alternatif: her saniye bir sayıyı azaltmak.
- Artı: tarayıcı arka plandaki sekmeyi yavaşlatsa, sayfa yenilense ya da tarayıcı kapansa da kalan süre
  doğrudur. Hesap saf olduğu için testler saati ilerletir, beklemez.
- Eksi: süre cihazın saatine bağlıdır; saat değiştirilirse bitiş de kayar.

### Durum bileşende değil veritabanında

- Alternatif: sayfada `useState` ya da uygulamayı saran bir context.
- Artı: sayfa değişince ve yenilenince sürer, iki sekme aynı süreyi gösterir, başka bölüm (Bugün'deki
  "Buna odaklan") sayacı tanımadan görevi seçebilir. Yedek dosyasına da girer.
- Eksi: her düğme eşzamansız bir yazmadır, ilk okumada Suspense beklenir.

### Kayıt bir kez yazılır

Uygulama iki sekmede açıksa süre ikisinde de dolar. `settleTimer` okuma, kayıt ve geçişi tek
transaction'da yapar; ikinci sekme aşamayı geçmiş bulur ve `null` alır. Zil ve bildirim yalnız aşamayı
kapatan sekmede çıkar. Alternatif, sekmeler arasında bir lider seçmekti (Web Locks ya da
BroadcastChannel); burada gerekmedi, çünkü IndexedDB yazma işlemlerini zaten sıraya koyar.

### Bitişi üst çubuk yakalar

`FocusBadge` kabukta ([layout.tsx](../../src/app/layout.tsx)) durduğu için hangi sayfada olunursa olunsun
süre kapanır. Zamanlayıcı bir `useEffect` içindedir; `endsAt` değişince ve ekrandaki saat
bitişi geçince yeniden kurulur. İkincisi, erken uyanan zamanlayıcının bitişi kaçırmasını önler;
çalıştırdığı iş `useEffectEvent` ile yazıldığı için bağımlılık listesine girmez.

### Sıradaki aşama kendiliğinden başlamaz

- Alternatif: odak bitince molayı hemen saymaya başlamak.
- Artı: masadan kalkılmışsa boşa süre yazılmaz, gerçek mola kullanıcı başlatınca başlar.
- Eksi: her aşamada bir düğmeye basmak gerekir.

### Bir dakikayı bulmayan odak sayılmaz

Yanlışlıkla başlatılıp bitirilen odak ne kayda ne de dört odaklık sıraya girer. Uzunca süren ama erken
bitirilen odak ise tam sayılır, yalnız geçen dakikası yazılır. Gece yarısını aşan odak bittiği güne
yazılır.

### Belli olmayan görünüm kararları

- Cetvelin çizgileri öğe değil, arka plan desenidir; dakika sayısı `--minutes`, doluluk `--progress`
  değişkeniyle verilir. Ekran okuyucudan gizlidir, aynı bilgi sayaçta yazar.
- Sayaç `role="timer"` taşır. Bu rol kendiliğinden okunmaz; ekran okuyucu her saniye konuşmaz.
- Süre çalışırken sekme başlığında kalan süre yazar. Bunun için sayfa ikinci bir `<title>` çizer.

## Bilinen sınırlar

- Bitiş yalnız uygulama bir sekmede açıkken yakalanır. Sekme kapalıysa zil çalmaz; odak, uygulama
  sonradan açılınca kendi bitiş anıyla yazılır. Sistem bildirimi yoktur.
- Zil, sayfada daha önce hiçbir şeye basılmadıysa çalmaz (tarayıcı kuralı). Firefox ve Safari pil
  bilgisi vermez.
- "Başa al" ve çalışırken başka aşama seçmek, geçen süreyi kaydetmeden siler. Geçen süreyi yazan düğme
  "Bitir, molaya geç"tir.
- Seçili görev bitirilir ya da silinirse seçicide yine görünür (“Silinmiş görev”) ve süre ona yazılır.
- Görev, odak sürerken değiştirilirse sürenin tamamı son seçilen göreve yazılır.
- Kayıtlar bu sayfadan silinemez ve düzeltilemez.

## Nasıl genişletilir

Sıradaki aşamayı kendiliğinden başlatmak:

1. [schema.ts](../../src/db/schema.ts) içindeki `timerSchema`ya `autoStart: z.boolean().default(false)`
   ekle. Varsayılan değer olmazsa eski yedek dosyaları geri yüklenemez.
2. [db.ts](../../src/db/db.ts) içinde `emptyDocuments.timer`a aynı alanı koy. `readDocument` eksik alanı
   tamamlamaz; saklı kaydı olanlar için yeni bir `version(n)` açıp `upgrade` ile doldur.
3. `settleTimer`da `nextPhase(timer)` sonucunu, ayar açıksa `startTimer(…, now)`dan geçir.
4. "Süreler" bölümüne bir `Checkbox` ekle, `timer.test.ts`e iki yönü de yaz.

Sistem bildirimi eklemek:

1. İzni bir düğmeyle iste (`Notification.requestPermission()`); sayfa açılırken sormak reddedilmeye
   yol açar.
2. `FocusBadge` içindeki `settle`de `chime()`ın yanına bildirimi koy. Bu nokta yalnız aşamayı kapatan
   sekmede çalıştığı için bildirim tek çıkar.
3. Uygulama kapalıyken de haber vermek için sunucudan gönderilen push gerekir; bu, sunucusuz yapının
   dışındadır.

Küçük değişiklikler: uzun molanın sıklığı `timer.ts`teki `ROUND`, sürgülerin alt ve üst sınırları
`focus-page.tsx`teki `limits`, zilin notaları `chime.ts`teki frekans listesidir.

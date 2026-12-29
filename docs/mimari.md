# Mimari

Tek sayfalık bir React uygulamasıdır; sunucusu yoktur, `dist/` klasörü durağan dosyalardan oluşur.
Kayıtlar IndexedDB'dedir ([veri-modeli.md](veri-modeli.md)), görünümün kuralları
[tasarim-sistemi.md](tasarim-sistemi.md), sayfaların ayrıntısı [bolumler/](bolumler) içindedir.

## Katmanlar

| Klasör                          | İçinde ne var                                                              | İçe aktarabildiği       |
| ------------------------------- | -------------------------------------------------------------------------- | ----------------------- |
| [src/lib](../src/lib)           | Uygulamayı bilmeyen işlevler ve hook'lar: tarih, para, metin, form, tercih | Yalnız `lib`            |
| [src/ui](../src/ui)             | Kayıt bilmeyen bileşenler: düğme, pencere, alan, liste, grafik, bildirim   | `lib`                   |
| [src/db](../src/db)             | Şemalar, bağlantı, yedek, örnek kayıtlar                                   | `lib`                   |
| [src/features](../src/features) | Bölümler: sayfa, kendi bileşenleri, sorguları ve yazma işlevleri           | `db`, `ui`, `lib`       |
| [src/app](../src/app)           | Kabuk, adres tablosu, hata ekranı, hızlı ekleme, ağsız açılış              | `features`, `ui`, `lib` |

- Bölüm başka bir bölümün işlevini doğrudan içe aktarabilir; Özet harcamaları, Bugün odak sürelerini
  böyle alır. İki klasörün kendi sayfası yoktur, öbürleri kullanır: `ink` ortak çizim (Defter, Kariyer), `outside`
  dış servisin izin kutusu ve kaynak satırıdır (Kariyer, Yaşam, Mola).
- Yukarı doğru iki istisna vardır. Kartlar'ın üç, Mola'nın dört sayfası `NotFound`ı
  [error-view.tsx](../src/app/error-view.tsx)den, hesap çubuğu bölüm listesini
  [nav.ts](../src/app/nav.ts)den alır.
- Katman kuralını bir araç denetlemez, uyum içe aktarmalara bakılarak korunur. Dosya döngüsünü oxlint
  yakalar (`import/no-cycle`).

Alternatif, klasörleri türe göre ayırmaktı (`components`, `hooks`, `services`). Bölüme göre ayırınca bir
işin bütün dosyaları yan yana durur. Eksisi, ortak bir parçanın ne zaman `ui` ya da `lib`e çıkacağına
her seferinde karar vermektir.

## Sayfa açılışı

1. [index.html](../index.html) içindeki kısa betik temayı ve bölümün rengini ilk boyamadan önce uygular.
2. [main.tsx](../src/main.tsx) tercihleri denetlenmiş hâliyle yeniden uygular, `createRoutes()` ile
   yönlendiriciyi kurar. `onizleme` derlemesinin farkları [preview.ts](../src/app/preview.ts)
   içindedir.
3. React Router eşleşen sayfanın `lazy` işlevini çağırır. Kod inene kadar kabuğun yerine
   `HydrateFallback` çizilir; bilerek boştur.
4. Kod inince [Layout](../src/app/layout.tsx) ve sayfa birlikte çizilir.
5. Sayfanın ilk canlı sorgusu Suspense'e düşer. Kabuk görünür, kâğıtta "Açılıyor…" yazar.
6. IndexedDB'den ilk değer gelir, sayfa çizilir ve kayıtlar değiştikçe yenilenir.

Sonraki gezinmelerde eski sayfa, yenisinin kodu inene kadar ekranda kalır; beklemeyi `aria-busy`
söyler. React Router geçişi `startTransition` içinde yaptığı için görünen içerik "Açılıyor…"a dönmez ve
`<ViewTransition>` eski yaprağı yenisiyle değiştirir. Ay, dönem ve arama gibi süzgeçler de adrestedir
(`/para?ay=`, `/ozet?donem=`, `/defter?ara=`), bu yüzden aynı yoldan geçer.

## Veri akışı

```mermaid
flowchart LR
  Kullanici[Form ya da düğme] --> Yazma[Bölümün yazma işlevi]
  Yazma -->|transaction| Depo[(IndexedDB)]
  Depo -->|değişen aralık| Sorgu[Canlı sorgu]
  Sorgu --> Bilesen[Bileşen]
  Bilesen --> Kullanici
  Yazma -->|geri al işlevi| Bildirim[toast]
  Bildirim -->|Geri al| Depo
  Sekme[Başka sekme] --> Depo
```

React Router'ın `loader` ve `action`ı kullanılmaz: kaynak tarayıcıda olduğu için yazmadan sonra yeniden
yüklenecek bir şey yoktur. Context sağlayıcısı da yoktur; bildirim ve tercihler
`useSyncExternalStore` ile okunan modüllerdir.

## Dışarıdan veri

Uygulamanın sunucusu yoktur ama dört küçük şey internetten gelebilir: hava durumu, GitHub profili, bir kedi fotoğrafı ve
bir şaka. Dördü de kapalı başlar ve kullanıcı açmadan hiçbir istek yapılmaz.

```mermaid
flowchart LR
  Sayfa[Sayfa] --> Izin{Servis açık mı?}
  Izin -->|hayır| Kapi[ServiceGate: ne, nereye, aç düğmesi]
  Izin -->|evet| Onbellek[(remoteCache)]
  Onbellek -->|eldeki değer hemen| Sayfa
  Onbellek -->|yok ya da eskidi| Istek[fetchJson]
  Istek -->|Zod ile denetlenmiş yanıt| Onbellek
  Istek -->|hata| Satir[SourceLine: nedeni ve Yenile]
```

| Parça                                                        | İşi                                                                                                                                                                                                         |
| ------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [remote.ts](../src/lib/remote.ts)                            | `fetchJson(adres, şema)`: 10 saniye sınır, çerezsiz ve yönlendiren adres vermeden istek, yanıtı şemayla denetleme. Hataları altı nedene ayırır: `offline`, `timeout`, `missing`, `limit`, `shape`, `failed` |
| [services.ts](../src/db/services.ts)                         | Servislerin açıklaması, açma kapama, önbellek ve `useRemote`                                                                                                                                                |
| [service-gate.tsx](../src/features/outside/service-gate.tsx) | Kapalıyken sayfanın yerinde duran kutu: ne gelir, kime ne gider, tek düğme                                                                                                                                  |
| [source-line.tsx](../src/features/outside/source-line.tsx)   | Altta kaynak, alındığı saat, Yenile ve varsa hata                                                                                                                                                           |

Kurallar:

- **Eski değer boş ekrandan iyidir.** Önce eldeki yanıt çizilir, süresi geçtiyse arkadan yenilenir. Yenilenemezse saatiyle
  birlikte ekranda kalır.
- **Kapatmak silmektir.** Servis kapanınca saklanan yanıtları da gider. Önbellek yedeğe girmez.
- **Anahtar yoktur.** Tarayıcıya giden kodda anahtar saklanamaz; anahtar isteyen servis sunucu ister ve
  [yol haritasındadır](yol-haritalari/disaridan-veri.md).
- **Yanıta güvenilmez.** Şemaya uymayan yanıt `shape` hatasıdır, ekrana yarım veri gelmez.

Alternatif TanStack Query'dir: tekrar deneme, odaklanınca yenileme ve istek paylaşma hazır gelir. Dört istek için gerekmedi
ve ikinci bir önbellek olurdu; burada önbellek de Dexie tablosu olduğu için çevrimdışı açılışta çalışır. Eksisi, tekrar
denemenin elle yazılmış ve sade olmasıdır. Dış veri artarsa ya da sunucu gelirse karar yeniden açılır.

**Yeni bir servis eklemek:**

1. `servicesSchema`ya alanını `.default(false)` ile ekle ([schema.ts](../src/db/schema.ts)), `serviceNames`e adını yaz.
2. `serviceInfo`yu doldur. Ayarlar ve izin kutusu metni buradan alır, `sends` satırı eksiksiz olmalıdır.
3. Yükleyen işlevi bileşenin dışında yaz (`loadForecast` gibi) ve `useRemote(ad, sorgu, işlev, süre)` ile oku.
4. Sayfayı `ServiceGate` ile sar, altına `SourceLine` koy. Servisin kaynak gösterme koşulunu oku.
5. [outside.ts](../src/test/outside.ts)e sahte yanıtını ekle; testler ağa çıkmaz.

## Ayrı iş parçacığı

Satrancın araması bir saniyeyi geçebildiği için [Worker](../src/features/play/chess/worker.ts)'da çalışır. Her soru kendi
Worker'ını açar ve yanıt gelince ya da sayfadan çıkılınca kapatır: iptal etmek kapatmaktır, "hangi yanıt hangi sorunun"
derdi kalmaz. Worker açılamazsa arama sayfanın kendisinde, 300 milisaniye sınırla yapılır.

Ses için dosya ve kütüphane yoktur; [audio.ts](../src/lib/audio.ts) tek bir `AudioContext` paylaşır ve onu ilk dokunuşta
açar, çünkü tarayıcı dokunulmadan ses çıkartmaz.

## Adres tablosunun fabrika olması

[routes.tsx](../src/app/routes.tsx) sabit bir dizi değil, `createRoutes` işlevini dışa açar:

```tsx
/** Kodu kendi parçasında inen sayfa. `path` verilmezse üst yolun kendi sayfasıdır. */
const page = (
  path: string | undefined,
  Component: () => Promise<ComponentType>,
  children?: RouteObject[],
): RouteObject => {
  const lazy = { Component };
  return path === undefined ? { index: true, lazy } : { path, lazy, ...(children && { children }) };
};
```

React Router, inen parçanın işlevini bu `lazy` nesnesinden siler. Aynı dizi ikinci bir yönlendiriciye
verilirse, örneğin her testte yenisi kurulurken, önce açılmış sayfanın ne bileşeni ne `lazy`si bulunur
ve sayfa 404 döner. İşlev her çağrıda yeni nesne kurduğu için bu yaşanmaz.

## Hata sınırları

- **İç sınır** sayfaları sarar. Sayfa hata verirse kabuk ve sekmeler kalır, başka bölüme geçilebilir.
- **Dış sınır** kabuğun kendisindedir. Veritabanı açılmazsa kabuktaki odak rozeti ve örnek şeridi de
  hata verir; o zaman bütün ekranın yerini `ErrorView` alır.

İkisi de `ErrorView`i çizer. Hatanın adına ve mesajına bakıp depolamanın kapalı olmasını, inmeyen
parçayı ve geri kalanını ayırır. Hata hiçbir yere gönderilmez; yığın izi "Teknik ayrıntı"dadır. Adres
değişince sınır kendiliğinden sıfırlanır.

## Form akışı

Ekleme ve düzenleme formları [form.ts](../src/lib/form.ts) içindeki `useFormAction(schema, save)`
hook'undan geçer:

```ts
return useActionState(async (previous: FormState, formData: FormData): Promise<FormState> => {
  const result = parseForm(schema, formData);
  if (!result.ok) return { ...previous, errors: result.errors, values: result.values };
  await save(result.data);
  return { errors: {}, values: {}, saved: previous.saved + 1 };
}, initialFormState);
```

- React, Action bitince formu sıfırlar. Hata olunca yazılanlar bu yüzden `values` ile geri verilir ve
  alan `defaultValue={state.values.title ?? …}` ile dolar.
- `saved` her başarılı kayıtta artar; açık kalan formda `key` olarak kullanılıp alanları tazeler.
- `save` içinde fırlayan hata en yakın hata sınırına gider.
- Formun kendisi `ui/form.tsx`teki `Form`dur: tarayıcının uyarı balonlarını kapatır, gönderim
  geçmezse odağı ilk hatalı alana taşır.
- Alternatif, React Hook Form gibi bir kütüphanedir. Formlar birkaç alanlık olduğu için gerekmedi.
  Eksisi, alan alan canlı denetimin hazır gelmemesidir.
- İstisna: bütçe penceresi `onSubmit` kullanır; on alanın birden sıfırlanması istenmedi.

## Kendiliğinden kaydeden düzenleyiciler

Not, CV, başvuru, kartvizit, imza, birikim, tarif, antrenman, test ve hikâye ekranlarında "Kaydet" düğmesi yoktur, her değişiklik hemen
yazılır. Metin alanları `defaultValue` ile denetimsizdir: değer IndexedDB'den gecikmeli döndüğü için
`value` ile bağlansa imleç sona atlardı. Başka bir kayda geçince alanları `key={id}` tazeler. Bedeli
iki tanedir: her tuş bir yazmadır, başka sekmede yapılan değişiklik açık alanın içine yansımaz.

## Bildirim ve geri alma

[toast.ts](../src/ui/toast.ts) modül düzeyinde tek bir bildirim tutar; veri işlevleri bileşen olmadan
çağırabilir. Bildirim 4, düğme taşıyorsa ("Geri al", yeni sürümde "Yenile") 10 saniye durur. Yenisi eskisinin yerine geçer ve onun geri
alma hakkı da biter. Alternatif, bildirim yığınıdır; tek satır daha sakindir, ama arka arkaya iki silmede
yalnız sonuncusu geri alınır.

## Tercihler, tema ve renk

[preferences.ts](../src/lib/preferences.ts) temayı, rengi, oyun sesini ve son yedeğin gününü `localStorage`da tutar. IndexedDB eşzamanlı
okunamadığı için orada dursaydı sayfa bir an yanlış renkte görünürdü. Anahtarın adı ve alanları
`index.html`deki betikte bir kez daha yazılıdır, ikisi birlikte değişmelidir. Belgeye yalnız
`data-theme` ile, tek renk seçilmişse `--one` ve `--one-deep` yazılır; öbür renkleri `tokens.css` türetir. Bölümün
kendi rengi tercih değildir, adresten gelir ([tasarım sistemi](tasarim-sistemi.md#tonlar)).

## Kabuktaki ortak araçlar

- **Ekle** ([quick-add.tsx](../src/app/quick-add.tsx)): görev, para kaydı ve geri sayım için bölümlerin
  kendi pencerelerini açar, notu doğrudan oluşturup deftere gider. Pencerelerin kodu kabukla iner.
- **Hesap çubuğu** (Ctrl K, Mac'te Cmd K): kodu ilk açılışında iner. Yazılanı
  [evaluate.ts](../src/features/command/evaluate.ts) yorumlar; ayrıntısı
  [komut-satiri.md](bolumler/komut-satiri.md) içindedir.
- **Odak rozeti**: kabukta durduğu için süre hangi sayfada dolarsa dolsun oturum yazılır.

## Kod bölme

Her sayfa kendi parçasıdır. [vite.config.ts](../vite.config.ts) kütüphaneleri üç sabit gruba ayırır;
uygulama kodu değişince tarayıcı bunları yeniden indirmez:

| Parça            | İçeriği                                                        | Boyut (sıkıştırılmamış) | Ne zaman iner              |
| ---------------- | -------------------------------------------------------------- | ----------------------: | -------------------------- |
| `react`          | react, react-dom, react-router, scheduler                      |                  317 kB | Açılışta                   |
| `veri`           | dexie, dexie-react-hooks, zod                                  |                  191 kB | Açılışta                   |
| `radix`          | Radix UI, `cva`, `cn` ve bunların bağımlılıkları               |                  154 kB | Açılışta                   |
| `index`          | Kabuk, ortak parçalar, adres tablosu                           |                   67 kB | Açılışta                   |
| `sortable-lists` | dnd-kit ve sıralanabilir liste                                 |                  121 kB | Bugün ve Kariyer panosunda |
| `chess-page`     | Satranç; chess.js içinde. Arama ayrıca 6 kB'lık Worker dosyası |                   50 kB | Satranç açılınca           |
| `pdf`            | pdf.js; ayrıca 1.272 kB'lık worker dosyası                     |                  444 kB | Deftere PDF alınınca       |

pdf.js, Markdown okuma görünümü, Markdown'dan HTML'e çeviri ve örnek kayıtlar `import()` ile, yalnız
istenince iner; bunları hiç kullanmayan biri kodlarını da indirmez.

## Ağ olmadan açılış

Uygulama bir kez açıldıktan sonra bağlantı yokken de açılır. Bunu bir service worker yapar:

| Dosya                                                  | İşi                                                                               |
| ------------------------------------------------------ | --------------------------------------------------------------------------------- |
| [service-worker.js](../src/app/service-worker.js)      | Dosyaları saklar, bağlantı yokken onları verir. Derlemede `sw.js` olur            |
| [offline-plugin.ts](../scripts/offline-plugin.ts)      | Derlemenin sonunda dosya listesini çıkarıp `sw.js`ye koyar; liste elle tutulmaz   |
| [offline.ts](../src/app/offline.ts)                    | Sayfa tarafı: kaydeder, saatte en çok bir yeni sürüm sorar, varsa "Yenile" önerir |
| [manifest.webmanifest](../public/manifest.webmanifest) | Telefona ve bilgisayara kurulunca adı, simgesi, rengi ve kısayolları              |

- **Sayfa önce ağdan istenir**, üç saniyede gelmezse saklanan açılır. Yaygın yol tersidir (önce saklanan); daha hızlı açılır
  ama yayınlanan sürüm ancak ikinci açılışta görünür. Burada yenilemek yeni sürüm için yeter.
- **Kod önce saklanandan gelir.** `assets/` adları içeriğin özetini taşır, aynı ad aynı içeriktir. Yeni sürüm yalnız değişen
  dosyaları indirir.
- **Bir önceki sürüm de saklanır.** Açık kalmış sekme, sunucudan kalkmış bir sayfanın kodunu oradan bulur. İki sürüm geride
  kalmış sekmede hata ekranı yenilemeyi önerir.
- **Kurulumda inmeyenler:** PDF okuyucu (1,7 MB) ve Vietnamca harfler. İlk kullanımda iner, sonra ağsız da açılır.
- **Geliştirirken çalışmaz** (`npm run dev`), önizleme derlemesinde de yoktur. `npm run preview` ile denenir.
- **Kayıtlar buradan geçmez**, IndexedDB'dedir. Dış servislerin istekleri de geçmez.

Alternatif `vite-plugin-pwa`dır: aynı işi ayarla yapar. Workbox'la birlikte eski Babel ve Rollup'ı da içeren yüzlerce paket
getirdiği için kullanılmadı. Eksisi, saklama kurallarının burada elle yazılı olmasıdır;
[offline.test.ts](../src/app/offline.test.ts) onları sahte ağla sınar.

Simgeler `public/favicon.svg`den çizilmiştir; o değişirse dört PNG de yeniden üretilir. `simge-dolu-512.png` köşesizdir:
telefon onu kendi biçiminde keser, çizim bu yüzden ortadaki güvenli alandadır.

## Yayın

`main`e her gönderimde [pages.yml](../.github/workflows/pages.yml) `npm run build:pages` çalıştırır ve çıkan
`dist-pages/` klasörünü GitHub Pages'e koyar. Klasörü [build-pages.mjs](../scripts/build-pages.mjs) hazırlar:

| Adres               | İçinde ne var                                                                                  |
| ------------------- | ---------------------------------------------------------------------------------------------- |
| `/ajanda/`          | [site/](../site) içindeki tanıtım sayfası; rengi, yazı tipi ve görüntüleri projeden kopyalanır |
| `/ajanda/uygulama/` | Uygulama. Vite'ın `base` değeri yönlendiriciye `basename` olarak da verilir                    |
| `/ajanda/404.html`  | Uygulamanın kopyası; olmayan her dosyanın yerine gelir                                         |

- **Yenileme:** Pages'te "bulunamayan adres `index.html`e gider" kuralı yoktur. `/ajanda/uygulama/para` yenilenince
  `404.html` gelir, uygulama açılır ve adrese kendisi bakar. Bedeli, yanıtın 404 koduyla gelmesidir; ekranda fark etmez.
  Service worker kurulduktan sonra bu yola hiç girilmez.
- **Kayıtlar:** Tarayıcı depolamayı alan adına göre ayırır, yola göre değil. Aynı `github.io` alan adındaki öbür projeler
  aynı depoyu görür; adlar (`ajanda`, `ajanda:tercihler`) çakışmaz ama "site verilerini temizle" hepsini birden siler.
- **Testler** bu iş akışında değil, [denetim.yml](../.github/workflows/denetim.yml)'de çalışır. `main`e yalnız
  denetimi geçen PR girer, yayın birleşmeden sonraki denetimi ayrıca beklemez.

Alternatif, uygulamayı doğrudan `/ajanda/`ya koymaktı. Tanıtım sayfası, boş bir ajandayla karşılaşmadan önce ne olduğunu
ve kayıtların nerede durduğunu anlatsın diye ayrıldı.

## Docker

[Dockerfile](../Dockerfile) uygulamayı derler ve yalnız `dist/` klasörünü nginx imajına koyar;
[compose.yaml](../compose.yaml) onu `localhost:8080`de çalıştırır. Uygulama burada kök adrestedir, tanıtım sayfası yoktur.

- **Adresler:** [nginx.conf](../docker/nginx.conf) olmayan yolu `index.html`e gönderir, yenileme 200 döner. `assets/`
  altında olmayan dosya ise 404'tür; yoksa eski sekme, kod yerine HTML alırdı.
- **Önbellek:** `assets/` bir yıl, `index.html` ve `sw.js` her açılışta sorulur.
- **`.mjs` ve `.webmanifest`:** nginx bu uzantıları tanımaz; türü elle yazılmazsa tarayıcı pdf.js'in Worker'ını çalıştırmaz.
- **Kısıtlar:** Kapı yalnız bu bilgisayara açıktır. Kapsayıcı kök kullanıcı olmadan, salt okunur dosya sistemiyle çalışır.
- **Telefondan açmak:** `compose.yaml`da `127.0.0.1:` silinir. `http://` ile pano ve kamera gibi yetenekler kapalı kalır.

## Bilinen sınırlar

- Dış servisler 29 Aralık 2026'da yayındaki uygulamadan bir kez denendi, dördü de yanıt verdi. Testler sahte yanıtladır;
  servis biçimini değiştirirse test değil ekrandaki "beklenmeyen bir yanıt" haber verir.
- İlk açılışta sayfanın kodu inene kadar yalnız bölümün rengindeki zemin görünür.
- Ağsız açılış `https` ya da `localhost` ister; `http://` ile telefondan açılan adreste çalışmaz.
- Bölümler birbirinin iç dosyalarına ulaşabilir, dışa açık bir `index.ts` sınırı yoktur.

## Yeni bir sayfa eklemek

1. `src/features/<bölüm>/` altında veri işlevlerini `.ts`, sayfayı `<ad>-page.tsx` olarak yaz. Sayfa
   adlandırılmış dışa açımdır ve [Page](../src/ui/page.tsx) ile başlar; belge başlığını o koyar.
2. [routes.tsx](../src/app/routes.tsx) içindeki iç sınırın `children`ına bir `page(...)` satırı ekle.
3. Sekmesi olacaksa [nav.ts](../src/app/nav.ts)ye yaz. Alt çubuk ilk dördü gösterir, sıra önemlidir. Mola'ya oyun
   ekliyorsan yalnız [play-list.ts](../src/features/play/play-list.ts)e yaz.
4. Yeni kayıt türü gerekiyorsa [veri-modeli.md](veri-modeli.md) içindeki yükseltme adımlarını izle.

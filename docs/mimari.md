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
| [src/app](../src/app)           | Kabuk, adres tablosu, hata ekranı, hızlı ekleme                            | `features`, `ui`, `lib` |

- Bölüm başka bir bölümün işlevini doğrudan içe aktarabilir; Özet harcamaları, Bugün odak sürelerini
  böyle alır. `ink` ise kendi sayfası olmayan ortak çizim bölümüdür: Defter ve Kariyer kullanır.
- Yukarı doğru iki istisna vardır. Kartlar'ın üç sayfası `NotFound`ı
  [error-view.tsx](../src/app/error-view.tsx)den, hesap çubuğu bölüm listesini
  [nav.ts](../src/app/nav.ts)den alır.
- Katman kuralını bir araç denetlemez, uyum içe aktarmalara bakılarak korunur. Dosya döngüsünü oxlint
  yakalar (`import/no-cycle`).

Alternatif, klasörleri türe göre ayırmaktı (`components`, `hooks`, `services`). Bölüme göre ayırınca bir
işin bütün dosyaları yan yana durur. Eksisi, ortak bir parçanın ne zaman `ui` ya da `lib`e çıkacağına
her seferinde karar vermektir.

## Sayfa açılışı

1. [index.html](../index.html) içindeki kısa betik tema ve kapak rengini ilk boyamadan önce uygular.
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

Not, CV, başvuru, kartvizit, imza ve birikim ekranlarında "Kaydet" düğmesi yoktur, her değişiklik hemen
yazılır. Metin alanları `defaultValue` ile denetimsizdir: değer IndexedDB'den gecikmeli döndüğü için
`value` ile bağlansa imleç sona atlardı. Başka bir kayda geçince alanları `key={id}` tazeler. Bedeli
iki tanedir: her tuş bir yazmadır, başka sekmede yapılan değişiklik açık alanın içine yansımaz.

## Bildirim ve geri alma

[toast.ts](../src/ui/toast.ts) modül düzeyinde tek bir bildirim tutar; veri işlevleri bileşen olmadan
çağırabilir. Bildirim 4, "Geri al" taşıyorsa 10 saniye durur. Yenisi eskisinin yerine geçer ve onun geri
alma hakkı da biter. Alternatif, bildirim yığınıdır; tek satır daha sakindir, ama arka arkaya iki silmede
yalnız sonuncusu geri alınır.

## Tercihler, tema ve kapak rengi

[preferences.ts](../src/lib/preferences.ts) temayı ve kapağı `localStorage`da tutar. IndexedDB eşzamanlı
okunamadığı için orada dursaydı sayfa bir an yanlış renkte görünürdü. Anahtarın adı ve alanları
`index.html`deki betikte bir kez daha yazılıdır, ikisi birlikte değişmelidir. Belgeye yalnız
`data-theme` ve `--cover` yazılır; öbür renkleri `tokens.css` türetir. Kullanıcının seçtiği kapak,
üstünde beyaz yazı okunana kadar koyulaştırılıp saklanır.

## Kabuktaki ortak araçlar

- **Ekle** ([quick-add.tsx](../src/app/quick-add.tsx)): görev, para kaydı ve geri sayım için bölümlerin
  kendi pencerelerini açar, notu doğrudan oluşturup deftere gider. Pencerelerin kodu kabukla iner.
- **Hesap çubuğu** (Ctrl K, Mac'te Cmd K): kodu ilk açılışında iner. Yazılanı
  [evaluate.ts](../src/features/command/evaluate.ts) yorumlar; ayrıntısı
  [komut-satiri.md](bolumler/komut-satiri.md) içindedir.
- **Odak rozeti**: kabukta durduğu için süre hangi sayfada dolarsa dolsun oturum yazılır.

## Kod bölme

Her sayfa kendi parçasıdır. [vite.config.ts](../vite.config.ts) kütüphaneleri iki sabit gruba ayırır;
uygulama kodu değişince tarayıcı bunları yeniden indirmez:

| Parça            | İçeriği                                    | Boyut (sıkıştırılmamış) | Ne zaman iner              |
| ---------------- | ------------------------------------------ | ----------------------: | -------------------------- |
| `react`          | react, react-dom, react-router, scheduler  |                  317 kB | Açılışta                   |
| `veri`           | dexie, dexie-react-hooks, zod              |                  186 kB | Açılışta                   |
| `index`          | Kabuk, adres tablosu                       |                   48 kB | Açılışta                   |
| `sortable-lists` | dnd-kit ve sıralanabilir liste             |                  121 kB | Bugün ve Kariyer panosunda |
| `pdf`            | pdf.js; ayrıca 1.272 kB'lık worker dosyası |                  444 kB | Deftere PDF alınınca       |

pdf.js, Markdown okuma görünümü, Markdown'dan HTML'e çeviri ve örnek kayıtlar `import()` ile, yalnız
istenince iner; bunları hiç kullanmayan biri kodlarını da indirmez.

## Bilinen sınırlar

- Service worker yoktur. Kayıtlar cihazda dursa da uygulama ağ olmadan açılmaz.
- İlk açılışta sayfanın kodu inene kadar yalnız kapak rengindeki zemin görünür.
- Yeni sürüm yayınlanınca açık kalmış sekme eski parçayı bulamayabilir; hata ekranı yenilemeyi önerir.
- Bölümler birbirinin iç dosyalarına ulaşabilir, dışa açık bir `index.ts` sınırı yoktur.

## Yeni bir sayfa eklemek

1. `src/features/<bölüm>/` altında veri işlevlerini `.ts`, sayfayı `<ad>-page.tsx` olarak yaz. Sayfa
   adlandırılmış dışa açımdır ve [Page](../src/ui/page.tsx) ile başlar; belge başlığını o koyar.
2. [routes.tsx](../src/app/routes.tsx) içindeki iç sınırın `children`ına bir `page(...)` satırı ekle.
3. Sekmesi olacaksa [nav.ts](../src/app/nav.ts)ye yaz. Alt çubuk ilk dördü gösterir, sıra önemlidir.
4. Yeni kayıt türü gerekiyorsa [veri-modeli.md](veri-modeli.md) içindeki yükseltme adımlarını izle.

# Yeni özellik eklemek

Aşağıdaki sıra, uygulamadaki en küçük tam örnek olan **Geri sayım** üzerinden anlatılır. Her adımda
bakılacak gerçek dosya yazılıdır; yeni özellik aynı kalıbı izler.

## 0. Önce kapsam

- Tek cümleyle yaz: kim, ne zaman, neyi yapacak? "Beklediğim günlere kaç gün kaldığını sabah göreceğim."
- Var olan bir bölüme sığıyor mu? Yeni sekme en son çaredir; telefondaki alt çubukta yalnız dört yer var.
- Dışarıdan veri istiyorsa [dış veri katmanını](mimari.md#dışarıdan-veri) kullan; servis kapalı başlar. Anahtar ya da
  sunucu istiyorsa önce [yol haritalarındaki](yol-haritalari/README.md) ortak işe bak.

## 1. Kayıt

Biçimi [schema.ts](../src/db/schema.ts)ye yaz, tablosunu [db.ts](../src/db/db.ts)ye ekle. Yayınlanmış bir
sürümden sonra bu yeni bir `version(n)` demektir; sıralı liste
[veri-modeli.md](veri-modeli.md#şema-sürümü-yükseltme) içinde. Yedek ve örnek kayıtlar da orada anlatılır,
atlanırsa yeni kayıtlar yedeğe girmez.

## 2. Kural

React bilmeyen kısmı ayrı `.ts` dosyasına koy ve hemen testini yaz.
[countdown-items.ts](../src/features/today/countdown-items.ts) yalnız "hangileri, hangi sırayla" sorusunu
yanıtlar; [today.test.ts](../src/features/today/today.test.ts) bunu bileşen olmadan sınar.

## 3. Form

[countdowns.tsx](../src/features/today/countdowns.tsx) içindeki `CountdownDialog`:

1. Zod şeması; hata metinleri kullanıcıya ne yapacağını söyler ("Bir gün seç.").
2. `useFormAction(şema, kaydet)`; `<Form action errors>` ilk hatalı alana odaklanır.
3. Alanlar `defaultValue={state.values.x ?? item?.x ?? ''}` ile dolar, `value` ile bağlanmaz. Nedeni:
   [mimari.md](mimari.md#form-akışı).
4. Aynı pencere hem ekler hem düzenler.

## 4. Ekran

1. Okuma: `useSuspendingLiveQuery(sorgu, [anahtar])`. Yükleniyor durumu yazılmaz, Suspense üstlenir.
2. Silme onay sormaz, geri alınır: `toast('Geri sayım silindi.', () => db.countdowns.put(item))`.
3. Boş durum `Empty` ile, ne yapılacağını söyleyen bir düğmeyle.
4. Yeni sayfaysa [mimari.md](mimari.md#yeni-bir-sayfa-eklemek) içindeki dört adım.
5. Görünüm için [bileşen kontrol listesi](tasarim-sistemi.md#yeni-bileşen-kontrol-listesi).

## 5. Test ve belge

1. Akış testi: aç, ekle, düzenle, sil, geri al ([src/test/flows](../src/test/flows)). Kalıbı
   [test.md](test.md#yeni-test-yazmak) içinde.
2. Yeni adres varsa [routes.test.tsx](../src/test/routes.test.tsx)teki listeye ekle.
3. Dosyanın başına Türkçe açıklama: ne işe yarar, bilinmesi gereken karar ne. Koddan okunan şey yazılmaz.
4. Bölüm belgesini güncelle: davranış, karar, bilinen sınır.
5. 100 projelik listeden bir proje alındıysa
   [catalog.json](../src/features/help/catalog.json) satırını değiştir, `npm run list` çalıştır, yol haritasındaki
   notunu kaldır.
6. `npm run check`.

## Sık yapılan hatalar

| Belirti                                | Neden                                                                            |
| -------------------------------------- | -------------------------------------------------------------------------------- |
| Yazarken imleç sona atlıyor            | Canlı sorgudan gelen değer `value` ile bağlanmış; `defaultValue` ve `key` kullan |
| Hatadan sonra form boşalıyor           | `state.values` geri verilmemiş                                                   |
| Kayıt eklendi ama liste değişmedi      | Sorgu işlevi o tabloyu okumuyor; Dexie yalnız okunan tabloları izler             |
| Bir gün kayıyor                        | `toISOString()` kullanılmış; gün için `lib/dates.ts`teki `DayKey` işlevleri var  |
| Küçük harfe çevirince `I` bozuluyor    | `toLowerCase()` yerine `lib/text.ts`teki `lower`                                 |
| Derleyici "ref okunuyor" diye uyarıyor | Ref'i çizim sırasında okuma; olayda ya da `useEffect` içinde oku                 |

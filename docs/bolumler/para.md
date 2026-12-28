# Para

Dört alt sayfadan oluşur. **Bu ay** (`/para`) gelir ve harcamaları yazar, kategori bütçelerini izler.
**Birikim** (`/para/birikim`) aylık yatırılan paranın yıllar içinde ne olacağını hesaplar. **Bölüşme**
(`/para/bolusme`) ortak bir hesabı kişilere böler ve kimin kime ne ödeyeceğini söyler. **Kur**
(`/para/kur`) elle girilen kurlarla para çevirir.

## Karşıladığı mini projeler

|  No | Özgün ad                     | Buradaki karşılığı                                    |
| --: | ---------------------------- | ----------------------------------------------------- |
|  15 | Compound Interest Calculator | Birikim                                               |
|  18 | Custom Range Slider          | Ortak sürgü: [ui/slider.tsx](../../src/ui/slider.tsx) |
|  23 | Expense Tracker              | Bu ay: kayıtlar                                       |
|  32 | JavaScript Tip Calculator    | Bölüşme: bahşiş sürgüsü                               |
|  53 | Expense Splitter             | Bölüşme                                               |
|  57 | Currency Converter           | Kur                                                   |
|  88 | Personal Finance Dashboard   | Bu ay: toplamlar ve bütçeler                          |

## Dosyalar

| Dosya                                                         | İşi                                                                 |
| ------------------------------------------------------------- | ------------------------------------------------------------------- |
| [money-layout.tsx](../../src/features/money/money-layout.tsx) | Başlık ve dört alt sekme                                            |
| [entries.ts](../../src/features/money/entries.ts)             | Kategoriler, kayıt ve bütçe sorguları, toplamlar                    |
| [ledger-page.tsx](../../src/features/money/ledger-page.tsx)   | Bu ay sayfası ve bütçe penceresi                                    |
| [amount.ts](../../src/features/money/amount.ts)               | Tutar alanının ortak şeması: sıfırdan büyük, en çok bir milyar lira |
| [entry-dialog.tsx](../../src/features/money/entry-dialog.tsx) | Harcama ve gelir penceresi                                          |
| [savings.ts](../../src/features/money/savings.ts)             | Bileşik getiri hesabı                                               |
| [savings-page.tsx](../../src/features/money/savings-page.tsx) | Dört sürgü ve sütun grafik                                          |
| [split.ts](../../src/features/money/split.ts)                 | Paylar, kuruş bölme, borç kapatma                                   |
| [split-page.tsx](../../src/features/money/split-page.tsx)     | Kişiler, kalemler, sonuç                                            |
| [rates.ts](../../src/features/money/rates.ts)                 | Kur sorgusu, çevirme, eskime sınırı                                 |
| [rates-page.tsx](../../src/features/money/rates-page.tsx)     | Çevirici ve kur listesi                                             |
| [money.test.ts](../../src/features/money/money.test.ts)       | Bölme, borç kapatma, birikim, kur ve toplam testleri                |

Ekran akışları: [src/test/flows/money.test.tsx](../../src/test/flows/money.test.tsx).

## Veri akışı

| Sayfa   | Okuduğu                          | Yazma yolu                                                 |
| ------- | -------------------------------- | ---------------------------------------------------------- |
| Bu ay   | `entries` (seçili ay), `budgets` | `saveEntry`, `deleteEntry`, `saveBudgets`                  |
| Birikim | `documents` içinde `savings`     | `updateDocument('savings', …)`, her sürgü hareketinde      |
| Bölüşme | `documents` içinde `bill`        | `updateDocument('bill', …)`; “Geri al” `writeDocument` ile |
| Kur     | `rates`                          | `db.rates.put`, `db.rates.delete`                          |

Sorgular `useSuspendingLiveQuery` ile canlıdır. Bölüşme'nin sonucundaki “Harcamama yaz” kişinin payını
kayıt penceresine taşır; kullanıcı onaylayınca Bu ay'a sıradan bir harcama olarak düşer. Kurları hesap
çubuğu da okur ([komut-satiri.md](komut-satiri.md)), kategori toplamını Özet de kullanır.

## Hesaplar

### Para kuruştur

Kayıt, bütçe ve bölüşme tutarları kuruş cinsinden tam sayı saklanır (`Kurus`). Ondalıklı TL ile
toplansaydı 0,1 + 0,2 türü artıklar kayda girerdi. TL'ye yalnız ekrana yazarken ve forma koyarken
çevrilir. Tek istisna Birikim'dir: orada değerler TL'dir ve ara sonuçlar yuvarlanmaz, çünkü çıkan sayı
hesap hareketi değil tahmindir.

### Bileşik faiz

Yıllık oran nominaldir, her ay on ikide biri işler (`r = yıllık / 12`). Aylık katkı ay sonunda eklenir:

```ts
for (let month = 1; month <= years * 12; month += 1) {
  balance = balance * (1 + rate) + monthly;
```

`A` başlangıç, `K` aylık katkı, `n` ay sayısı olmak üzere kapalı karşılığı `A(1 + r)^n + K((1 + r)^n - 1) / r`
formülüdür; test ikisini karşılaştırır. Döngü seçildi, çünkü grafik her yılın değerini ister ve oran
sıfırken formüldeki bölme tanımsız kalır.

Aylık işleyen oranın yıllık karşılığı `(1 + oran / 12)^12 - 1` ile bulunur ve sürgülerin altında
yazar: %30 nominal, yılda yaklaşık %34,5 eder.

### Kuruş kaybetmeden bölmek

Tutar kişi sayısına tam bölünmezse artan kuruşlar baştaki kişilere birer birer verilir:

```ts
export function divide(amount: Kurus, count: number): Kurus[] {
  const base = Math.floor(amount / count);
  const rest = amount - base * count;
  return Array.from({ length: count }, (_, i) => base + (i < rest ? 1 : 0));
}
```

100 TL üç kişiye 33,34 + 33,33 + 33,33 olur. Bahşiş kalem kalem yuvarlanır ve toplam da aynı
yuvarlanmış kalemlerden çıkar; payların toplamı bu yüzden hesabın toplamına her zaman eşittir.

### Borçları az aktarımla kapatmak

Herkesin bakiyesi ödediği ile payının farkıdır ve bakiyelerin toplamı sıfırdır. `settle` her adımda en
borçluyu en alacaklıyla eşler, küçük olan tutarı aktarır. Her aktarım en az bir kişiyi sıfırlar,
sonuncusu iki kişiyi; böylece en çok `kişi - 1` aktarım çıkar.

En az sayıyı kesin bulmak NP-zor bir alt küme sorunudur. Bu yol dört kişiye kadar hep en azı bulur;
daha kalabalıkta, kendi içinde sıfırlanan bir alt grubu kaçırabilir. -4, -3, -2, +4, +5 bakiyelerinde üç
aktarım yeterken dört çıkarır. Sonuç yine doğrudur, yalnız bir aktarım fazladır.

## Önemli kararlar

### Kur elle girilir

- Seçilen: kullanıcı kuru ve gününü yazar, uygulama saklar.
- Alternatif: bir kur servisinden çekmek.
- Artı: uygulama hiçbir sunucuya bağlanmaz, anahtar ve kota yoktur, internetsiz çalışır.
- Eksi: kur eskir. Bu yüzden her kur ait olduğu günle saklanır, sonuç o günle gösterilir ve yedi günden
  eskiyse kırmızı uyarı çıkar. İki kur kullanıldığında eski olanın günü yazılır.

Bütün kurlar TL karşılığıdır; USD'den EUR'ya geçiş TL üzerinden bulunur, çapraz kur girilmez.

### Seçili ay adrestedir

Ay `?ay=2026-11` olarak adreste durur. State'te tutulsaydı geri tuşu ay değiştirmez, sayfa yenilenince
bu aya dönülürdü. Bu ay seçiliyken adres temiz kalır; geçersiz değer bu ay sayılır.

### Hesap bölüşme tek belgedir

Kişiler ve kalemler ayrı tablolara değil tek `bill` belgesine yazılır. Hep birlikte okundukları için
birleştirme sorgusu gerekmez, “Geri al” eski belgeyi geri koyar. Eksisi, aynı anda yalnız bir hesap
tutulabilmesi ve geçmiş hesapların saklanmamasıdır.

### Bütçe formu Form Action kullanmaz

Öbür formlar `useFormAction` ile çalışır. Bütçe penceresinde on alan vardır; React, Action bitince formu
sıfırladığı için hatada hepsinin geri doldurulması gerekirdi. `onSubmit` ile alanlar yerinde kalır.

### Kategoriler sabittir

Kategori listesi koddadır, kayıt kategorinin adını saklar. Ayrı tablo ve yönetim ekranı istemez; eksisi,
kullanıcının kendi kategorisini ekleyememesidir.

## Bilinen sınırlar

- Bütçeler aya bağlı değildir; sınır değişince geçmiş aylar da yeni sınırla gösterilir.
- Yinelenen kayıt (kira, maaş) yoktur, her ay yeniden yazılır.
- Birikim vergi, enflasyon ve kuruş yuvarlamasını hesaba katmaz; ilk ikisini sayfa da söyler.
- Bölüşme'ye sonradan eklenen kişi eski kalemlere kendiliğinden girmez. Bir kalemi yalnız başına
  üstlenen kişi çıkarılırsa kalem kalan herkese bölünür.
- Bölüşme'de silinen tek bir kalem geri alınamaz; kişi çıkarma ve hesabı temizleme geri alınabilir.
- Artan kuruş hep listedeki ilk kişilere yazılır, dönüşümlü dağıtılmaz.
- Para birimi başına tek kur tutulur, geçmiş kurlar saklanmaz.

## Nasıl genişletilir

Yeni bir kategori: `entries.ts` içindeki `categories` dizisine adını ekle; pencere, bütçe formu ve
çubuklar kendiliğinden görür. Var olan bir adı değiştirmek için [db.ts](../../src/db/db.ts) içinde yeni bir
`version(n)` açıp `upgrade` ile `entries` ve `budgets` satırlarını da çevir.

Yeni bir alt sayfa:

1. Hesabı bileşenden ayrı bir `.ts` dosyasında, React'siz yaz ve `money.test.ts`te sına.
2. Sayfayı `Section` ile kur. Tek kopya duran ayarlar için `documents`e yeni bir anahtar aç:
   [schema.ts](../../src/db/schema.ts) içindeki `documentSchemas` ve `db.ts` içindeki `emptyDocuments`.
3. Adresi [routes.tsx](../../src/app/routes.tsx) içindeki `para` yolunun altına, sekmeyi
   `money-layout.tsx` içindeki `items` dizisine ekle.
4. Hesap çubuğunda adıyla bulunsun diye `evaluate.ts` içindeki `pages` dizisine bir satır yaz.

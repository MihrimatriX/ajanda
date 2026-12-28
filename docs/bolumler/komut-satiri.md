# Hesap çubuğu

Her sayfada Ctrl K (Mac'te ⌘ K) ya da üst çubuktaki “Hesapla ya da git” düğmesiyle açılan tek satır.
Kullanıcı yazarken sonuç altta görünür: hesap, yaş, vücut kitle indeksi, sıcaklık, kur, parola, örnek kişi. Sayfa
adı yazarsa oraya gider, `görev:` ile başlarsa bugüne görev ekler. Ok tuşları satır seçer, Enter
seçilen satırın işini yapar (kopyala, git, ekle), Esc kapatır.

| Yazılan                          | Sonuç                                                    |
| -------------------------------- | -------------------------------------------------------- |
| `1250 + %20`                     | 1.500                                                    |
| `yaş 12.05.1994`                 | Bugünkü yaş ve sıradaki doğum gününe kalan gün           |
| `vki 72 178` ya da `vki 72 1,78` | Vücut kitle indeksi ve aralığı                           |
| `72 f c`, `300 k`                | Sıcaklık; hedef yazılmazsa C'den F'ye, öbürlerinden C'ye |
| `100 usd`, `100 usd eur`         | Senin girdiğin kurla çevirme; hedef yazılmazsa TL        |
| `parola 20`                      | 20 karakterlik parola (8 ile 64 arası, varsayılan 20)    |
| `parola kelime 6`                | Altı kelimelik parola (4 ile 12 arası, varsayılan 6)     |
| `kişi`, `kişi 5`                 | Uydurma kişi bilgisi; en çok 20 kişi, kopyalanınca tablo |
| `görev: süt al`                  | Bugün listesine görev                                    |
| `kartv`                          | Kartvizit sayfasına gider                                |

## Karşıladığı mini projeler

|  No | Özgün ad                  | Buradaki karşılığı |
| --: | ------------------------- | ------------------ |
|   1 | Age Calculator            | `yaş 12.05.1994`   |
|   6 | BMI Calculator            | `vki 72 178`       |
|   7 | BMI Calculator (Flask)    | 6 ile aynı         |
|  10 | Calculator App            | `1250 * %18`       |
|  37 | Password Generator        | `parola 20`        |
|  38 | Password Generator        | 37 ile aynı        |
|  41 | Random User Generator     | `kişi 5`           |
|  42 | Random Word Generator     | `parola kelime 5`  |
|  49 | Simple Calculator (Flask) | 10 ile aynı        |
|  50 | Temperature Converter     | `72 f c`           |

Listede on ayrı uygulama olan bu işlerin her birine sayfa açılmadı. Hepsi “bir satır yaz, bir
sonuç al” biçimindedir; tek çubuk hem öğrenmesi hem açması kolay olandır.

## Dosyalar

| Dosya                                                           | İşi                                                                |
| --------------------------------------------------------------- | ------------------------------------------------------------------ |
| [command-bar.tsx](../../src/features/command/command-bar.tsx)   | Pencere, yazı alanı, sonuç listesi, klavye, seçilen sonucun eylemi |
| [evaluate.ts](../../src/features/command/evaluate.ts)           | Satırı yorumlar, `Result` listesi döndürür; örnekler de burada     |
| [calculate.ts](../../src/features/command/calculate.ts)         | Hesap makinesi: parçalama ve ayrıştırma                            |
| [password.ts](../../src/features/command/password.ts)           | Parola, kelimeli parola, güç                                       |
| [person.ts](../../src/features/command/person.ts)               | Örnek kişi: ad, e-posta, telefon, şehir                            |
| [words.ts](../../src/features/command/words.ts)                 | 498 kelimelik Türkçe sözlük                                        |
| [evaluate.test.ts](../../src/features/command/evaluate.test.ts) | Hesap, komut ve parola testleri                                    |
| [lib/random.ts](../../src/lib/random.ts)                        | Yansız rastgele sayı, seçme, karıştırma                            |

Çubuğu açan kısayol ve düğme [app/layout.tsx](../../src/app/layout.tsx) içindedir. Kod ayrı parçadır,
ilk açılışta iner.

## Veri akışı

1. Her tuşta `CommandBar`, `evaluate(text, { today, rates })` çağırır. `rates`, `useRates()` ile
   `rates` tablosundan gelir; başka tablo okunmaz.
2. `evaluate` satırı sırayla komutlara sorar. İlk `null` olmayan yanıt sonuçtur; adı eşleşen sayfalar
   onun altına eklenir.

   ```ts
   const result =
     age(query, context) ??
     bodyMassIndex(query) ??
     temperature(query) ??
     password(query) ??
     currency(query, context) ??
     calculation(text);
   ```

3. Seçilen sonucun `kind` alanı eylemi belirler: `value` ve `password` panoya kopyalanır, `go` sayfaya
   gider, `task` `addTask` ile `tasks` tablosuna yazar, `info` yalnız okunur.

Üç harfli sözcük yalnız tarayıcının bildiği bir para birimiyse (`Intl.supportedValuesOf`) ya da kuru
girilmişse kur sorusu sayılır; `3 gün` böylece para birimi sanılmaz.

Komutlar, harfleri sadeleştirilmiş metinle (`fold`) eşleşir; “YAŞ”, “yaş” ve “yas” aynıdır. Yalnız
görev bundan önce ayrılır, çünkü başlığı yazıldığı gibi kaydedilmelidir.

## Hesap makinesi

`tokenize` metni sayı ve işaretlere ayırır, `Parser` özyinelemeli inişle hesaplar. Her öncelik düzeyi
bir yöntemdir:

```
sum     = product { ("+" | "-") product }
product = unary { ("*" | "/") unary }
unary   = ("+" | "-") unary | power
power   = atom [ "^" unary ]
atom    = "%" value | value [ "%" ]
value   = number | "(" sum ")"
```

- Üs sağdan birleşir ve eksiden önce uygulanır: `2 ^ 3 ^ 2` = 512, `-2 ^ 2` = -4.
- Yüzde sıradan bir sayı değildir. Toplama ve çıkarmada solundaki toplamın yüzdesidir, çarpma ve
  bölmede orandır: `100 + %18` = 118, `200 * %50` = 100, `100 + %18 + %18` = 139,24.
- `×`, `·`, `x` çarpma, `÷` ve `:` bölme, `−` eksi olarak okunur.
- Sayılar Türkçe yazımla okunur: `1.250,50`. `1.250` bin iki yüz elli, `2.5` iki buçuktur.
- Sonuç 12 anlamlı basamağa yuvarlanır; `0,1 + 0,2` tam 0,3 verir.

Yarım kalan işlem (`5 +`) hata değildir, sonuç göstermez. Yalnız matematik hatası (`5 / 0`) yazıyla
söylenir; sıfırın eksi üssü ve eksi sayının kesirli üssü de böyledir. İki durum `CalculationError`ın
iletisi olup olmamasıyla ayrılır. 500 parçadan uzun işlem hesaplanmaz.

## Önemli kararlar

### Kendi ayrıştırıcısı

- Alternatif 1: `eval` ya da `new Function`. Yazılan metin kod olarak çalışır ve `%` JavaScript'te
  kalan demektir.
- Alternatif 2: hazır bir matematik kitaplığı. Türkçe sayı ve Türkçe yüzde yine elle çevrilecekti;
  birim, matris ve değişken gibi burada kullanılmayan kod da inerdi.
- Artı: küçük, bağımlılığı yok, hata iletileri Türkçe, davranışı testle sabit.
- Eksi: fonksiyon (`karekök`, `sin`), değişken ve gizli çarpma (`2(3)`) yok; gerekirse elle eklenir.

### Rastgelelik `crypto`dan ve yansız

`Math.random` tahmin edilebilir olduğu için parolada kullanılmaz. `crypto.getRandomValues` 32 bitlik bir
sayı verir; bunu doğrudan `% max` ile küçültmek, 2^32 `max`a tam bölünmediğinde küçük değerleri biraz
daha sık seçer. Bu yüzden taşan aralık atılır ve yeniden çekilir:

```ts
const limit = Math.floor(0x1_0000_0000 / max) * max;
const buffer = new Uint32Array(1);
let value: number;
do {
  crypto.getRandomValues(buffer);
  value = buffer[0] ?? 0;
} while (value >= limit);
return value % max;
```

Parola dört gruptan (küçük harf, büyük harf, rakam, işaret) en az birer karakter alır, sonra
karıştırılır. Karışan karakterler (`l`, `I`, `1`, `O`, `o`, `0`) alfabede yoktur, 65 karakter kalır.

Güç, parolaya bakarak değil üretilişinden hesaplanır: karakterde `uzunluk × log2(65)`, kelimede
`sayı × log2(498)`. 20 karakter 120 bit, 6 kelime 53 bit eder. Eşikler 45, 60 ve 80 bittir (zayıf, orta,
güçlü, çok güçlü).

### Sonuç, çizimde değil yazma olayında hesaplanır

Sonuç metinden türer, yani normalde state'e konmazdı. Ama parola rastgeledir: çizimde hesaplansa her
çizimde değişir, bileşen de saf olmazdı. “Başka üret” aynı satırı yeniden değerlendirir.

### Komutlar düzenli ifadeyle tanınır

Komut adından işleve giden bir tablo yoktur, çünkü `72 f c` ve `100 usd` bir adla başlamaz. Eksisi,
sıranın önem taşımasıdır.

## Bilinen sınırlar

- Zorunlu dört grup, kısa parolanın gerçek gücünü yazılandan biraz düşürür; 8 karakterde fark 1 biti geçer.
- Not ve görevlerin içinde arama yapmaz; yalnız sayfa adlarını bulur (Mola'daki oyunlar da içinde).
- Geçmiş tutulmaz; önceki sonuç yeni satırda kullanılamaz.

## Yeni bir komut ekleme

Örnek: mili kilometreye çeviren `5 mil`. Bu kod depoda yoktur, yolu göstermek içindir.

1. `evaluate.ts` içinde `string` alıp `Result | null` döndüren bir işlev yaz. Satır sana ait değilse
   `null` dön:

   ```ts
   function miles(query: string): Result | null {
     const typed = new RegExp(`^(${number})\\s*mil$`).exec(query)?.[1];
     const value = parseNumber(typed ?? '');
     if (value === null) return null;
     const title = `${formatNumber(value * 1.609344)} km`;
     return { kind: 'value', title, detail: `${formatNumber(value)} mil`, copy: title };
   }
   ```

2. `evaluate` içindeki `??` zincirine ekle. `mil` üç harflidir, bu yüzden `currency`den önce gelmelidir;
   yoksa para birimi sanılır. `calculation` hep sonda kalır.
3. `examples` dizisine bir satır ekle. Örnek hem boş çubukta hem Yardım sayfasında görünür;
   `evaluate.test.ts` her örneğin sonuç verdiğini kendiliğinden sınar.
4. Beklenen değer ve sınır durumları için aynı test dosyasına bir test yaz.
5. Komut veritabanından bir şey istiyorsa sorguyu komutun içinde açma: `Context`e alan ekle ve değeri
   `CommandBar`da canlı sorguyla ver.
6. Yeni bir eylem gerekiyorsa `Result`a yeni bir `kind` ekle. `command-bar.tsx` içindeki `icons`, `hints`
   ve `run` tamamlanmadan tip denetimi ya da oxlint geçmez.

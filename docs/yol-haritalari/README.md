# Yol haritaları

Dışarıda kalan 50 projenin ve uygulamanın kendi eksiklerinin tek tek notu. Her birinde aynı şeyler
yazar: neden yok, ne ister, nereye girer, hangi adımlarla yapılır, hangi seçenek neden önerilir ve ne
zaman bitmiş sayılır.

| Belge                                                | İçinde                                                             | Sayı |
| ---------------------------------------------------- | ------------------------------------------------------------------ | ---: |
| [uygulamanin-eksikleri.md](uygulamanin-eksikleri.md) | Ajanda'nın kendi eksikleri: test, ağsız açılış, eşitleme, bölümler |   33 |
| [disaridan-veri.md](disaridan-veri.md)               | Hava, film, kripto, borsa, haber                                   |   13 |
| [sunucu-isteyenler.md](sunucu-isteyenler.md)         | Blog, yorum, anket, dosya paylaşımı, kod çalıştırma                |    8 |
| [yapay-zeka.md](yapay-zeka.md)                       | Çeviri, yazım denetimi, sohbet, özet                               |    5 |
| [tarayici-yetenekleri.md](tarayici-yetenekleri.md)   | Sesle yazma, eklenti, sesli komut                                  |    3 |
| [oyun-ve-eglence.md](oyun-ve-eglence.md)             | Oyunlar, müzik, hikâye, test                                       |   13 |
| [ayri-konular.md](ayri-konular.md)                   | Tarif, antrenman, podcast, mağaza                                  |    8 |

100 projenin tamamı: [PROJE-LISTESI.md](../../PROJE-LISTESI.md). Dışarıda kalanların satırından buraya
bağlantı vardır.

## Önerilen sıra

Sıralamanın ölçütü: önce eldekini sağlamlaştıran, sonra çok şeyin önünü açan, en son ayrı ürün olan.

1. **Güven:** A1 gerçek tarayıcı testleri, A2 telefon, A3 otomatik denetim. Bugün en büyük bilinmeyen budur.
2. **Kaybetmeme:** B3 yedek hatırlatması, A4 yayınlama, B1 ağsız açılış.
3. **Her gün hissedilen küçükler:** G1 kayıtlarda arama, H1 yinelenen harcamalar, D2 geçmiş hafta, E1 bildirim.
4. **Dış veri:** katman, H3 kur, 47 hava. Sunucu gerekmez.
5. **Cihazdaki yapay zekâ:** 63 çeviri. Sunucu gerekmez.
6. **İnce sunucu:** B4 eşitleme ile birlikte düşünülür; 25, 94 ve 56 bunun üstüne oturur.
7. **Ayrı uygulamalar:** oyunlar, anket, antrenman, tarif. Ajanda'ya eklenmez, iskeleti kullanılır.

## Hangisi neyin önünü açıyor

```mermaid
flowchart LR
  veri[Dış veri katmanı] --> hava[47, 73 hava]
  veri --> kur[H3 kur, 74 kripto]
  veri --> github[28 GitHub]
  sunucu[İnce sunucu] --> film[25, 34, 9 film]
  sunucu --> model[Model ucu]
  sunucu --> esit[B4 eşitleme]
  sunucu --> anket[99, 93, 66]
  model --> yz[94, 56, 81, 96]
  resim[F1 notlara resim] --> gorsel[30 görsel arama]
  resim --> kart[I2 resimli kart]
  ses[55 sesle yazma] --> komut[95 sesli komut]
  oyun[Oyun uygulaması] --> oyunlar[13 oyun, 58 yazma hızı]
```

## Notlar nasıl okunmalı

- **Tarih:** Servis koşulları, fiyatlar ve sürümler 28 Aralık 2026'da kaynağından okundu, bağlantıları her
  belgenin altındadır. Okunamayanların yanında "doğrulanmadı" yazar. Başlarken yeniden bakılmalı.
- **Boy:** Küçük bir iki dosya, orta yeni bir parça ya da tablo, büyük yeni bir altyapı ya da ayrı uygulama.
  Süre bilerek yazılmadı.
- **Yeni bir şey içeri alınınca:** `src/features/help/catalog.json`daki satır güncellenir, `npm run list`
  çalıştırılır, buradaki notu silinip bölüm belgesine taşınır. Adımlar:
  [yeni-ozellik-ekleme.md](../yeni-ozellik-ekleme.md).

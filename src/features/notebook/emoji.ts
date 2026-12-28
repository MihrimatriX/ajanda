/**
 * Emoji seçicinin listesi: grup, emoji ve arama için Türkçe adlar. Paket eklenmedi; hazır listeler
 * binlerce emojiyi İngilizce adlarla getirir ve not için bu kadarı gerekmez.
 *
 * Yeni emoji, grubuna eklenen bir satırdır. Virgülle ayrılan adların ilki düğmenin de adıdır.
 */
import { matches } from '@/lib/text';

export interface Emoji {
  char: string;
  name: string;
  /** Adın yanında aranan kelimeler. */
  words: string;
}

export interface EmojiGroup {
  title: string;
  items: readonly Emoji[];
}

const group = (title: string, lines: string): EmojiGroup => ({
  title,
  items: lines
    .trim()
    .split('\n')
    .map((line) => {
      const [char = '', ...rest] = line.trim().split(' ');
      const words = rest.join(' ');
      return { char, words, name: words.split(',')[0] ?? words };
    }),
});

export const emojiGroups: readonly EmojiGroup[] = [
  group(
    'İşaretler',
    `
    ✅ tamam, onay, bitti, yapıldı
    ❌ çarpı, hayır, iptal, yanlış
    ⚠️ uyarı, dikkat, ünlem
    ❗ ünlem, önemli
    ❓ soru işareti, bilinmiyor
    ⭐ yıldız, favori, önemli
    🔥 ateş, acil, sıcak
    💡 ampul, fikir, öneri
    📌 raptiye, iğne, sabit
    🔴 kırmızı daire, durdu, acil
    🟡 sarı daire, bekliyor
    🟢 yeşil daire, yolunda, açık
    🔁 yinele, tekrar, döngü
    ⏳ kum saati, bekliyor, süre
    🚫 yasak, engel, olmaz
    💯 yüz, tam puan
    🎯 hedef, tam isabet
    🏁 bitiş bayrağı, son, tamam
    ➡️ sağ ok, sonra, devam
    🔗 bağlantı, zincir, adres
    `,
  ),
  group(
    'Yüzler',
    `
    😀 gülen yüz, mutlu
    😄 gülümseme, neşe, mutlu
    😂 gülmekten ağlama, komik
    🙂 hafif gülümseme, iyi
    😉 göz kırpma, şaka
    😊 utangaç gülümseme, teşekkür
    😍 kalp gözler, bayıldım, güzel
    😎 güneş gözlüğü, havalı
    🤔 düşünen yüz, acaba
    😐 ifadesiz yüz, düz
    😴 uyuyan yüz, uyku
    😅 terli gülümseme, neyse ki
    🥲 gözü yaşlı gülümseme
    😢 ağlayan yüz, üzgün
    😡 kızgın yüz, öfke
    😱 şaşkın yüz, korku
    🤯 patlayan kafa, şaşkın
    🥳 parti yapan yüz, kutlama
    🤒 ateşli yüz, hasta
    🙃 baş aşağı yüz, ironi
    `,
  ),
  group(
    'Eller ve insanlar',
    `
    👍 beğeni, onay, tamam
    👎 beğenmedim, olmaz
    👏 alkış, bravo, tebrik
    🙏 rica, teşekkür, lütfen
    💪 kol, güç, spor
    👋 el sallama, selam, hoşça kal
    🤝 el sıkışma, anlaşma
    ✌️ zafer işareti, barış
    👀 gözler, bakıyorum, incele
    🧠 beyin, akıl, öğrenme
    ❤️ kalp, sevgi
    🎉 konfeti, kutlama, parti
    👶 bebek
    👪 aile
    🧑‍💻 bilgisayar başında, yazılım, kod
    🧑‍🏫 öğretmen, ders
    🧑‍🍳 aşçı, yemek
    🏃 koşan kişi, spor, acele
    🧘 yoga, dinlenme
    🛌 yatakta, uyku, dinlenme
    `,
  ),
  group(
    'İş ve okul',
    `
    💼 çanta, iş
    💻 bilgisayar, kod
    📱 telefon, uygulama
    📧 e-posta, ileti
    📞 ahize, arama, görüşme
    📅 takvim, tarih, gün
    ⏰ çalar saat, zaman, alarm
    📝 not, yazı, kalem
    📚 kitaplar, okuma, ders
    📖 açık kitap, okuma
    📎 ataç, ek, dosya
    📁 klasör, dosya
    📊 grafik, rapor, istatistik
    📈 yükselen grafik, artış
    📉 düşen grafik, azalış
    🔍 büyüteç, arama, incele
    🔑 anahtar, parola
    🔒 kilit, gizli, güvenlik
    🛠️ araçlar, onarım, ayar
    🐛 böcek, hata, yazılım
    🚀 roket, yayın, hız
    🧪 deney tüpü, test, deneme
    🎓 mezuniyet, okul, sınav
    🗑️ çöp kutusu, sil
    `,
  ),
  group(
    'Yemek',
    `
    ☕ kahve, mola
    🍵 çay, mola
    💧 su, damla
    🍞 ekmek
    🥐 kruvasan, kahvaltı
    🧀 peynir, kahvaltı
    🥚 yumurta, kahvaltı
    🍅 domates, sebze
    🥕 havuç, sebze
    🥔 patates, sebze
    🧅 soğan, sebze
    🍋 limon, meyve
    🍎 elma, meyve
    🍌 muz, meyve
    🍇 üzüm, meyve
    🍲 tencere, çorba, yemek
    🥗 salata, yemek
    🍕 pizza, yemek
    🍰 pasta, tatlı
    🎂 doğum günü pastası, kutlama
    🛒 alışveriş, market, sepet
    `,
  ),
  group(
    'Ev, yol, doğa',
    `
    🏠 ev
    🧹 süpürge, temizlik
    🧺 sepet, çamaşır
    🔧 somun anahtarı, tamir
    🎁 hediye, doğum günü
    💰 para, bütçe
    💳 kart, ödeme
    🧾 fiş, fatura
    🚗 araba, yol
    🚌 otobüs, yol
    🚲 bisiklet, spor
    ✈️ uçak, seyahat
    🧳 bavul, seyahat, tatil
    🏖️ plaj, tatil
    🗺️ harita, seyahat
    📷 fotoğraf makinesi, resim
    🎵 nota, müzik
    🎬 film, sinema
    ⚽ futbol, top, spor
    🎮 oyun, kumanda
    ☀️ güneş, hava, sıcak
    🌧️ yağmur, hava
    ❄️ kar, soğuk, kış
    🌙 ay, gece
    🌱 filiz, bitki, başlangıç
    🌳 ağaç, doğa
    🌸 çiçek, bahar
    🐈 kedi, hayvan
    🐕 köpek, hayvan
    `,
  ),
];

/** Boş aramada hepsi; yazınca yalnız uyanlar ve içinde uyan olan gruplar. */
export const searchEmoji = (query: string): readonly EmojiGroup[] => {
  const text = query.trim();
  if (!text) return emojiGroups;
  return emojiGroups.flatMap(({ title, items }) => {
    const found = items.filter(({ words }) => matches(words, text));
    return found.length > 0 ? [{ title, items: found }] : [];
  });
};

/**
 * Kelimeli parolanın sözlüğü (`parola kelime 6`). Güç hesabı `words.length`e bakar: kelime
 * eklenince kendiliğinden artar, aynı kelime iki kez yazılırsa gücü olduğundan yüksek gösterir.
 */
/** Kısa, yaygın, Türkçe karakterleri ASCII'ye çevrilmiş kelimeler; her klavyede yazılır. */
export const words = `
abajur acele acik adim agac ahsap akarsu aksam akrep alarm alici altin ambar anahtar ananas anit
araba aralik ardic ari armut arpa asansor asker aslan asma astar atkestane atlas atki avize avlu
ayak aydin ayna ayran ayva bacak badem bagcik bahar bahce bakir balik balkon balon banka bardak
baris barut basamak baston bati bavul bayrak bebek bekci belge berber besik beyaz biber bicak bilet
bilgi bina bisiklet bogaz bolge bora borek boru boya bozkir bronz bugday bulut burak burgu buz
cadde cakil cam cami canta carsaf catal cekic cekmece celik cengel cerceve ceviz ceyrek ciftlik cilek
cimen cinar cicek civa corap corba cubuk cuval dagci dalga damla dantel davul defne defter deger
demir deniz dere derin dergi destan devir dilek dilim direk dolap dolma dolunay domates dondurma dosya
dudak dugme dukkan duman durak dut duvar duzen ekim eksen elbise elek elma elmas emek enginar
erik eser esinti eski esya etek etiket evrak eylul fabrika fasulye felek fener ferah fidan fikir
fildisi filiz film fincan firca firin firtina fistik fotograf gazete gece gecit gelincik gemi genis gida
gitar goksel gol gomlek gonye gorgu govde gozluk guguk gul gumus gunduz gunes gurbet guvercin guzel
haber hafta halat hali halka hamak hamur hancer harf harita harman hasat hasir hatira havlu havuc
havuz hayal hazine hece helva hendek hesap heykel hirka hisar hizli horoz hurma ihlamur ilik ilkbahar
incir ipek irmak isik iskele istasyon izgara jaluzi jilet kabak kabuk kadife kagit kahve kale kalem
kalkan kamera kamis kanat kanepe kanun kaplan kapi karabiber karanfil karga karinca karpuz kasik kaval kavun
kayik kayisi kaymak kazak keci kedi kelebek kemer kenar kepce keresta kervan kestane kilic kilim kiraz
kirec kirlangic kirpi kitap kivi kizak kolye komur konak kopru koridor korna kose koltuk kova koyun
kozalak kral krem kubbe kulak kule kum kumas kumru kupa kurabiye kurdele kurek kutu kuyu kuzey
lale lamba lastik leblebi levha leylak liman limon lokum macera makara makas mandal mandalina manolya mantar
marul masa masal maydanoz mektup menekse mercan merdiven mermer mesale mese meydan meyve mimar minder misir
mizrak mobilya motor muhur mum mumya mutfak muz nane nar nehir nergis nisan nohut nokta oda odun
okul okyanus olta orman orta otobus ova oyuncak ozan paket palet palto pamuk pancar panjur papatya
paspas pastel patika patlican pazar pelin pembe pencere perde peri petek peynir pinar pirinc piyano pusula
radyo raf rakam rende renk resim roman ruzgar saat sabah sabun sahil sahne sakin saksi salata
salep salincak saman sandal sandik sanat sarı sarki sarmasik savak sayfa sebze sedir sehpa sehir selvi
semaver sepet serce serin seyahat silgi sinema sirke siyah soba sofra sogan sokak somun sonbahar sucuk
surahi susam sut suluk supurge tabak tabela tablo takvim tambur tarak tarcin tarla tartı tavan tavsan
tekne tencere tepe terazi terlik testi tilki toka tokmak topaz toprak torba tren tugla tulum tuval
tuz ufuk uskumru usta uyku uzum vadi vagon vapur vazo veranda viraj visne yagmur yaka yakut
yaprak yasemin yastik yayla yelken yelpaze yengec yildiz yonca yorgan yosun yumak yunus yurt zambak zeytin zil
`
  .trim()
  .split(/\s+/)
  // Listede gözden kaçan noktasız ı'lar için.
  .map((word) => word.replaceAll('ı', 'i'));

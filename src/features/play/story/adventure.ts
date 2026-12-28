/**
 * Hazır macera: “Son sefer”. Kullanıcının hikâyeleriyle aynı biçimdedir ve aynı oynatıcıyla açılır;
 * tek farkı veritabanında değil burada durması ve kimliğinin sabit olmasıdır.
 *
 * Metin, dönülebilen sahnelerde (köşk, çay ocağı, salon, kapı) ikinci okuyuşta da doğru kalacak
 * biçimde yazıldı. Dönünce yalan olacak sahneye giden seçenek işaretle gizlenir: anahtarı alan çay
 * ocağına, trompeti çıkaran salona bir daha inmez.
 */
import type { Choice, Scene, Story } from '@/db/schema';

export const ADVENTURE_ID = 'macera';

type Conditions = Partial<Pick<Choice, 'gives' | 'needs' | 'lacks'>>;
type ChoiceSeed = readonly [text: string, to: string, conditions?: Conditions];

const scene = (id: string, title: string, text: string, ...choices: ChoiceSeed[]): Scene => ({
  id,
  title,
  text,
  choices: choices.map(([label, to, conditions], index) => ({
    id: `${id}-${index + 1}`,
    text: label,
    to,
    gives: '',
    needs: '',
    lacks: '',
    ...conditions,
  })),
});

const scenes: Scene[] = [
  scene(
    'guverte',
    'Güverte',
    `Papatya vapuru 23.10 seferinde, yolun yarısında duruyor. Önce motorun sesi kesiliyor, ardından bardakların tıkırtısı. Sis o kadar sık ki baş taraftaki can simidi, havada kendi başına asılı bir halka gibi görünüyor.

Devedikeni Adası’nın feneri sekiz saniyede bir buradan geçmeliydi. Sayıyorsun: sekiz, on altı, yirmi dört. Geçmiyor.

Yanındaki bankta oturan kedi de saymış olacak, kalkıp içeri giriyor.`,
    ['Kaptan köşküne çık', 'kaptan'],
    ['Kedinin peşinden çay ocağına gir', 'cay-ocagi'],
  ),
  scene(
    'kaptan',
    'Kaptan köşkü',
    `Kaptan Feride haritanın üstüne eğilmiş, kurşun kalemi kulağının arkasında. Vapurla ada arasında küçük çarpılar var; haritacı yanlarına yalnız “Dişler” yazmış.

“Bu kayaların arasından geçmek için bir işaret isterim,” diyor. “Fener yanarsa ışığa bakarım. Yanmazsa iki ayrı yerden gelen iki ses de olur. Hiçbiri yoksa demir atar, sabahı bekleriz.”

Telsizdeki liman görevlisi, teknisyenin ilk motorla yola çıkacağını bildiriyor. İlk motor 06.40’ta.`,
    ['“Adaya ben giderim” de', 'sandal'],
    ['Fenerin anahtarını sor', 'cay-ocagi', { lacks: 'anahtar' }],
    ['Vapurda ses çıkaracak bir şey ara', 'salon', { lacks: 'trompet' }],
    ['“Sabahı bekleyelim” de', 'demir'],
  ),
  scene(
    'cay-ocagi',
    'Çay ocağı',
    `Nuri Usta ocağın altını kısıyor. Vapur dursa da çay durmaz; yirmi altı yıldır böyle, bir keresinde yangın tatbikatında bile demlemiş.

Tezgâhın arkasındaki çivide, bardak bezlerinin yanında iri bir anahtar asılı. Ucunda, suya düşerse batmasın diye bir mantar var.

“Devedikeni’nin anahtarı,” diyor Nuri Usta. “Eski fenerci emekli olurken bana bıraktı. O gün bugün isteyen olmadı.”`,
    ['Anahtarı iste, köşke çık', 'kaptan', { gives: 'anahtar' }],
    ['Çayını al, alt salona geç', 'salon', { lacks: 'trompet' }],
    ['Anahtarı çivisinde bırak, köşke çık', 'kaptan'],
  ),
  scene(
    'salon',
    'Alt salon',
    `Salonda dört yolcu ve bir kedi var. Üniversiteli bir çocuk kulaklıkla uyuyor. Bir çift, eve geç kalacaklarını kime haber vereceklerini tartışıyor; ikisi de ötekinin annesini öneriyor.

Pencere kenarında yaşlı bir kadın oturuyor. Kucağında siyah, köşeleri aşınmış bir çalgı kutusu var. Kedi kutunun üstüne çıkmayı iki kez denemiş, iki kez nazikçe indirilmiş.`,
    ['Kadının yanına otur', 'mualla'],
    ['Kaptan köşküne çık', 'kaptan'],
  ),
  scene(
    'mualla',
    'Mualla Hanım',
    `“Trompet,” diyor, sen sormadan. Adı Mualla. Otuz bir yıl belediye bandosunda çalmış, sonra dişleri izin vermemiş. “Torunuma götürüyorum. O da klarnet istiyormuş.”

Kutuyu açıyor. İçindeki kadife, trompetin biçimini ezberlemiş.

“Bir nota çıkar mı, bilmem,” diyor. “Ama çıkarsa karşı kıyıdan duyulur. Vaktiyle şikâyet de gelmişti.”`,
    ['Güvertede çalmasını rica et', 'prova', { gives: 'trompet' }],
    ['İyi yolculuklar dile, yerine dön', 'salon'],
  ),
  scene(
    'prova',
    'Tek nota',
    `Mualla Hanım güvertede paltosunu ilikliyor, ağızlığı avucunda ısıtıyor. İlk denemede yalnız hava çıkıyor. İkincisinde sisin içine kalın, biraz paslı bir ses yayılıyor ve adanın kayalarından geri dönüyor.

Kaptan Feride köşkten sarkıyor. “Kayalar cevap verdi, bir ses tamam!” diye bağırıyor. “Adada eski bir sis çanı olacak. Biri de onu çalarsa aralarından geçerim.”

Mualla Hanım dudağını siliyor. “Sabaha kadar üfleyecek değilim,” diyor. “Acele edin.”`,
    ['Sandalla adaya geç', 'sandal'],
    ['Önce kaptanın yanına çık', 'kaptan'],
  ),
  scene(
    'sandal',
    'Sandal',
    `Sandal suya inerken Nuri Usta da biniyor, koltuğunun altında bir termosla. “Kürek çekmeyi bilir misin?” diye soruyor. Cevabını beklemeden öbür küreği alıyor.

Vapur on kürek sonra bir gölge, yirmi kürek sonra bir tahmin oluyor. Arkanda onun zili çalıyor, sağında uykusu bölünmüş martılar söyleniyor. Ada ikisinden de başka bir yerde olabilir.`,
    ['Zili hep arkanda tutup düz git', 'iskele'],
    ['Martılara doğru çek', 'kayalik'],
  ),
  scene(
    'kayalik',
    'Kayalık',
    `Martılar adada, orası doğru. İskelede değiller. Sandal bir kayaya usulca oturuyor, sen de dizine kadar suya iniyorsun. Su, mevsimin hakkını veriyor.

“Martıya yol sorulmaz,” diyor Nuri Usta, paçalarını sıvarken. “Onlar burada kiracı.”

Yukarıda, sisin biraz koyulaştığı yerde fenerin gövdesi var. İskele de uzak sayılmaz, kıyının dönemecinde bir direği görünüyor.`,
    ['Sandalı bağla, kayalardan fenere tırman', 'kapi'],
    ['Sandalı kurtar, kıyıdan iskeleye çek', 'iskele'],
  ),
  scene(
    'iskele',
    'Ada iskelesi',
    `Sandal, üç kalaslık bir iskeleye değiyor. Direkteki tabela hâlâ okunuyor: “Yüzmek yasaktır. Beklemek serbesttir.”

Nuri Usta ipi bağlıyor, düğüme bakıyor, çözüp yeniden bağlıyor.

Buradan iki yol ayrılıyor. Taş basamaklar fenere çıkıyor. Kıyıyı izleyen patikanın ucunda ise muşambayla örtülü bir karaltı duruyor.`,
    ['Fenere çık', 'kapi'],
    ['Muşambanın altına bak', 'can'],
  ),
  scene(
    'kapi',
    'Fenerin kapısı',
    `Fener, yanına gelince uzaktan göründüğünden kısa. Kapısı demirden, üstünde üç kat boya var; en alttaki, birinin bir zamanlar yeşili sevdiğini gösteriyor. Kendi kendine kilitlenen cinsten.

Nuri Usta kulağını kapıya dayıyor. “Dönmesi gereken dönmüyor,” diyor. “Bir tıkırtı var ama o fare. Ya da benim midem.”`,
    ['Mantarlı anahtarı dene', 'merdiven', { needs: 'anahtar' }],
    ['Arkayı dolaş, açık bir yer ara', 'pencere', { lacks: 'anahtar' }],
    ['Kıyıdaki patikaya in', 'can'],
  ),
  scene(
    'pencere',
    'Arka pencere',
    `Arka tarafta, mutfağın penceresi bir kavanoz kapağıyla aralık bırakılmış. Biri ya içerisi havalansın istemiş ya da bir gün anahtarı unutacağını biliyormuş.

Pencere dar. Nuri Usta önce pencereye, sonra kendi göbeğine bakıyor.

“Ben termosu tutarım,” diyor.`,
    ['Pencereden gir', 'merdiven'],
    ['Vazgeç, kıyıdaki patikaya in', 'can'],
  ),
  scene(
    'merdiven',
    'Merdiven',
    `İçerisi gazyağı ve eski defter kokuyor. Basamakları sayan biri, her onuncuda duvara bir çentik atmış; yetmişte vazgeçmiş.

Merdiven lamba odasına çıkıyor. Dibinde gri bir dolap var, üstünde “Önce buraya bak” yazıyor. Yazının altı iki kez çizilmiş.`,
    ['Gri dolabı aç', 'dolap', { lacks: 'sigorta' }],
    ['Lamba odasına çık', 'lamba'],
  ),
  scene(
    'dolap',
    'Gri dolap',
    `Dolapta altı sigorta dizili. Beşi sağlam, “Lamba” yazanı kararmış. Bir vapuru, içindekileri ve bir kediyi denizin ortasında tutan şey başparmağın kadar.

Alttaki bisküvi kutusunda üç düğme, bir makara ip ve kâğıda sarılı bir yedek sigorta var. Kâğıtta eski fenercinin yazısı: “Yedeği kullanan yerine yenisini koysun. Koymayanı bilirim.”`,
    ['Yedek sigortayı tak, yukarı çık', 'lamba', { gives: 'sigorta' }],
    ['Hiçbir şeye dokunma, yukarı çık', 'lamba'],
  ),
  scene(
    'lamba',
    'Lamba odası',
    `Oda, ters çevrilmiş bir çay bardağına benziyor. Ortadaki mercek senden uzun; eğilince yüzünü sekiz kez görüyorsun, her birinde biraz daha yorgun.

Duvarda, kolu aşağıda duran bir şalter var. Camın ötesinde sis, sisin içinde Papatya’nın belli belirsiz sarı ışığı. Aşağıda, kıyıdaki patikanın ucunda bir muşambanın köşesi oynuyor.`,
    ['Şalteri kaldır', 'isik', { needs: 'sigorta' }],
    ['Şalter boşta oynuyor; aşağıdaki gri dolaba bak', 'dolap', { lacks: 'sigorta' }],
    ['Kıyıya, muşambanın yanına in', 'can'],
  ),
  scene(
    'can',
    'Sis çanı',
    `Muşambanın altından bir çan çıkıyor. Boyu beline geliyor, üstünde döküldüğü yıl yazılı: 1911. Tokmağın ipi çoktan çürümüş.

Nuri Usta termosu yere bırakıyor, paltosunun içinden bir kepçe çıkarıyor. Yanında neden kepçe taşıdığını sormuyorsun. “Olur bu,” diyor, elinde tartarak.`,
    ['Trompeti bekle, kepçeyle karşılık ver', 'iki-ses', { needs: 'trompet' }],
    ['Kepçeyi al, çanı çal', 'tek-ses', { lacks: 'trompet' }],
    ['Fenere çık', 'kapi'],
  ),
  scene(
    'tek-ses',
    'Tek ses',
    `Çan, yaşından beklenmeyen bir güçle çalıyor. Martılar bu saatte bunun hesabını soruyor.

Sisin içinden önce vapurun düdüğü geliyor, ardından megafondan kaptanın sesi: “Duydum! Ama tek sesle yol bulunmaz! Ya ışık yansın ya da bir ses daha olsun!”

Nuri Usta kepçeyi silip cebine koyuyor. “Aşağıda elinde kutuyla oturan bir hanım vardı,” diyor. “İçinde pasta olduğunu sanmıştım.”`,
    ['Fenere çık', 'kapi'],
    ['Sandalla vapura dön', 'demir'],
  ),
  scene(
    'demir',
    'Demir',
    `Zincir uzun uzun boşalıyor, vapur bir kez silkinip yerine yerleşiyor. Kaptan Feride jurnale tek satır yazıyor: “Sis. Bekliyoruz.”

Alt salonda kalorifer çalışıyor. Nuri Usta bardakları tepsiye dizmiş, sayıyor, bir tane de fazladan koyuyor. Kedi en sıcak yeri çoktan bulmuş.`,
    ['Çayları dağıt, sabahı bekle', 'sabah'],
    ['İçin rahat etmedi, köşke çık', 'kaptan'],
  ),
  scene(
    'isik',
    'Işık',
    `Şalter tok bir sesle oturuyor. Önce hiçbir şey olmuyor. Sonra mercek, uykusundan kaldırılmış biri gibi ağır ağır dönmeye başlıyor ve ışık sisin içinde uzun bir koridor açıyor. Sekiz saniye sonra bir tane daha.

Papatya düdük çalıyor, ışığı izleyip Dişler’i geçiyor, iskeleye yanaşıp sizi alıyor. Karşıya 00.55’te varıyorsunuz. Kaptan Feride jurnaldeki gecikme nedenine “sigorta” yazıyor.

Haftaya aynı sefere bindiğinde Nuri Usta çayının yanına kâğıda sarılı yeni bir sigorta koyuyor. “Yolun düşerse bırakırsın,” diyor. “Adam bilirim demiş.”`,
  ),
  scene(
    'iki-ses',
    'İki ses',
    `Mualla Hanım bir nota üflüyor, kayalar onu geri veriyor. Sen kepçeyi çana indiriyorsun. Nota, yankı, çan. Kaptan Feride haritaya iki çizgi çekiyor ve Papatya, çizgilerin kesiştiği yeri gözleyerek Dişler’in arasından geçiyor.

Kayalara en yakın yerde güvertede kimse konuşmuyor. Kulaklıklı çocuk bile uyanmış, kulaklığını çıkarmış.

Sizi iskeleden aldıklarında çift, annelerine gecikmenin nedenini anlatıyor; iki anne de inanmıyor. Mualla Hanım trompeti kadifesine yatırıyor, biraz bakıyor, geri çıkarıyor. “Klarnet isteyen klarnetini kendi alsın,” diyor.`,
  ),
  scene(
    'sabah',
    'Sabah',
    `Gece bardak şıngırtısı ve alçak seslerle geçiyor. Çift, kedinin adını tartışıp sonunda “Muavin”de anlaşıyor. Pencere kenarındaki kadın, bandoda gördüğü üç şefi sırayla taklit ediyor. Kulaklıklı çocuk o kadar gülüyor ki kulaklığını bir daha takmıyor.

06.10’da sis, kimseye haber vermeden kalkıyor. Ada sandığınızdan çok yakınmış. Dişler suyun üstünde uslu uslu duruyor.

Kaptan Feride demiri aldırıyor. İnerken çay parasını uzatıyorsun, Nuri Usta avucunu kapatıyor. “Gece tarifesi yok bizde,” diyor.`,
  ),
];

export const adventure: Story = {
  id: ADVENTURE_ID,
  title: 'Son sefer',
  intro: `Gecenin son vapuru sisin ortasında durdu ve adadaki fener sönük. Karşıya nasıl geçileceği biraz da sana bağlı.`,
  startId: 'guverte',
  scenes,
  updatedAt: 0,
};

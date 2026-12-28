# Bugün

Uygulamanın açılış sayfası (`/`). Kullanıcı burada günün görevlerini yazar ve sıralar, alışkanlıklarını
işaretler, sayılan hedeflerini ilerletir, beklediği günlere kaç gün kaldığını görür. Köşede duvar
takvimi yaprağı, en altta defterden seçilmiş bir alıntı durur.

## Karşıladığı mini projeler

|  No | Özgün ad                    | Buradaki karşılığı                                           |
| --: | --------------------------- | ------------------------------------------------------------ |
|  16 | Countdown Timer             | Geri sayım (72 ile tek özellik)                              |
|  22 | Expand Button               | Üst çubuktaki “Ekle” düğmesi                                 |
|  40 | Random Quote Generator      | Defterden alıntı                                             |
|  45 | Simple Todo List            | Görevler (60 ile tek özellik)                                |
|  51 | Daily Goals Tracker         | Günün hedefleri                                              |
|  47 | Weather App                 | Tek satır hava; sayfası Yaşam'da ([yasam.md](yasam.md#hava)) |
|  52 | Habit Tracker               | Haftalık alışkanlık şeridi                                   |
|  60 | To-Do List with Drag & Drop | Görevler                                                     |
|  72 | Custom Countdown Timer      | Geri sayım                                                   |
|  77 | Productivity Dashboard      | Sayfanın kendisi                                             |

“Ekle” düğmesi her sayfada görünür ve [src/app/quick-add.tsx](../../src/app/quick-add.tsx) içindedir;
buradaki görev ve geri sayım pencerelerini açar.

## Dosyalar

| Dosya                                                             | İşi                                                         |
| ----------------------------------------------------------------- | ----------------------------------------------------------- |
| [today-page.tsx](../../src/features/today/today-page.tsx)         | Sayfanın yerleşimi ve belge başlığı                         |
| [day-leaf.tsx](../../src/features/today/day-leaf.tsx)             | Takvim yaprağı: gün, ay, hafta numarası, yılın kaçıncı günü |
| [tasks.ts](../../src/features/today/tasks.ts)                     | Görevlerin okunması, gruplanması ve yazılması               |
| [task-list.tsx](../../src/features/today/task-list.tsx)           | Hızlı ekleme satırı, iki sürüklenebilir liste, bitenler     |
| [task-form.tsx](../../src/features/today/task-form.tsx)           | Görev ekleme ve düzenleme penceresi                         |
| [habit-store.ts](../../src/features/today/habit-store.ts)         | Zincir hesabı, işaretleme, silme                            |
| [habits.tsx](../../src/features/today/habits.tsx)                 | Haftalık tablo ve alışkanlık penceresi                      |
| [goal-store.ts](../../src/features/today/goal-store.ts)           | Sayaç adımı, sayımın yazılması, silme                       |
| [goals.tsx](../../src/features/today/goals.tsx)                   | Günün hedefleri ve hedef penceresi                          |
| [countdown-items.ts](../../src/features/today/countdown-items.ts) | İki kaynağın ortak satır tipi, süzme ve sıralama            |
| [countdowns.tsx](../../src/features/today/countdowns.tsx)         | Geri sayım listesi ve penceresi                             |
| [weather-line.tsx](../../src/features/today/weather-line.tsx)     | Bugünün havası, tek satır                                   |
| [quote.tsx](../../src/features/today/quote.tsx)                   | `#alıntı` etiketli notlardan biri                           |
| [today.test.ts](../../src/features/today/today.test.ts)           | Gruplama, sıralama, adım, zincir ve geri sayım testleri     |

Ekranı baştan sona sınayan akış testi: [src/test/flows/today.test.tsx](../../src/test/flows/today.test.tsx).

## Veri akışı

Her bölüm kendi canlı sorgusunu açar (`useSuspendingLiveQuery`), üst bileşenden yalnız yaprağın günü
gelir. İlk okuma bitene kadar sayfa `layout.tsx` içindeki Suspense sınırında bekler; sonra tablo
değiştikçe yalnız o tabloyu okuyan bölüm yeniden çizilir.

| Bölüm           | Okuduğu                                   | Yazan                                                                 |
| --------------- | ----------------------------------------- | --------------------------------------------------------------------- |
| Görevler        | `tasks`, süre için `focusSessions`        | `addTask`, `updateTask`, `setTaskDone`, `saveTaskLists`, `deleteTask` |
| Alışkanlıklar   | `habits`, `habitLogs`                     | `toggleHabit`, `deleteHabit`; ekleme ve düzenleme pencerede           |
| Günün hedefleri | `goals`, bugünün `goalLogs` satırları     | `addToGoal`, `deleteGoal` ; ekleme ve düzenleme pencerede             |
| Geri sayım      | `countdowns`, `applications.interviewOn`  | Penceresi                                                             |
| Hava satırı     | `services`, `weatherPlace`, `remoteCache` | Yazmaz; servis kapalıysa ya da yer seçilmediyse çizilmez              |
| Alıntı          | `notes`, `tags` dizini üzerinden          | Yazmaz                                                                |

Bugünün tarihi `useToday()` ile gelir ve gece yarısı kendiliğinden değişir. Görevlerin gruplanması,
hedeflerin sıfırlanması ve geri sayımın azalması buna bağlıdır; hiçbiri için zamanlanmış bir iş yoktur.

“Buna odaklan” görevi `documents` tablosundaki `timer` belgesine yazar ve `/odak` sayfasına gider;
sayacı başlatmaz.

## Önemli kararlar

### “Bugün” ve “Sonra” kayıtta alan değildir

Görevin hangi listede olduğu, `day` alanı bugünle karşılaştırılarak bulunur:

```ts
if (task.doneAt !== null) {
  if (task.doneDay === today) groups.done.push(task);
} else if (task.day !== null && task.day <= today) groups.today.push(task);
else groups.later.push(task);
```

- Alternatif: görevde `list: 'today' | 'later'` alanı.
- Artı: ileri tarihli görev günü gelince kendiliğinden Bugün'e geçer, bitmeyen görev gecikmiş olarak
  kalır. Gece çalışacak bir güncelleme gerekmez.
- Eksi: sürüklemek tarihi değiştirir. Bugün'den Sonra'ya giden görev günsüz olur, eski tarihi kaybolur.

### Sıra, her bırakışta baştan yazılır

`saveTaskLists` iki listedeki bütün görevlere 0'dan başlayan yeni `order` verir.

- Alternatif: iki komşunun ortasına kesirli sıra vermek ve tek kayıt yazmak.
- Artı: sıra hep tam sayıdır, zamanla sıkışıp düzeltme istemez.
- Eksi: bir taşımada bütün açık görevler yazılır. Kişisel bir listede bunun maliyeti önemsizdir.

### Sürüklemenin yanında menü

Sürükleme yalnız tutamaktan başlar; `touch-action: none` yalnız tutamakta olduğu için telefonda satırın
gerisinden sayfa kaydırılabilir. Aynı işler satırın “Seçenekler” düğmesinde de vardır. Eksisi, her
satırda bir düğme daha olmasıdır; karşılığında sürükleyemeyen biri de sıralayabilir.

### Alışkanlık ve hedef ayrı özelliklerdir

Alışkanlık yapıldı ya da yapılmadı, hedef ise sayılır (5 / 8 bardak). Tek tabloda birleştirmek
mümkündü, ama her alanın yarısı öbür tür için boş kalırdı. İkisinde de günlük kaydın kimliği
`kayıt:gün` biçimindedir; aynı gün için ikinci bir satır oluşamaz. Sıfır ve “yapılmadı” saklanmaz,
satırın yokluğu o anlama gelir.

### Zincir plana göre sayılır

Haftada üç gün planlanan bir alışkanlıkta boş günler zinciri bozmaz. Bugün henüz işaretlenmediyse
zincir dünden sayılır; sabah açınca sıfır görünmez. Plan değişikliğinin tarihi tutulmadığı için,
günler değişince eski haftalar da yeni plana göre sayılır.

### Görüşme günleri kopyalanmaz

Başvurudaki görüşme tarihi geri sayım tablosuna yazılmaz, her okumada `applications`tan alınır. Tarih
başvuruda değişince burada da değişir. Eksisi, sorgunun iki tabloyu birden izlemesidir.

### Alıntının kaynağı defterdir

Ayrı bir alıntı tablosu yerine `#alıntı` etiketi kullanılır; `notes` tablosunun `*tags` dizini bunu
ucuza bulur. “Başka bir alıntı” düğmesi en az bir adım ilerlediği için aynı not üst üste gelmez.

### Belli olmayan görünüm kararları

- Alışkanlık kutuları yerel onay kutusudur; kutu saydamdır, kareyi yanındaki `<span>` çizer.
- Boş listenin yazısı listenin üstüne biner ve `pointer-events: none` taşır; görev boş listeye de
  bırakılabilir.
- Alışkanlık tablosunda gizlenen sütun yoktur; dar ekranda sütunlar 2rem'e iner.

## Bilinen sınırlar

- Önceki günlerde biten görevler bu sayfada görünmez; sayıları Özet'tedir.
- Alışkanlık tablosu yalnız içinde bulunulan haftayı gösterir; geçen haftanın unutulan günü buradan
  işaretlenemez.
- Sayaç adımı tam sayıdır; 2,5 litrelik hedef birer birer sayılır.
- Geri sayımda geçmiş günler gizlenir ama silinmez.
- Başvurunun aşamasına bakılmaz; kapanmış bir başvurunun ileri tarihli görüşmesi de listelenir.
- Zincir için bütün alışkanlık kayıtları belleğe okunur.

## Nasıl genişletilir

Göreve yeni bir alan (örneğin öncelik):

1. [schema.ts](../../src/db/schema.ts) içinde `taskSchema`ya alanı `.default(...)` ile ekle. Yedek
   dosyası bu şemayla denetlenir; varsayılan değer olmazsa eski yedekler geri yüklenemez.
2. Veritabanındaki eski satırlar şemadan geçmez. [db.ts](../../src/db/db.ts) içinde yeni bir
   `version(n)` açıp `upgrade` ile alanı doldur; alan dizinle aranacaksa dizini de orada ekle.
3. `addTask`ta ilk değerini yaz, `updateTask`ın `Pick` listesine ekle.
4. [task-form.tsx](../../src/features/today/task-form.tsx) içinde Zod şemasına ve forma alanı koy.
5. `TaskRow`da göster. Sıralamayı etkileyecekse `groupTasks`ı değiştir ve testini yaz.

Sayfaya yeni bir bölüm:

1. Veri işlevlerini `x-store.ts`, bileşeni `x.tsx` olarak ayır. Bileşen dosyası yalnız bileşen dışa
   açabilir (`react/only-export-components`).
2. Bileşende `Section` ve kayıt yokken `Empty` kullan; sorguya uygulama genelinde tek bir anahtar ver.
3. [today-page.tsx](../../src/features/today/today-page.tsx) içinde `main` ya da `side` sütununa ekle.
4. Yeni tablo açtıysan [backup.ts](../../src/db/backup.ts) içindeki `tableSchemas`a da ekle; yoksa
   yedeğe girmez.

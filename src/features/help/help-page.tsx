/**
 * `/yardim`: sık sorulanlar ve 100 projelik listenin durumu. Hesap çubuğu örnekleri çubuğun kendi
 * listesinden, projeler `catalog.ts`ten gelir; ikisi de burada ikinci kez yazılmaz. Arama ve süzgeç
 * adrestedir (`?ara=`, `?goster=`).
 */
import type { ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router';
import { matches } from '@/lib/text';
import { Segmented, TextField } from '@/ui/field';
import { Empty, Page, Section } from '@/ui/page';
import { examples } from '../command/evaluate';
import { isIn, projects } from './catalog';
import styles from './help-page.module.css';

const questions: readonly { question: string; answer: ReactNode }[] = [
  {
    question: 'Kayıtlarım nerede duruyor?',
    answer: (
      <p>
        Yalnız bu tarayıcıda, bu cihazda. Hesap yok, sunucu yok. Tarayıcı verilerini temizlersen
        kayıtlar da silinir; <Link to="/ayarlar">Ayarlar</Link>’dan yedek al. İki hafta yedek
        almazsan Bugün sayfası hatırlatır.
      </p>
    ),
  },
  {
    question: 'İnternet yokken açılır mı?',
    answer: (
      <p>
        Evet. Ajandayı bir kez internetle açman yeter, sonra bağlantısız da açılır ve yazdıkların
        kaydolur. Yalnız “Dış veri”deki dört servis yenilenmez; PDF okuyucu da ilk kullanımda iner.
      </p>
    ),
  },
  {
    question: 'Telefona ya da bilgisayara nasıl kurarım?',
    answer: (
      <p>
        Chrome ve Edge’de adres çubuğundaki kurma simgesine bas; Android’de tarayıcının menüsünden,
        iPhone’da Safari’nin Paylaş menüsünden ana ekrana ekle. iPhone’da ana ekrandaki ajandanın
        kayıtları Safari’dekinden ayrıdır: önce yedek indir, sonra kurduğun ajandada yükle.
      </p>
    ),
  },
  {
    question: 'Başka bir cihazda nasıl açarım?',
    answer: (
      <p>
        Bu cihazda yedek indir, öbür cihazda <Link to="/ayarlar">Ayarlar</Link>’dan yükle. İki cihaz
        kendiliğinden eşitlenmez.
      </p>
    ),
  },
  {
    question: 'Uygulama internete bir şey gönderir mi?',
    answer: (
      <p>
        Sen açmadıkça hayır. Hava durumu, GitHub araması, kedi resmi ve şaka başkasının servisinden
        gelir; dördü de kapalı başlar. <Link to="/ayarlar">Ayarlar</Link>’daki “Dış veri” bölümünde
        her birinin yanında kime ne gittiği yazar. Kayıtların hiçbirine gitmez.
      </p>
    ),
  },
  {
    question: 'Hesap çubuğuna neler yazabilirim?',
    answer: (
      <>
        <p>Ctrl K ile aç. Sayfa adı yazarsan oraya gider. Hesap ve komutlar için:</p>
        <dl className={styles.examples}>
          {examples.map(({ text, about }) => (
            <div key={text}>
              <dt>{text}</dt>
              <dd>{about}</dd>
            </div>
          ))}
        </dl>
      </>
    ),
  },
  {
    question: 'Fare olmadan sıralayabilir miyim?',
    answer: (
      <p>
        Evet. Görevin tutamağına Tab ile gel, boşluk tuşuyla kaldır, oklarla taşı, yine boşlukla
        bırak. Esc vazgeçer. Başvuru kartlarında aynı iş menüden de yapılır.
      </p>
    ),
  },
  {
    question: 'Döviz kuru neden kendiliğinden gelmiyor?',
    answer: (
      <p>
        Para hesapları dışarıdan gelen bir sayıya bağlı kalmasın diye. Kuru bir kez sen yazarsın;
        yanında yazdığın gün durur, eskiyince belli olur.
      </p>
    ),
  },
  {
    question: 'CV karşılaştırması yapay zekâ mı?',
    answer: (
      <p>
        Hayır. İlandaki kelimeleri sayar, CV’nde geçenleri işaretler. Neyi eklemeye değer bulduğuna
        sen karar verirsin.
      </p>
    ),
  },
  {
    question: 'Bir kart ne zaman yeniden sorulur?',
    answer: (
      <p>
        Bildikçe ara uzar: önce 1 gün, sonra 6 gün, sonra kartın sana ne kadar kolay geldiğine göre.
        Bilemediğin kart aynı gün yine gelir.
      </p>
    ),
  },
];

const filters = [
  { value: 'all', label: 'Hepsi' },
  { value: 'in', label: 'Uygulamada' },
  { value: 'out', label: 'Dışarıda' },
] as const;
type Filter = (typeof filters)[number]['value'];

function ProjectList() {
  const [params, setParams] = useSearchParams();
  const query = params.get('ara') ?? '';
  const filter = filters.find(({ value }) => value === params.get('goster'))?.value ?? 'all';
  const shown = projects.filter(
    (project) =>
      (filter === 'all' || isIn(project) === (filter === 'in')) &&
      matches(`${project.name} ${project.note}`, query),
  );
  const update = (next: { ara?: string; goster?: Filter }) => {
    const { ara, goster } = { ara: query, goster: filter, ...next };
    setParams(
      { ...(ara && { ara }), ...(goster !== 'all' && { goster }) },
      // Her harf adresi değiştirir; bu olmadan `ScrollRestoration` her seferinde sayfanın başına
      // giderdi.
      { replace: true, preventScrollReset: true },
    );
  };
  return (
    <Section title="100 mini projenin hangisi nerede">
      <p>
        Ajanda, 100 mini projelik bir listeden kendi sunucusu olmadan yapılabilen{' '}
        {projects.filter(isIn).length} tanesini birleştirir. Kalanların neden dışarıda kaldığı
        yanında yazar.
      </p>
      <div className={styles.filters}>
        <Segmented
          label="Göster"
          options={filters}
          value={filter}
          onChange={(goster) => update({ goster })}
        />
        <TextField
          label="Listede ara"
          hideLabel
          type="search"
          placeholder="Listede ara"
          // `value` değil: adres transition içinde değişir, `query` yazılanın gerisinden gelir.
          defaultValue={query}
          onChange={(event) => update({ ara: event.target.value })}
        />
      </div>
      <p role="status" className="sr-only">
        {shown.length} proje
      </p>
      {shown.length === 0 && <Empty>Aramana uyan proje yok.</Empty>}
      <ul className={styles.list}>
        {shown.map((project) => (
          <li key={project.no} data-out={!isIn(project) || undefined}>
            <span className="numeral">{project.no}</span>
            <div>
              {isIn(project) && project.place !== 'komut' ? (
                <Link to={project.place}>{project.name}</Link>
              ) : (
                <strong>{project.name}</strong>
              )}
              <p className="small muted">{project.note}</p>
            </div>
          </li>
        ))}
      </ul>
    </Section>
  );
}

export function HelpPage() {
  return (
    <Page title="Yardım">
      <div className={styles.page}>
        <Section title="Sık sorulanlar">
          <div className={styles.faq}>
            {questions.map(({ question, answer }) => (
              // Aynı `name`: biri açılınca öbürü kapanır. Tarayıcının kendi akordeonu, JavaScript
              // yok.
              <details key={question} name="sik-sorulanlar">
                <summary>{question}</summary>
                <div className="stack">{answer}</div>
              </details>
            ))}
          </div>
        </Section>
        <ProjectList />
      </div>
    </Page>
  );
}

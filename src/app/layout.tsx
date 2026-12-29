/**
 * Kabuk: üst çubuk, bölüm sekmeleri, sayfanın durduğu kâğıt, alt çubuk ve bildirimler. Bütün
 * yolların üst öğesidir (routes.tsx); sayfa değişince sökülmez, odak sayacı ve bildirim yarıda
 * kalmaz.
 *
 * Sekmeler geniş, alt çubuk dar ekran içindir. İkisi de hep çizilir, hangisinin görüneceğini CSS
 * seçer: genişliği JavaScript'te izlemek gerekmez ve `display: none` olan, ekran okuyucuya da Tab
 * sırasına da girmez.
 *
 * Kayıt okuyan her parçanın kendi `Suspense`i vardır: rozet ya da örnek şeridi veritabanını
 * beklerken kabuk ve sayfa beklemez.
 */
import {
  Fragment,
  lazy,
  Suspense,
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useState,
  ViewTransition,
} from 'react';
import { NavLink, Outlet, ScrollRestoration, useLocation, useNavigation } from 'react-router';
import { FocusBadge } from '@/features/focus/focus-badge';
import { BackupBanner } from '@/features/settings/backup-banner';
import { SampleBanner } from '@/features/settings/sample-banner';
import { Icon } from '@/ui/icon';
import { Menu, MenuLink } from '@/ui/menu';
import { Loading } from '@/ui/page';
import { Toaster } from '@/ui/toaster';
import { isDayKey, type DayKey } from '@/lib/dates';
import { paintBrowserBar } from '@/lib/preferences';
import { useToday } from '@/lib/time';
import { isWithin, sectionGroups, sections, toneOf, utilities, type NavItem } from './nav';
import { QuickAdd } from './quick-add';
import styles from './layout.module.css';

/** Hesap ve çeviri kodu ilk açılışa yük olmasın; ilk Ctrl K'da iner. */
const CommandBar = lazy(async () => ({
  default: (await import('@/features/command/command-bar')).CommandBar,
}));

// Alt çubuk beş sütundur: dört bölüm ve “Diğer” (layout.module.css).
const mobileSections = sections.slice(0, 4);
const moreSections = [...sections.slice(4), ...utilities];

/** Simge ve ad. Simge, bölümün renginde bir kutuda durur; rengi `data-tone` verir. */
function TabFace({ item }: { item: NavItem }) {
  return (
    <>
      <span className={styles.chip} data-tone={item.tone}>
        <Icon name={item.icon} />
      </span>
      <span>{item.label}</span>
    </>
  );
}

const Tab = ({ item }: { item: NavItem }) => (
  <NavLink to={item.to} end={item.to === '/'} data-tone={item.tone}>
    <TabFace item={item} />
  </NavLink>
);

const yearOf = (day: DayKey) => (isDayKey(day) ? day.slice(0, 4) : '');

export function Layout() {
  const [commandOpen, setCommandOpen] = useState(false);
  const busy = useNavigation().state !== 'idle';
  const year = yearOf(useToday());
  const { pathname } = useLocation();
  const inMore = moreSections.some(({ to }) => isWithin(pathname, to));
  const tone = toneOf(pathname);

  // Renk kabuğa değil belgenin köküne yazılır: pencereler ve menüler gövdenin sonunda çizilir, onlar da
  // bölümün renginde olsun. Boyamadan önce çalışır, sayfa bir an eski renkte görünmez.
  useLayoutEffect(() => {
    document.documentElement.dataset.tone = tone;
    paintBrowserBar();
  }, [tone]);

  // Dinleyici bir kez bağlanır; Effect Event her basışta güncel `commandOpen`i görür.
  const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
      // Tarayıcının kendi Ctrl K'sı adres ya da arama alanına gider.
      event.preventDefault();
      setCommandOpen(!commandOpen);
    }
  });
  useEffect(() => {
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, []);

  // Tema cihazdan geliyorsa gün batımında kendiliğinden değişebilir.
  useEffect(() => {
    const dark = window.matchMedia('(prefers-color-scheme: dark)');
    dark.addEventListener('change', paintBrowserBar);
    return () => dark.removeEventListener('change', paintBrowserBar);
  }, []);

  return (
    <div className={styles.cover}>
      <a href="#icerik" className={styles.skip}>
        İçeriğe geç
      </a>

      <header className={styles.top}>
        <p className={styles.brand}>
          Ajanda <span className={`numeral ${styles.year}`}>{year}</span>
        </p>
        <button type="button" className={styles.command} onClick={() => setCommandOpen(true)}>
          <Icon name="calc" />
          <span>Hesapla ya da git</span>
          <kbd>Ctrl K</kbd>
        </button>
        <Suspense>
          <FocusBadge className={styles.badge} />
        </Suspense>
        <QuickAdd className={styles.add} />
      </header>

      <nav aria-label="Bölümler" className={styles.tabs}>
        {[...sectionGroups, utilities].map((group, index) => (
          <Fragment key={group[0]?.to}>
            {index > 0 && <span className={styles.gap} />}
            {group.map((item) => (
              <Tab key={item.to} item={item} />
            ))}
          </Fragment>
        ))}
      </nav>

      {/* Yeni sayfanın kodu inerken eskisi ekranda kalır; beklemeyi `aria-busy` söyler. */}
      <div className={styles.sheet} aria-busy={busy}>
        <Suspense>
          <SampleBanner />
        </Suspense>
        <Suspense>
          <BackupBanner />
        </Suspense>
        {/* Tek ve kalıcı ViewTransition: sayfa değişince React eski ve yeni yaprağı kendisi
            canlandırır. Hareketin kendisi styles/base.css içindeki `sheet` sınıfındadır. */}
        <ViewTransition default="sheet">
          {/* tabIndex: “İçeriğe geç” yalnız kaydırmasın, odağı da buraya taşısın. */}
          <main id="icerik" tabIndex={-1} className={styles.main}>
            <Suspense fallback={<Loading />}>
              <Outlet />
            </Suspense>
          </main>
        </ViewTransition>
      </div>

      <nav aria-label="Bölümler, alt çubuk" className={styles.bottom}>
        {mobileSections.map((item) => (
          <Tab key={item.to} item={item} />
        ))}
        {/* Bölüm “Diğer”in altındaysa düğme de açık sekme gibi görünür: neredeyim sorusu cevapsız
            kalmasın. Hangisi olduğunu paneldeki `aria-current` söyler. */}
        <Menu
          label="Diğer"
          icon="menu"
          side="top"
          className={[styles.more, inMore && styles.current].filter(Boolean).join(' ')}
        >
          {moreSections.map((item) => (
            <MenuLink key={item.to} to={item.to}>
              <TabFace item={item} />
            </MenuLink>
          ))}
        </Menu>
      </nav>

      <Toaster />
      <Suspense>{commandOpen && <CommandBar onClose={() => setCommandOpen(false)} />}</Suspense>
      <ScrollRestoration />
    </div>
  );
}

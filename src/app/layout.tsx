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
  useState,
  ViewTransition,
} from 'react';
import { NavLink, Outlet, ScrollRestoration, useLocation, useNavigation } from 'react-router';
import { FocusBadge } from '@/features/focus/focus-badge';
import { SampleBanner } from '@/features/settings/sample-banner';
import { Disclosure } from '@/ui/disclosure';
import { Icon } from '@/ui/icon';
import { Loading } from '@/ui/page';
import { Toaster } from '@/ui/toaster';
import { isDayKey, type DayKey } from '@/lib/dates';
import { useToday } from '@/lib/time';
import { sectionGroups, sections, utilities, type NavItem } from './nav';
import { QuickAdd } from './quick-add';
import styles from './layout.module.css';

/** Hesap ve çeviri kodu ilk açılışa yük olmasın; ilk Ctrl K'da iner. */
const CommandBar = lazy(async () => ({
  default: (await import('@/features/command/command-bar')).CommandBar,
}));

// Alt çubuk beş sütundur: dört bölüm ve “Diğer” (layout.module.css).
const mobileSections = sections.slice(0, 4);
const moreSections = [...sections.slice(4), ...utilities];

function Tab({ item, onClick }: { item: NavItem; onClick?: () => void }) {
  return (
    <NavLink to={item.to} end={item.to === '/'} onClick={onClick}>
      <Icon name={item.icon} />
      <span>{item.label}</span>
    </NavLink>
  );
}

const yearOf = (day: DayKey) => (isDayKey(day) ? day.slice(0, 4) : '');

export function Layout() {
  const [commandOpen, setCommandOpen] = useState(false);
  const busy = useNavigation().state !== 'idle';
  const year = yearOf(useToday());
  const { pathname } = useLocation();
  const inMore = moreSections.some(({ to }) => pathname === to || pathname.startsWith(`${to}/`));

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

  return (
    <div className={styles.cover}>
      <a href="#icerik" className={styles.skip}>
        İçeriğe geç
      </a>

      <header className={styles.top}>
        <p className={styles.brand}>
          Ajanda <span className="numeral">{year}</span>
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
        <Disclosure
          label="Diğer"
          icon="menu"
          side="above"
          className={[styles.more, inMore && styles.current].filter(Boolean).join(' ')}
        >
          {(close) => moreSections.map((item) => <Tab key={item.to} item={item} onClick={close} />)}
        </Disclosure>
      </nav>

      <Toaster />
      <Suspense>{commandOpen && <CommandBar onClose={() => setCommandOpen(false)} />}</Suspense>
      <ScrollRestoration />
    </div>
  );
}

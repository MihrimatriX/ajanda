/**
 * Sayfaların iskeleti: başlık, geri bağlantısı, alt sekmeler, bölüm, boş durum ve bekleme yazısı. Her
 * sayfa `Page` ile başlar; `h1` ile sekme başlığı böylece aynı yerden gelir ve birbirinden ayrılmaz.
 */
import { useEffect, useId, useRef, type ReactNode } from 'react';
import { Link, useLocation, type To } from 'react-router';
import { Icon } from './icon';
import type { Tone } from './tone';
import styles from './page.module.css';

type NavItem = { to: string; label: string };
type NavItems = readonly [NavItem, ...NavItem[]];

/** Üst sayfaya dönüş. Sekmeli bölümlerin ayrıntı sayfaları kendi satırının başına koyar. */
export function BackLink({ to, label }: { to: To; label: string }) {
  return (
    <Link to={to} className={styles.back}>
      <Icon name="left" size={18} />
      {label}
    </Link>
  );
}

/**
 * Sayfa başlığı. `<title>` React 19'da bileşenin içinden belgeye taşınır. Metin şablonla tek parça
 * verilir: `{title} · Ajanda` iki ayrı çocuk olurdu, `<title>` ise yalnız düz metin alabilir.
 */
export function Page({
  title,
  part,
  back,
  width = 'full',
  actions,
  tabs,
  children,
}: {
  title: string;
  /** Açık alt sayfanın adı; yalnız tarayıcı sekmesinde ve geçmişte görünür. */
  part?: string;
  /** Üst sayfa. Hep başlığın üstünde, solda durur; `actions`a geri bağlantısı konmaz. */
  back?: NavItem;
  /** Tek işi olan sayfa ortada, dar durur: `narrow` okuma ve soru, `medium` oyun genişliğidir. */
  width?: 'narrow' | 'medium' | 'full';
  actions?: ReactNode;
  tabs?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className={styles.page} data-width={width}>
      <title>{`${part ? `${part} · ` : ''}${title} · Ajanda`}</title>
      {back && <BackLink {...back} />}
      <header className={styles.header}>
        <h1>{title}</h1>
        {actions && <div className="row">{actions}</div>}
      </header>
      {tabs}
      {children}
    </div>
  );
}

/** Şerit dar ekranda yana kayar; açık sekme ekranın dışında kalmasın diye ortaya getirilir. */
function SubNav({ label, items, current }: { label: string; items: NavItems; current: NavItem }) {
  const strip = useRef<HTMLElement>(null);
  const index = items.indexOf(current);
  useEffect(() => {
    const nav = strip.current;
    const link = nav?.children[index];
    if (!nav || !(link instanceof HTMLElement)) return;
    // `scrollIntoView` değil: o, sayfayı da yerinden oynatabilir.
    nav.scrollLeft = link.offsetLeft - (nav.clientWidth - link.offsetWidth) / 2;
  }, [index]);
  return (
    <nav ref={strip} aria-label={label} className={styles.subnav}>
      {items.map((item) => (
        <Link key={item.to} to={item.to} aria-current={item.to === current.to ? 'page' : undefined}>
          {item.label}
        </Link>
      ))}
    </nav>
  );
}

/**
 * Alt sayfaları olan bölümün çerçevesi (Para, Kariyer, Yaşam). Listenin ilk öğesi bölümün giriş
 * sayfasıdır; onun ayrıntı sayfaları (`/yasam/tarif/…`) kendi adresinin altında durmadığı için başka
 * sekmeye uymayan her adreste o işaretlenir. Böylece hiçbir sayfada sekmeler sahipsiz kalmaz.
 */
export function TabbedPage({
  title,
  label,
  items,
  children,
}: {
  title: string;
  label: string;
  items: NavItems;
  children: ReactNode;
}) {
  const { pathname } = useLocation();
  const [first, ...rest] = items;
  const current = rest.find(({ to }) => pathname === to || pathname.startsWith(`${to}/`)) ?? first;
  return (
    <Page
      title={title}
      part={current.label}
      tabs={<SubNav label={label} items={items} current={current} />}
    >
      {children}
    </Page>
  );
}

/** Adını kendi başlığından alan bölüm; ekran okuyucuda bölümler arasında gezilebilir. */
export function Section({
  title,
  tone,
  actions,
  children,
  className,
}: {
  title: string;
  /** Bölüm sayfanınkinden başka bir renkteyse (tokens.css, `data-tone`). */
  tone?: Tone;
  actions?: ReactNode;
  children: ReactNode;
  className?: string | undefined;
}) {
  const id = useId();
  return (
    <section
      aria-labelledby={id}
      data-tone={tone}
      className={[styles.section, className].filter(Boolean).join(' ')}
    >
      <header className={styles.sectionHeader}>
        <h2 id={id}>{title}</h2>
        {actions}
      </header>
      {children}
    </section>
  );
}

/** Kayıt yokken: ne olduğu ve ilk adım. */
export function Empty({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className={styles.empty}>
      <p>{children}</p>
      {action}
    </div>
  );
}

/** Suspense beklemesi. CSS, yazıyı ancak 300 ms sonra gösterir. */
export function Loading({ label = 'Açılıyor' }: { label?: string }) {
  return (
    <p className={styles.loading} role="status">
      {label}…
    </p>
  );
}

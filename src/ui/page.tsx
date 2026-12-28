/**
 * Sayfaların iskeleti: başlık, alt sekmeler, bölüm, boş durum ve bekleme yazısı. Her sayfa `Page`
 * ile başlar; `h1` ile sekme başlığı böylece aynı yerden gelir ve birbirinden ayrılmaz.
 */
import { useId, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router';
import styles from './page.module.css';

type NavItem = { to: string; label: string };

/**
 * Sayfa başlığı. `<title>` React 19'da bileşenin içinden belgeye taşınır. Metin şablonla tek parça
 * verilir: `{title} · Ajanda` iki ayrı çocuk olurdu, `<title>` ise yalnız düz metin alabilir.
 */
export function Page({
  title,
  actions,
  tabs,
  children,
}: {
  title: string;
  actions?: ReactNode;
  tabs?: ReactNode;
  children: ReactNode;
}) {
  return (
    <>
      <title>{`${title} · Ajanda`}</title>
      <header className={styles.header}>
        <h1>{title}</h1>
        {actions && <div className="row">{actions}</div>}
      </header>
      {tabs}
      {children}
    </>
  );
}

/**
 * Bölümün alt sayfaları (Para, Kariyer, Yaşam). Listenin ilk öğesi bölümün giriş sayfasıdır; onun
 * ayrıntı sayfaları (`/yasam/tarif/…`) kendi adresinin altında durmadığı için başka sekmeye uymayan
 * her adreste o işaretlenir. Böylece hiçbir sayfada sekmeler sahipsiz kalmaz.
 */
export function SubNav({
  label,
  items,
}: {
  label: string;
  items: readonly [NavItem, ...NavItem[]];
}) {
  const { pathname } = useLocation();
  const [first, ...rest] = items;
  const current = rest.find(({ to }) => pathname === to || pathname.startsWith(`${to}/`)) ?? first;
  return (
    <nav aria-label={label} className={styles.subnav}>
      {items.map((item) => (
        <Link key={item.to} to={item.to} aria-current={item.to === current.to ? 'page' : undefined}>
          {item.label}
        </Link>
      ))}
    </nav>
  );
}

/** Adını kendi başlığından alan bölüm; ekran okuyucuda bölümler arasında gezilebilir. */
export function Section({
  title,
  actions,
  children,
  className,
}: {
  title: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string | undefined;
}) {
  const id = useId();
  return (
    <section aria-labelledby={id} className={[styles.section, className].filter(Boolean).join(' ')}>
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

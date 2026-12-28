/**
 * Uygulamadaki bütün düğmeler. `Button` iş yapar, `ButtonLink` sayfaya götürür, `IconButton` yalnız
 * simgelidir. Üçünün görünümü tek yerden, `classes` işlevinden gelir.
 *
 * Bağlantı, düğme gibi görünse de `<a>` kalır: yeni sekmede açılabilir, ekran okuyucu “bağlantı”
 * der. `as` ya da `asChild` alan tek bir bileşen de olurdu; iki ayrı bileşende öğeye özgü
 * özelliklerin tipi yalın kalıyor. Fazladan özellikler (`disabled`, `aria-*`, `ref`) öğeye olduğu
 * gibi geçer; React 19'da `ref` de sıradan bir özellik olduğu için `forwardRef` yok.
 */
import type { ComponentProps } from 'react';
import { Link } from 'react-router';
import { Icon, type IconName } from './icon';
import styles from './button.module.css';

/** `primary` ekranın asıl işi, `plain` sıradan iş, `quiet` geri planda kalan, `danger` silen iş. */
type Variant = 'primary' | 'plain' | 'quiet' | 'danger';

interface Look {
  variant?: Variant;
  icon?: IconName;
  size?: 'm' | 's';
}

const classes = ({ variant = 'plain', size = 'm' }: Look, extra?: string) =>
  [styles.button, styles[variant], size === 's' && styles.small, extra].filter(Boolean).join(' ');

/**
 * `type` verilmezse "button"; tarayıcının varsayılanı "submit" olduğu için formu yanlışlıkla
 * gönderirdi.
 */
export function Button({
  variant,
  icon,
  size,
  className,
  children,
  type = 'button',
  ...rest
}: ComponentProps<'button'> & Look) {
  return (
    // oxlint-disable-next-line react/button-has-type -- tür, özellik olarak geliyor ve varsayılanı "button"
    <button type={type} className={classes({ variant, size }, className)} {...rest}>
      {icon && <Icon name={icon} size={18} />}
      {children}
    </button>
  );
}

/** Düğme görünümlü bağlantı. Adres değişecekse `Button` ve `navigate` yerine bu kullanılır. */
export function ButtonLink({
  variant,
  icon,
  size,
  className,
  children,
  ...rest
}: ComponentProps<typeof Link> & Look) {
  return (
    <Link className={classes({ variant, size }, className)} {...rest}>
      {icon && <Icon name={icon} size={18} />}
      {children}
    </Link>
  );
}

/** Yalnız simgeli düğme. `label` zorunlu: adı olmayan düğme olmasın. */
export function IconButton({
  label,
  icon,
  className,
  size,
  variant = 'quiet',
  ...rest
}: Omit<ComponentProps<'button'>, 'children' | 'type'> & Look & { label: string; icon: IconName }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={classes({ variant, size }, [styles.iconOnly, className].filter(Boolean).join(' '))}
      {...rest}
    >
      <Icon name={icon} size={size === 's' ? 18 : 20} />
    </button>
  );
}

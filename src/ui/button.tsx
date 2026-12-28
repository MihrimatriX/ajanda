/**
 * Uygulamadaki bütün düğmeler; shadcn/ui düğmesinden uyarlandı. `Button` iş yapar, `ButtonLink` sayfaya
 * götürür, `IconButton` yalnız simgelidir. Üçünün görünümü tek yerden, `look` çeşitlerinden gelir.
 *
 * Bağlantı, düğme gibi görünse de `<a>` kalır: yeni sekmede açılabilir, ekran okuyucu “bağlantı”
 * der. `as` ya da `asChild` alan tek bir bileşen de olurdu; iki ayrı bileşende öğeye özgü
 * özelliklerin tipi yalın kalıyor. Fazladan özellikler (`disabled`, `aria-*`, `ref`) öğeye olduğu
 * gibi geçer; React 19'da `ref` de sıradan bir özellik olduğu için `forwardRef` yok.
 */
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from 'cn';
import type { ComponentProps } from 'react';
import { Link } from 'react-router';
import { Icon, type IconName } from './icon';

const look = cva(
  [
    'inline-flex min-h-(--control) shrink-0 cursor-pointer items-center justify-center gap-2 px-4',
    'rounded-md border border-transparent bg-transparent font-semibold whitespace-nowrap no-underline',
    'transition-[background-color,border-color,color,translate,box-shadow] duration-150',
    'active:translate-y-px disabled:cursor-not-allowed disabled:opacity-50 disabled:active:translate-y-0',
  ],
  {
    variants: {
      /** `primary` ekranın asıl işi, `plain` sıradan iş, `quiet` geri planda kalan, `danger` silen iş. */
      variant: {
        primary:
          'bg-primary text-primary-foreground shadow-sm not-disabled:hover:bg-[color-mix(in_oklab,var(--accent)_86%,var(--ink))]',
        plain:
          'border-input bg-card text-foreground not-disabled:hover:border-primary not-disabled:hover:bg-accent',
        quiet:
          'text-muted-foreground not-disabled:hover:bg-accent not-disabled:hover:text-foreground',
        danger: 'border-destructive bg-card text-destructive not-disabled:hover:bg-(--red-soft)',
      },
      size: {
        m: '',
        // Küçük düğme parmakla da vurulabilsin; öbür boyları `--control` büyütür.
        s: 'min-h-8 px-3 text-sm pointer-coarse:min-h-10',
      },
      iconOnly: { true: 'w-(--control) px-0', false: '' },
    },
    compoundVariants: [{ iconOnly: true, size: 's', class: 'w-8 pointer-coarse:w-10' }],
    defaultVariants: { variant: 'plain', size: 'm', iconOnly: false },
  },
);

type Look = Pick<VariantProps<typeof look>, 'variant' | 'size'> & { icon?: IconName };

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
    <button type={type} className={cn(look({ variant, size }), className)} {...rest}>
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
    <Link className={cn(look({ variant, size }), className)} {...rest}>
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
      className={cn(look({ variant, size, iconOnly: true }), className)}
      {...rest}
    >
      <Icon name={icon} size={size === 's' ? 18 : 20} />
    </button>
  );
}

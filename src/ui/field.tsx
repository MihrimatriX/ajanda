/**
 * Form alanları. Hepsinde etiket zorunludur; ipucu ve hata, `aria-describedby` ile alana bağlanır.
 * `error` metni, `lib/form.ts` içindeki `useFormAction`ın Zod'dan çıkardığı iletidir.
 *
 * Görünüm shadcn/ui'dan uyarlandı. Yazı alanları, seçim listesi ve renk yerel öğelerdir ve değerlerini
 * kendileri tutmaz: formda `name` ve `defaultValue` ile tarayıcıya bırakılır, anında tepki gereken yerde
 * `value` ve `onChange` ile dışarıdan yönetilir. Kutu, anahtar ve seçenek şeridi Radix'tir.
 *
 * Seçim listesi bilerek Radix `Select` değil: telefonda sistemin kendi seçicisi açılır, harf yazınca
 * atlama hazır gelir. Açılan listeyi biçimlemeyi bilen tarayıcıda ajandanın renklerini alır (base.css).
 */
import { cn } from 'cn';
import { Checkbox as Box, RadioGroup, Switch as Toggle } from 'radix-ui';
import { useId, type ComponentProps, type ReactNode } from 'react';
import { Icon } from './icon';

interface Common {
  label: string;
  hint?: ReactNode;
  error?: string | undefined;
  /** Etiketi yalnız ekran okuyucuya bırakır; yer dar ve bağlam açıksa. */
  hideLabel?: boolean;
  className?: string | undefined;
}

const labelLook = 'p-0 text-sm font-semibold';
const inputLook = cn(
  'min-h-(--control) w-full min-w-0 rounded-md border border-solid border-input bg-card px-3 py-2',
  'transition-[border-color,box-shadow] duration-150 hover:border-primary',
  'placeholder:text-muted-foreground placeholder:opacity-100',
  'focus-visible:border-primary focus-visible:outline-offset-[-1px]',
  'focus-visible:ring-4 focus-visible:ring-(--accent-mid)',
  'disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive',
  // iOS, 16 pikselden küçük alana odaklanınca sayfayı büyütür.
  'pointer-coarse:text-base',
);

/**
 * Alanların ortak kabuğu. `wrap` bir bileşen değil, düz işlev: burada bileşen tanımlansaydı her
 * çizimde yeni bir tür olur, React alanı söküp yeniden kurar, yazarken odak kaybolurdu.
 */
function useField({ label, hint, error, hideLabel, className }: Common) {
  const id = useId();
  const describedBy = [error && `${id}-error`, hint && `${id}-hint`].filter(Boolean).join(' ');
  return {
    control: {
      id,
      'aria-describedby': describedBy || undefined,
      'aria-invalid': error ? true : undefined,
    },
    wrap: (children: ReactNode) => (
      <div className={cn('grid min-w-0 grid-cols-1 content-start gap-1', className)}>
        <label htmlFor={id} className={hideLabel ? 'sr-only' : labelLook}>
          {label}
        </label>
        {children}
        {hint && (
          <p id={`${id}-hint`} className="text-sm text-muted-foreground">
            {hint}
          </p>
        )}
        {error && (
          <p id={`${id}-error`} className="text-sm font-semibold text-destructive">
            {error}
          </p>
        )}
      </div>
    ),
  };
}

export function TextField({
  label,
  hint,
  error,
  hideLabel,
  className,
  ...rest
}: Common & ComponentProps<'input'>) {
  const { control, wrap } = useField({ label, hint, error, hideLabel, className });
  return wrap(<input type="text" className={inputLook} {...control} {...rest} />);
}

export function TextArea({
  label,
  hint,
  error,
  hideLabel,
  className,
  ...rest
}: Common & ComponentProps<'textarea'>) {
  const { control, wrap } = useField({ label, hint, error, hideLabel, className });
  return wrap(
    <textarea
      rows={3}
      // İçeriğe göre büyürken `rows` yok sayılır; boş alan tek satıra inmesin.
      className={cn(inputLook, 'field-sizing-content max-h-[60vh] min-h-19 resize-y')}
      {...control}
      {...rest}
    />,
  );
}

export function SelectField({
  label,
  hint,
  error,
  hideLabel,
  className,
  children,
  ...rest
}: Common & ComponentProps<'select'>) {
  const { control, wrap } = useField({ label, hint, error, hideLabel, className });
  return wrap(
    <span className="relative grid">
      <select className={cn(inputLook, 'cursor-pointer pr-9')} {...control} {...rest}>
        {children}
      </select>
      <span className="pointer-events-none absolute inset-y-0 right-2.5 grid place-items-center text-muted-foreground">
        <Icon name="down" size={16} />
      </span>
    </span>,
  );
}

/** Yerel renk seçici; seçilen renk yanında yazıyla da durur. */
export function ColorField({
  label,
  hint,
  value,
  ...rest
}: Pick<Common, 'label' | 'hint'> & { value: string } & Omit<ComponentProps<'input'>, 'value'>) {
  const { control, wrap } = useField({ label, hint });
  return wrap(
    <span className="flex items-center gap-2">
      <input
        type="color"
        value={value}
        className={cn(
          'h-(--control) w-14 cursor-pointer rounded-md border border-solid border-input bg-card p-1',
          '[&::-webkit-color-swatch]:rounded-sm [&::-webkit-color-swatch]:border-0',
          '[&::-webkit-color-swatch-wrapper]:p-0',
          '[&::-moz-color-swatch]:rounded-sm [&::-moz-color-swatch]:border-0',
        )}
        {...control}
        {...rest}
      />
      <span className="tabular">{value}</span>
    </span>,
  );
}

interface BoxProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean | undefined;
}

/** Etiketsiz onay kutusu: satırın kendisi etiketi taşıyorsa. Adını `aria-label` verir. */
export function CheckBox({
  onChange,
  className,
  ...rest
}: BoxProps & { 'aria-label'?: string; className?: string | undefined }) {
  return (
    <Box.Root
      className={cn(
        'grid size-5 shrink-0 cursor-pointer place-items-center rounded-sm p-0',
        'border-2 border-solid border-input bg-card text-primary-foreground',
        'transition-[background-color,border-color,scale] duration-150 not-disabled:hover:border-primary',
        'not-disabled:active:scale-90 disabled:cursor-not-allowed disabled:opacity-50',
        'data-[state=checked]:border-primary data-[state=checked]:bg-primary pointer-coarse:size-6',
        className,
      )}
      onCheckedChange={(state) => onChange(state === true)}
      {...rest}
    >
      <Box.Indicator className="animate-in duration-150 zoom-in-50">
        <Icon name="check" size={16} />
      </Box.Indicator>
    </Box.Root>
  );
}

export function Checkbox({ label, ...rest }: BoxProps & { label: ReactNode }) {
  return (
    <label className="inline-flex min-h-8 cursor-pointer items-center gap-2">
      <CheckBox {...rest} />
      <span>{label}</span>
    </label>
  );
}

/** Hemen etki eden aç kapa. Bir işin yapıldığını ya da bir seçimi anlatan yerde `Checkbox` kullanılır. */
export function Switch({ label, onChange, ...rest }: BoxProps & { label: ReactNode }) {
  return (
    <label className="inline-flex min-h-8 cursor-pointer items-center gap-2 font-semibold">
      <Toggle.Root
        className={cn(
          'inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border-0 p-0.5',
          'bg-input transition-colors duration-200 data-[state=checked]:bg-primary',
          'disabled:cursor-not-allowed disabled:opacity-50',
        )}
        onCheckedChange={onChange}
        {...rest}
      >
        <Toggle.Thumb className="block size-5 rounded-full bg-card shadow-sm transition-transform duration-200 data-[state=checked]:translate-x-5" />
      </Toggle.Root>
      <span>{label}</span>
    </label>
  );
}

/** Birkaç kısa seçenekten biri. Radyo grubudur; ok tuşları seçimi değiştirir. */
export function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
  hideLabel = true,
}: {
  label: string;
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  hideLabel?: boolean;
}) {
  const id = useId();
  return (
    <div className="grid min-w-0 grid-cols-1 content-start gap-1">
      <span id={id} className={hideLabel ? 'sr-only' : labelLook}>
        {label}
      </span>
      <RadioGroup.Root
        aria-labelledby={id}
        value={value}
        // Radix değeri düz yazı olarak verir; seçenekler dışından bir değer gelemez.
        onValueChange={(next) => onChange(next as T)}
        className="relative inline-flex max-w-full flex-wrap gap-1 justify-self-start rounded-md bg-accent p-1"
      >
        {options.map((option) => (
          <RadioGroup.Item
            key={option.value}
            value={option.value}
            className={cn(
              'min-h-[calc(var(--control)-0.5rem)] cursor-pointer rounded-sm border-0 bg-transparent px-3',
              'font-semibold text-muted-foreground transition-colors duration-150 hover:text-foreground',
              'data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground',
              'data-[state=checked]:shadow-sm',
            )}
          >
            {option.label}
          </RadioGroup.Item>
        ))}
      </RadioGroup.Root>
    </div>
  );
}

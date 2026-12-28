/**
 * Form alanları. Hepsinde etiket zorunludur; ipucu ve hata, `aria-describedby` ile alana bağlanır.
 * `error` metni, `lib/form.ts` içindeki `useFormAction`ın Zod'dan çıkardığı iletidir.
 *
 * Alanlar yerel öğelerdir ve değerlerini kendileri tutmaz: formda `name` ve `defaultValue` ile
 * tarayıcıya bırakılır, anında tepki gereken yerde `value` ve `onChange` ile dışarıdan yönetilir.
 */
import { useId, type ComponentProps, type ReactNode } from 'react';
import styles from './field.module.css';

interface Common {
  label: string;
  hint?: ReactNode;
  error?: string | undefined;
  /** Etiketi yalnız ekran okuyucuya bırakır; yer dar ve bağlam açıksa. */
  hideLabel?: boolean;
  className?: string | undefined;
}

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
      <div className={[styles.field, className].filter(Boolean).join(' ')}>
        <label htmlFor={id} className={hideLabel ? 'sr-only' : styles.label}>
          {label}
        </label>
        {children}
        {hint && (
          <p id={`${id}-hint`} className={styles.hint}>
            {hint}
          </p>
        )}
        {error && (
          <p id={`${id}-error`} className={styles.error}>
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
  return wrap(<input type="text" className={styles.input} {...control} {...rest} />);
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
  return wrap(<textarea rows={3} className={styles.input} {...control} {...rest} />);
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
    <select className={styles.input} {...control} {...rest}>
      {children}
    </select>,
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
    <span className={styles.color}>
      <input type="color" value={value} {...control} {...rest} />
      <span className="tabular">{value}</span>
    </span>,
  );
}

export function Checkbox({ label, ...rest }: { label: ReactNode } & ComponentProps<'input'>) {
  return (
    <label className={styles.check}>
      <input type="checkbox" {...rest} />
      <span>{label}</span>
    </label>
  );
}

/** Birkaç seçenekten biri. Yerel radyo düğmeleridir; ok tuşları tarayıcıdan gelir. */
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
  const name = useId();
  return (
    <fieldset className={styles.field}>
      <legend className={hideLabel ? 'sr-only' : styles.label}>{label}</legend>
      <div className={styles.segments}>
        {options.map((option) => (
          <label key={option.value} className={styles.segment}>
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={option.value === value}
              onChange={() => onChange(option.value)}
            />
            <span>{option.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

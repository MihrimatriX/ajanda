/**
 * Yazıldıkça kaydeden, ama yalnız okunabileni kaydeden alan: miktar, kişi sayısı, set, kilo.
 *
 * `useFormAction` burada olmaz, çünkü gönderilecek bir form yok. Alan denetimsizdir (docs/mimari.md,
 * “Kendiliğinden kaydeden düzenleyiciler”). Okunamayan yazı kaydı bozmaz: son geçerli değer durur,
 * uyarı da yazarken değil alandan çıkınca görünür; “1/2” yazarken “1/” bir hata değildir.
 */
import { useState, type ComponentProps, type FocusEvent } from 'react';
import { TextField } from '@/ui/field';

type Props<T> = Omit<ComponentProps<typeof TextField>, 'defaultValue' | 'value' | 'error'> & {
  initial: string;
  /** Yazılanı değere çevirir; okunamıyorsa `undefined`. */
  read: (text: string) => T | undefined;
  onSave: (value: T) => void;
  /** Okunamayınca alanın altında ne yazsın. */
  problem: string;
};

export function SavedField<T>({ initial, read, onSave, problem, onBlur, ...rest }: Props<T>) {
  const [wrong, setWrong] = useState(false);
  return (
    <TextField
      autoComplete="off"
      {...rest}
      defaultValue={initial}
      error={wrong ? problem : undefined}
      onChange={(event) => {
        const value = read(event.target.value);
        if (value === undefined) return;
        setWrong(false);
        onSave(value);
      }}
      onBlur={(event: FocusEvent<HTMLInputElement>) => {
        setWrong(read(event.target.value) === undefined);
        onBlur?.(event);
      }}
    />
  );
}

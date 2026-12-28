/** `useFormAction` ile çalışan formların kabuğu. */
import { useEffect, useRef, type ComponentProps } from 'react';
import type { FieldErrors } from '@/lib/form';

/**
 * Tarayıcının kendi uyarı balonları kapalıdır (`noValidate`): dili ve görünüşü tarayıcıya göre
 * değişir. Balonun verdiği kolaylık burada geri gelir: gönderim geçmezse imleç ilk hatalı alana
 * gider, ekran okuyucu alanı ve `aria-describedby` ile bağlı hatasını okur.
 */
export function Form({ errors, ...rest }: ComponentProps<'form'> & { errors: FieldErrors }) {
  const form = useRef<HTMLFormElement>(null);
  // Her başarısız gönderim yeni bir `errors` nesnesi verir; aynı hatada da odak alana döner.
  useEffect(() => {
    if (Object.keys(errors).length > 0)
      form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [errors]);
  return <form ref={form} noValidate {...rest} />;
}

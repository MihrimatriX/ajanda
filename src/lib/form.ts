/**
 * Formların ortak yolu: `useActionState` ve Zod. Ekleme ve düzenleme pencereleri ile tek satırlık
 * formlar bunu kullanır; yazdıkça kaydeden düzenleyiciler (not, CV, başvuru) kullanmaz.
 *
 * Form kütüphanesi yok: alanlar denetimsizdir (`defaultValue`), değerler gönderilince `FormData`dan
 * okunur. Formlar birkaç alanlık olduğu için bu yetiyor; alan alan canlı denetim ya da büyüyüp
 * küçülen satırlar gerekirse kütüphane yeniden düşünülmeli.
 */
import { useActionState } from 'react';
import { z } from 'zod';

// Kendi mesajı yazılmamış kurallar da Türkçe konuşsun. Ayar bütün uygulama içindir.
z.config(z.locales.tr());

export type FieldErrors = Readonly<Record<string, string>>;

/**
 * Form Action'larının ortak durumu. Hata olunca yazılanlar `values` ile geri verilir: React,
 * Action bitince formu sıfırlar ve alan `defaultValue`suna döner.
 */
export interface FormState {
  readonly errors: FieldErrors;
  readonly values: Readonly<Record<string, string>>;
  /** Her başarılı gönderimde artar; alanları tazelemek için `key` olarak kullanılır. */
  readonly saved: number;
}

export const initialFormState: FormState = { errors: {}, values: {}, saved: 0 };

export type ParseResult<T> =
  | { readonly ok: true; readonly data: T }
  | { readonly ok: false; readonly errors: FieldErrors; readonly values: Record<string, string> };

/**
 * Formu Zod ile denetler. Her alanın ilk hatası döner. Dosya alanları atlanır, aynı adı taşıyan
 * alanlardan sonuncusu kalır; çoklu seçim gerekiyorsa değer bileşenin durumunda tutulur
 * (habits.tsx).
 */
export function parseForm<S extends z.ZodType>(
  schema: S,
  formData: FormData,
): ParseResult<z.output<S>> {
  const values: Record<string, string> = {};
  for (const [key, value] of formData) if (typeof value === 'string') values[key] = value;
  const result = schema.safeParse(values);
  if (result.success) return { ok: true, data: result.data };
  const errors: Record<string, string> = {};
  for (const issue of result.error.issues) errors[String(issue.path[0] ?? '')] ??= issue.message;
  return { ok: false, errors, values };
}

/**
 * Formların ortak yolu: Zod ile denetle, geçerse kaydet, geçmezse yazılanları ve hataları geri ver.
 * `save` içinde fırlayan beklenmedik hata, en yakın ErrorBoundary'ye gider.
 */
export function useFormAction<S extends z.ZodType>(
  schema: S,
  save: (data: z.output<S>) => Promise<unknown> | void,
) {
  return useActionState(async (previous: FormState, formData: FormData): Promise<FormState> => {
    const result = parseForm(schema, formData);
    if (!result.ok) return { ...previous, errors: result.errors, values: result.values };
    await save(result.data);
    return { errors: {}, values: {}, saved: previous.saved + 1 };
  }, initialFormState);
}

import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { parseForm } from './form';

const schema = z.object({
  title: z.string().trim().min(1, 'Ad gerekli'),
  amount: z.string().regex(/^\d+$/, 'Sayı yaz').transform(Number),
});

const form = (fields: Record<string, string>) => {
  const data = new FormData();
  for (const [name, value] of Object.entries(fields)) data.set(name, value);
  return data;
};

describe('parseForm', () => {
  it('geçerli formun çevrilmiş değerlerini verir', () => {
    expect(parseForm(schema, form({ title: ' Kira ', amount: '12' }))).toMatchObject({
      ok: true,
      data: { title: 'Kira', amount: 12 },
    });
  });

  it('hatalı alanın mesajını ve yazılanı geri verir', () => {
    const result = parseForm(schema, form({ title: '', amount: 'on' }));
    expect(result).toMatchObject({
      ok: false,
      errors: { title: 'Ad gerekli', amount: 'Sayı yaz' },
      values: { title: '', amount: 'on' },
    });
  });
});

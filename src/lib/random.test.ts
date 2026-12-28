import { afterEach, expect, it, vi } from 'vitest';
import { newId } from './random';

afterEach(() => vi.unstubAllGlobals());

it('randomUUID olmayan adreste de aynı biçimde kimlik üretir', () => {
  const getRandomValues = crypto.getRandomValues.bind(crypto);
  vi.stubGlobal('crypto', { getRandomValues });
  const uuid = /^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/;
  expect(newId()).toMatch(uuid);
  expect(newId()).not.toBe(newId());
});

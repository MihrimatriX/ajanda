import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { fetchJson, remoteReason } from './remote';

const schema = z.object({ n: z.number() });
const answer = (response: Response | Error | DOMException) =>
  vi
    .spyOn(globalThis, 'fetch')
    .mockImplementation(() =>
      response instanceof Response ? Promise.resolve(response) : Promise.reject(response),
    );
const reason = () => fetchJson('https://ornek.example/', schema).then(() => 'ok', remoteReason);

describe('fetchJson', () => {
  it('şemaya uyan yanıtı verir; çerez ve gelinen adres göndermez', async () => {
    const fetch = answer(Response.json({ n: 3, fazla: 1 }));
    expect(await fetchJson('https://ornek.example/', schema)).toEqual({ n: 3 });
    expect(fetch.mock.lastCall?.[1]).toMatchObject({
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
    });
  });

  it.each([
    [new Response('', { status: 404 }), 'missing'],
    [new Response('', { status: 403 }), 'limit'],
    [new Response('', { status: 429 }), 'limit'],
    [new Response('', { status: 500 }), 'failed'],
    [new Response('<html>'), 'shape'],
    [Response.json({ n: 'üç' }), 'shape'],
    [new TypeError('Failed to fetch'), 'offline'],
    [new DOMException('', 'TimeoutError'), 'timeout'],
  ] as const)('hatayı nedeniyle söyler (%#: %s)', async (response, expected) => {
    answer(response);
    expect(await reason()).toBe(expected);
  });
});

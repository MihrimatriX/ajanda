/** chucknorris.io'dan rastgele şaka. Yalnız yazılım konulu olanlar istenir; öbür konular ayıklanmamıştır. */
import { z } from 'zod';
import { fetchJson } from '@/lib/remote';

const schema = z.object({ value: z.string().min(1) });

export const JOKE_CATEGORY = 'dev';

export const loadJoke = async (category: string): Promise<string> =>
  (
    await fetchJson(
      `https://api.chucknorris.io/jokes/random?category=${encodeURIComponent(category)}`,
      schema,
    )
  ).value;

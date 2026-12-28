/** Hava durumunun yerini arama ve seçme. Konum izni istenmez; yer, adıyla aranıp seçilir. */
import { useState } from 'react';
import { z } from 'zod';
import { updateDocument } from '@/db/db';
import type { WeatherPlace } from '@/db/schema';
import { useFormAction } from '@/lib/form';
import { remoteMessages, remoteReason } from '@/lib/remote';
import { Button } from '@/ui/button';
import { TextField } from '@/ui/field';
import { Form } from '@/ui/form';
import { searchPlaces } from './forecast';
import styles from './place-search.module.css';

const schema = z.object({ name: z.string().trim().min(2, 'En az iki harf yaz.') });

type Found = Awaited<ReturnType<typeof searchPlaces>>;

export function PlaceSearch({ onDone }: { onDone?: () => void }) {
  const [found, setFound] = useState<{ name: string; places: Found; error: string } | null>(null);
  const [state, action, pending] = useFormAction(schema, async ({ name }) => {
    try {
      setFound({ name, places: await searchPlaces(name), error: '' });
    } catch (error) {
      setFound({ name, places: [], error: remoteMessages[remoteReason(error)] });
    }
  });
  const choose = async ({ name, region, latitude, longitude }: WeatherPlace) => {
    await updateDocument('weatherPlace', () => ({ name, region, latitude, longitude }));
    onDone?.();
  };

  return (
    <div className="stack">
      <Form action={action} errors={state.errors} className={styles.form}>
        <TextField
          label="Hangi yerin havası?"
          name="name"
          type="search"
          autoComplete="off"
          placeholder="İzmir, Kadıköy, Berlin"
          // Arama bitince kutu boşalmasın: sonuç beklediği gibi değilse ad düzeltilir.
          defaultValue={state.values.name ?? found?.name ?? ''}
          error={state.errors.name}
        />
        <Button type="submit" variant="primary" disabled={pending}>
          {pending ? 'Aranıyor…' : 'Ara'}
        </Button>
      </Form>
      <div role="status">
        {found?.error ||
          (found && found.places.length === 0 && (
            <p>“{found.name}” bulunamadı. Yazımını denetle ya da yakındaki bir ilçeyi dene.</p>
          )) ||
          (found && <p className="sr-only">{found.places.length} yer bulundu.</p>)}
      </div>
      {found && found.places.length > 0 && (
        <ul className={styles.places}>
          {found.places.map((place) => (
            <li key={place.id}>
              <button type="button" onClick={() => void choose(place)}>
                <strong>{place.name}</strong>
                <span className="muted">{place.region}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

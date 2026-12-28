/**
 * `/mola/uyum`: iki ad yazılır, harflerinden bir yüzde çıkar. Adlar yalnız bu bileşenin durumundadır;
 * ne veritabanına ne adrese yazılır, sayfadan çıkınca unutulur.
 */
import { useState, type SubmitEvent } from 'react';
import { z } from 'zod';
import { GamePage } from '@/features/play/game-page';
import { parseForm, type FieldErrors } from '@/lib/form';
import { Button } from '@/ui/button';
import { TextField } from '@/ui/field';
import { Form } from '@/ui/form';
import { commentFor, compatibility, lettersOf } from './compatibility';
import styles from './match-page.module.css';

const name = z
  .string()
  .trim()
  .max(60)
  .refine((value) => lettersOf(value) !== '', 'Bir ad yaz.');
const namesSchema = z.object({ first: name, second: name });

export function MatchPage() {
  const [errors, setErrors] = useState<FieldErrors>({});
  const [names, setNames] = useState<z.output<typeof namesSchema> | null>(null);
  const score = names && compatibility(names.first, names.second);

  // `useFormAction` değil: o, gönderimden sonra alanları boşaltır. Burada adlar kalmalı ki biri
  // değiştirilip yeniden denensin.
  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const result = parseForm(namesSchema, new FormData(event.currentTarget));
    setErrors(result.ok ? {} : result.errors);
    if (result.ok) setNames(result.data);
  };

  return (
    <GamePage
      width="narrow"
      title="Uyum hesabı"
      helpTitle="Nasıl hesaplanır"
      help={
        <p>
          Adlar küçük harfe çevrilir, işaretleri atılır, alfabe sırasına konur. Harflerin
          numaralarından 0 ile 100 arasında bir sayı çıkar. Bu yüzden aynı iki ad, hangi sırayla
          yazarsan yaz hep aynı sonucu verir.
        </p>
      }
    >
      <div className={styles.page}>
        <Form errors={errors} onSubmit={submit} className="stack">
          <p>İki ad yaz: arkadaşlar, kediler, iş arkadaşları, masandaki iki bitki.</p>
          <TextField label="Bir ad" name="first" autoComplete="off" error={errors.first} />
          <TextField label="Bir ad daha" name="second" autoComplete="off" error={errors.second} />
          <div className="row">
            <Button type="submit" variant="primary">
              Hesapla
            </Button>
          </div>
          <p className="muted small">Adlar hiçbir yere kaydedilmez.</p>
        </Form>
        <div role="status" className={styles.result}>
          {names && score !== null && (
            <>
              <p className={styles.names}>
                {names.first} ile {names.second}
              </p>
              <p className={`numeral ${styles.score}`}>%{score}</p>
              <div aria-hidden="true" className={styles.ruler}>
                <span style={{ insetInlineStart: `${score}%` }} />
              </div>
              <p className={styles.comment}>{commentFor(score)}</p>
              <p className="muted small">
                Bu sayı yalnız adların harflerinden hesaplandı. İkisinin arası hakkında hiçbir şey
                söylemez.
              </p>
            </>
          )}
        </div>
      </div>
    </GamePage>
  );
}

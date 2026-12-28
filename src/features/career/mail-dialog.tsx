/** “Şirkete yaz” penceresi; başvuru sayfası açar. Metinler ve adres `mail.ts` içindedir. */
import { useState } from 'react';
import { z } from 'zod';
import type { Application, Cv } from '@/db/schema';
import { copyText } from '@/lib/files';
import { useFormAction } from '@/lib/form';
import { Button } from '@/ui/button';
import { Dialog } from '@/ui/dialog';
import { TextArea, TextField } from '@/ui/field';
import { Form } from '@/ui/form';
import { updateApplication } from './applications';
import { draftMail, mailtoUrl, MAX_BODY } from './mail';

const mailSchema = z.object({
  to: z.string().trim().pipe(z.email('Geçerli bir e-posta adresi yaz.')),
  subject: z.string().trim().min(1, 'Konu yaz.').max(150, 'Konu en çok 150 karakter olsun.'),
  body: z
    .string()
    .trim()
    .min(1, 'İletini yaz.')
    .max(
      MAX_BODY,
      `En çok ${MAX_BODY} karakter; daha uzunu e-posta programına aktarılırken kesilebilir.`,
    ),
});

export function MailDialog({
  application,
  cv,
  onClose,
}: {
  application: Application;
  cv: Cv;
  onClose: () => void;
}) {
  const draft = draftMail(application, cv);
  const [message, setMessage] = useState('');
  const [state, action, pending] = useFormAction(mailSchema, async ({ to, ...mail }) => {
    await updateApplication(application.id, { email: to });
    window.open(mailtoUrl(to, mail), '_self');
    onClose();
  });

  /** Formu göndermez: adres yazılmadan da kopyalanabilir, yazılan yerinde kalır. */
  const copy = async (form: HTMLFormElement | null) => {
    if (!form) return;
    const data = new FormData(form);
    const text = ['subject', 'body']
      .map((name) => data.get(name))
      .filter((value) => typeof value === 'string')
      .join('\n\n');
    setMessage(
      (await copyText(text))
        ? 'Konu ve ileti kopyalandı.'
        : 'Tarayıcı kopyalamaya izin vermedi; metni seçip elle kopyala.',
    );
  };

  return (
    <Dialog title="Şirkete yaz" onClose={onClose} wide>
      <Form action={action} errors={state.errors} className="stack">
        <TextField
          label="Kime"
          name="to"
          type="email"
          autoComplete="off"
          placeholder="ik@sirket.example"
          defaultValue={state.values.to ?? application.email}
          error={state.errors.to}
        />
        <TextField
          label="Konu"
          name="subject"
          defaultValue={state.values.subject ?? draft.subject}
          error={state.errors.subject}
        />
        <TextArea
          label="İleti"
          name="body"
          rows={11}
          defaultValue={state.values.body ?? draft.body}
          error={state.errors.body}
          hint="E-posta programında açılır, oradan sen gönderirsin. CV’ni orada eklemeyi unutma."
        />
        <div className="row">
          <Button type="submit" variant="primary" icon="mail" disabled={pending}>
            E-posta programında aç
          </Button>
          <Button icon="copy" onClick={(event) => void copy(event.currentTarget.form)}>
            Kopyala
          </Button>
        </div>
        <p role="status" className="small">
          {message}
        </p>
      </Form>
    </Dialog>
  );
}

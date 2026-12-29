/**
 * “Şirkete yaz” penceresinin metinleri ve `mailto:` adresi. İletiyi uygulama göndermez: bunun için
 * sunucu gerekir. Hazırlanan metin cihazdaki e-posta programında açılır, göndermek orada olur.
 */
import type { Application, Cv, Stage } from '@/db/schema';

export interface Mail {
  subject: string;
  body: string;
}

/**
 * `mailto:` adresi uzadıkça bazı programlar metni keser; Windows'ta sınır bütün adres için iki bin
 * karakter dolayındadır. Türkçe harfler adreste altı karakter tuttuğu için metin sınırı küçüktür.
 */
export const MAX_BODY = 1200;

const templates: Record<Stage, (role: string, company: string) => Mail> = {
  wish: (role, company) => ({
    subject: `${role} başvurusu`,
    body: `Merhaba,\n\n${company} için yayımladığınız ${role} ilanına başvurmak istiyorum. CV’m ektedir.\n\nUygun görürseniz tanışmaktan memnun olurum.`,
  }),
  applied: (role) => ({
    subject: `${role} başvurum hakkında`,
    body: `Merhaba,\n\n${role} ilanınıza başvurmuştum. Değerlendirme sürecinin hangi aşamada olduğunu öğrenebilir miyim?\n\nEk bir bilgi gerekirse iletirim.`,
  }),
  interview: (role) => ({
    subject: `${role} görüşmesi`,
    body: `Merhaba,\n\n${role} görüşmesi için teşekkür ederim. Ekibi ve yapılan işi dinlemek güzeldi.\n\nSonraki adımı bekliyorum.`,
  }),
  offer: (role) => ({
    subject: `${role} teklifi`,
    body: `Merhaba,\n\n${role} teklifiniz için teşekkür ederim. Karar vermeden önce birkaç noktayı sormak istiyorum:\n\n- `,
  }),
  closed: (role) => ({
    subject: `${role} başvurum`,
    body: `Merhaba,\n\nSüreç boyunca ayırdığınız zaman için teşekkür ederim. İleride uygun bir iş olursa yeniden görüşmek isterim.`,
  }),
};

/** Başvurunun aşamasına uyan ilk metin; altına CV'deki ad, unvan ve telefon yazılır. */
export function draftMail(
  { stage, role, company }: Pick<Application, 'stage' | 'role' | 'company'>,
  { name, title, phone }: Pick<Cv, 'name' | 'title' | 'phone'>,
): Mail {
  const { subject, body } = templates[stage](role.trim() || 'İş', company.trim() || 'Şirketiniz');
  const signature = [name, title, phone].filter((line) => line.trim()).join('\n');
  return { subject, body: `${body}\n\nİyi çalışmalar,\n${signature}`.trimEnd() };
}

/**
 * E-posta programını açan adres. `URLSearchParams` kullanılmaz: boşluğu `+` yapar, programlar onu
 * artı işareti olarak gösterir. Satır sonu, belirtimin istediği gibi CRLF'dir.
 */
export function mailtoUrl(to: string, { subject, body }: Mail): string {
  const encode = (text: string) => encodeURIComponent(text.replace(/\r?\n/g, '\r\n'));
  // Yalnız ilk `@` açılır, gerisi kodlu kalır: adrese yapıştırılmış `?bcc=biri@…` alıcı sayılmasın.
  const [name = '', ...rest] = encodeURIComponent(to).split('%40');
  const address = rest.length > 0 ? `${name}@${rest.join('%40')}` : name;
  return `mailto:${address}?subject=${encode(subject)}&body=${encode(body)}`;
}

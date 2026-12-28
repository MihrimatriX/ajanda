import { describe, expect, it } from 'vitest';
import { stages } from '@/db/schema';
import { draftMail, mailtoUrl, MAX_BODY } from './mail';

const cv = { name: 'Deniz Örnek', title: 'Geliştirici', phone: '' };

describe('Şirkete yaz', () => {
  it('her aşamada farklı bir metin hazırlar, boş alanı imzaya koymaz', () => {
    const bodies = stages.map((stage) => {
      const mail = draftMail({ stage, role: 'Arayüz Geliştirici', company: 'Örnek' }, cv);
      expect(mail.subject).toContain('Arayüz Geliştirici');
      expect(mail.body.length).toBeLessThan(MAX_BODY);
      expect(mail.body).toMatch(/İyi çalışmalar,\nDeniz Örnek\nGeliştirici$/);
      return mail.body;
    });
    expect(new Set(bodies).size).toBe(stages.length);
  });

  it('adresi e-posta programlarının okuduğu gibi yazar', () => {
    const url = mailtoUrl('ik@ornek.example', { subject: 'C# & iş', body: 'Merhaba,\nsatır iki' });
    expect(url).toBe(
      'mailto:ik@ornek.example?subject=C%23%20%26%20i%C5%9F&body=Merhaba%2C%0D%0Asat%C4%B1r%20iki',
    );
    // Adrese eklenen parça yeni bir alan (gizli alıcı gibi) açamaz.
    expect(mailtoUrl('a@b.example?bcc=c@d.example', { subject: '', body: '' })).toContain(
      'a@b.example%3Fbcc%3Dc%40d.example?',
    );
  });
});

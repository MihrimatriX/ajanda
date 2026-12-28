/** CV'den vCard metni. Kartvizitin karekodu ile inen `.vcf` dosyası aynı metni taşır. */
import type { Cv } from '@/db/schema';

/** Şemasız adrese `https://` eklenir; `javascript:` ile başlayan bir metin de çalışamaz olur. */
export const webAddress = (text: string): string =>
  /^https?:\/\//i.test(text) ? text : `https://${text}`;

/** vCard'da bu işaretler alan ayırır; metnin içinde geçenler kaçırılmalı. */
const escape = (text: string) => text.replace(/([\\;,])/g, '\\$1').replace(/\r?\n/g, '\\n');

/**
 * Rehber kaydı. 3.0 sürümü: iPhone da Android de tanır. Son kelime soyadı sayılır, tek kelimelik
 * adda soyadı boş kalır; boş alanların satırı yazılmaz.
 */
export function vCard({ name, title, email, phone, website, city }: Cv, company: string): string {
  const parts = name.trim().split(/\s+/);
  const last = parts.length > 1 ? (parts.pop() ?? '') : '';
  const lines = [
    'BEGIN:VCARD',
    'VERSION:3.0',
    `N:${escape(last)};${escape(parts.join(' '))};;;`,
    `FN:${escape(name.trim())}`,
    company && `ORG:${escape(company)}`,
    title && `TITLE:${escape(title)}`,
    phone && `TEL;TYPE=CELL:${escape(phone)}`,
    email && `EMAIL:${escape(email)}`,
    website.trim() && `URL:${escape(webAddress(website.trim()))}`,
    city && `ADR:;;;${escape(city)};;;`,
    'END:VCARD',
  ];
  return lines.filter(Boolean).join('\r\n');
}

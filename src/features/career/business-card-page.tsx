/**
 * `/kariyer/kartvizit`: kart tasarımı, karekod ve indirme. Ad ile iletişim CV'den okunur, ikinci
 * kez yazdırılmaz; burada saklanan yalnız desen, renkler, açı ve şirket adıdır (`businessCard`
 * belgesi). Karekodda ne olacağı saklanmaz, sayfadan çıkınca “Rehber kaydı”na döner.
 *
 * `useMemo` yok: React Compiler karekodu, girdileri değişmedikçe yeniden hesaplamaz.
 */
import { useRef, useState } from 'react';
import { Link } from 'react-router';
import { updateDocument, useStoredDocument } from '@/db/db';
import type { BusinessCard, Cv } from '@/db/schema';
import { downloadBlob, downloadText, slug, svgToPng } from '@/lib/files';
import { Button } from '@/ui/button';
import { ColorField, Segmented, TextArea, TextField } from '@/ui/field';
import { Section } from '@/ui/page';
import { Slider } from '@/ui/slider';
import { cardSvg } from './card-export';
import { CARD, pairs, patterns, textOn } from './card-face';
import { CardBack, CardFront } from './card-faces';
import { vCard, webAddress } from './contact';
import { makeQr, qrSvg } from './qr';
import styles from './business-card-page.module.css';

/** Son kayda işlemin içinde uygulanır; art arda gelen renk ve açı değişimleri birbirini ezmez. */
const set = (part: Partial<BusinessCard>) =>
  void updateDocument('businessCard', (current) => ({ ...current, ...part }));

const contents = [
  { value: 'contact', label: 'Rehber kaydı' },
  { value: 'website', label: 'Web sitesi' },
  { value: 'text', label: 'Başka bir şey' },
] as const;
type Content = (typeof contents)[number]['value'];

/** Karekoda girecek metin. Boş dize “karekod yok” demektir, nedenini `missing` söyler. */
const qrText = (content: Content, cv: Cv, company: string, text: string) =>
  ({
    contact: cv.name.trim() && vCard(cv, company),
    // Şemasız metni telefonun kamerası bağlantı değil, düz yazı sayabilir.
    website: cv.website.trim() && webAddress(cv.website.trim()),
    text: text.trim(),
  })[content];

const missing: Record<Content, string> = {
  contact: 'Rehber kaydı için CV’ne adını yaz.',
  website: 'CV’nde web sitesi yok.',
  text: 'Karekoda girecek metni ya da bağlantıyı yaz.',
};

function Design({ design }: { design: BusinessCard }) {
  const readable = textOn(design).contrast >= 4.5;
  return (
    <Section title="Arka plan">
      <Segmented
        label="Desen"
        options={patterns}
        value={design.pattern}
        onChange={(pattern) => set({ pattern })}
      />
      <div className={styles.pairs}>
        {pairs.map(({ name, from, to }) => (
          <button
            key={name}
            type="button"
            aria-label={`Renkler: ${name}`}
            aria-pressed={design.from === from && design.to === to}
            title={name}
            style={{ background: `linear-gradient(135deg, ${from} 50%, ${to} 50%)` }}
            onClick={() => set({ from, to })}
          />
        ))}
      </div>
      <div className={styles.colors}>
        <ColorField
          label={design.pattern === 'plain' ? 'Renk' : 'Birinci renk'}
          value={design.from}
          onChange={(event) => set({ from: event.target.value })}
        />
        {design.pattern !== 'plain' && (
          <ColorField
            label="İkinci renk"
            value={design.to}
            onChange={(event) => set({ to: event.target.value })}
          />
        )}
      </div>
      {design.pattern !== 'plain' && (
        <Slider
          label="Açı"
          min={0}
          max={360}
          step={5}
          value={design.angle}
          format={(value) => `${value}°`}
          onChange={(angle) => set({ angle })}
        />
      )}
      {!readable && (
        <p role="status" className="small">
          Bu iki rengin üstünde yazı zor okunur. Renkleri birbirine yaklaştır.
        </p>
      )}
    </Section>
  );
}

export function BusinessCardPage() {
  const cv = useStoredDocument('cv');
  const design = useStoredDocument('businessCard');
  const front = useRef<SVGSVGElement>(null);
  const back = useRef<SVGSVGElement>(null);
  const [content, setContent] = useState<Content>('contact');
  const [text, setText] = useState('');

  const data = qrText(content, cv, design.company, text);
  const qr = makeQr(data);
  const file = slug(cv.name || 'kartvizit');

  const savePng = async (svg: SVGSVGElement | null, side: string) => {
    if (!svg) return;
    // Milimetrede 20 piksel: 1700 × 1100, yaklaşık 508 dpi.
    const scale = 20;
    downloadBlob(
      await svgToPng(await cardSvg(svg), CARD.width * scale, CARD.height * scale),
      `${file}-${side}.png`,
    );
  };
  const saveSvg = async (svg: SVGSVGElement | null, side: string) => {
    if (svg) downloadText(await cardSvg(svg), `${file}-${side}.svg`, 'image/svg+xml');
  };
  const sides = [
    { ref: front, side: 'on', label: 'Ön yüz' },
    { ref: back, side: 'arka', label: 'Arka yüz' },
  ];

  return (
    <div className={styles.page}>
      <div className={styles.cards}>
        <figure>
          <CardFront ref={front} cv={cv} design={design} />
        </figure>
        <figure>
          <CardBack ref={back} cv={cv} design={design} qr={qr} />
        </figure>
        <p className="muted small">
          Ad, unvan ve iletişim <Link to="/kariyer/cv">CV’nden</Link> gelir. Ölçü 85 × 55 mm;
          matbaaya SVG ver.
        </p>
      </div>
      <div className={styles.controls}>
        <Section title="Kart">
          <TextField
            label="Şirket ya da marka"
            autoComplete="organization"
            defaultValue={design.company}
            onChange={(event) => set({ company: event.target.value })}
          />
        </Section>
        <Design design={design} />
        <Section title="Karekod">
          <Segmented
            label="Karekodda ne olsun"
            options={contents}
            value={content}
            onChange={setContent}
          />
          {content === 'text' && (
            <TextArea
              label="Metin ya da bağlantı"
              value={text}
              onChange={(event) => setText(event.target.value)}
            />
          )}
          {data === '' && <p className="muted small">{missing[content]}</p>}
          {data !== '' && !qr && (
            <p role="status" className="small">
              Bu metin bir karekoda sığmıyor. Kısalt.
            </p>
          )}
          {qr && (
            <div className="row">
              <Button
                size="s"
                icon="download"
                onClick={async () =>
                  downloadBlob(await svgToPng(qrSvg(qr), 1200, 1200), `${file}-karekod.png`)
                }
              >
                Karekodu indir
              </Button>
              {content === 'contact' && (
                <Button
                  size="s"
                  icon="download"
                  onClick={() => downloadText(data, `${file}.vcf`, 'text/vcard')}
                >
                  Rehber dosyası
                </Button>
              )}
            </div>
          )}
        </Section>
        <Section title="Kartı indir">
          {sides.map(({ ref, side, label }) => (
            <div key={side} className={styles.download}>
              <span>{label}</span>
              <Button
                size="s"
                aria-label={`${label}, PNG indir`}
                onClick={() => savePng(ref.current, side)}
              >
                PNG
              </Button>
              <Button
                size="s"
                aria-label={`${label}, SVG indir`}
                onClick={() => saveSvg(ref.current, side)}
              >
                SVG
              </Button>
            </div>
          ))}
        </Section>
      </div>
    </div>
  );
}

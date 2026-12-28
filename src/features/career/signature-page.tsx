/**
 * `/kariyer/imza`: imza çizimi. Çizim alanı Defter'deki çizim notuyla ortaktır (`InkEditor`). İmza
 * resim değil çizgi olarak saklanır; CV'ye ve dosyaya, çevresindeki boşluk kırpılarak girer, her
 * boyda keskin kalır.
 */
import { updateDocument, useStoredDocument, writeDocument } from '@/db/db';
import { downloadBlob, downloadText, svgToPng } from '@/lib/files';
import { Button } from '@/ui/button';
import { Checkbox } from '@/ui/field';
import { Section } from '@/ui/page';
import { InkEditor } from '../ink/ink-editor';
import { bounds, strokesToSvg, type Size } from '../ink/strokes';

/** Çizim alanının kendi birimi. Ekrandaki boyu ne olursa olsun noktalar bu ölçekte saklanır. */
const pad: Size = { width: 900, height: 300 };

export function SignaturePage() {
  const strokes = useStoredDocument('signature');
  const cv = useStoredDocument('cv');
  const box = bounds(strokes, 12);

  return (
    <Section title="İmzanı çiz">
      <p className="muted">
        Fare, parmak ya da kalemle. Zemini saydam iner; belgenin üstüne koyunca beyaz kutu görünmez.
        Çizilmiş imza bir resimdir, e-imza yerine geçmez.
      </p>
      <InkEditor
        strokes={strokes}
        size={pad}
        label="İmza"
        onChange={(next) => void writeDocument('signature', next)}
      />
      {box && (
        <div className="row">
          <Button
            icon="download"
            onClick={async () =>
              downloadBlob(
                await svgToPng(strokesToSvg(strokes, box), box.width * 3, box.height * 3),
                'imza.png',
              )
            }
          >
            PNG indir
          </Button>
          <Button
            icon="download"
            onClick={() => downloadText(strokesToSvg(strokes, box), 'imza.svg', 'image/svg+xml')}
          >
            SVG indir
          </Button>
          <Checkbox
            label="CV’nin altında görünsün"
            checked={cv.showSignature}
            onChange={(event) => {
              // Hemen okunur: aşağıdaki işlev çalıştığında React kutuyu kayıttaki hâline döndürmüş
              // olur.
              const { checked } = event.target;
              void updateDocument('cv', (current) => ({ ...current, showSignature: checked }));
            }}
          />
        </div>
      )}
    </Section>
  );
}

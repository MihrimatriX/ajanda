/**
 * Defterin iki dönüştürücüsü: Markdown'dan HTML metni, PDF'ten düz metin. İkisi de tarayıcıda
 * çalışır, dosya cihazdan çıkmaz. Kütüphaneler büyük ve seyrek gerekli olduğu için `import()` ile
 * ilk kullanımda iner; Defter'i açmak onları beklemez.
 */
import type { Nodes } from 'hast';

/** Ağaçtaki bağlantı ve görsel adreslerini okuma görünümünün kuralından geçirir. */
function safeLinks(node: Nodes, clean: (url: string) => string): void {
  if (node.type === 'element')
    for (const name of ['href', 'src']) {
      const url = node.properties[name];
      if (typeof url === 'string') node.properties[name] = clean(url);
    }
  if ('children' in node) for (const child of node.children) safeLinks(child, clean);
}

/**
 * “HTML kopyala” için Markdown'ı HTML metnine çevirir. Okuma görünümünden ayrıdır: orada React
 * öğesi çizilir ve başlıklar bir basamak iner, burada başlıklar notta yazıldığı gibi kalır.
 * remark-rehype, nottaki ham HTML'i atar; `safeLinks` de `javascript:` gibi adresleri siler, çünkü
 * metin başka bir siteye yapıştırılacaktır.
 */
export async function markdownToHtml(markdown: string): Promise<string> {
  const [{ unified }, { defaultUrlTransform }, parse, gfm, rehype, stringify] = await Promise.all([
    import('unified'),
    import('react-markdown'),
    import('remark-parse'),
    import('remark-gfm'),
    import('remark-rehype'),
    import('rehype-stringify'),
  ]);
  const file = await unified()
    .use(parse.default)
    .use(gfm.default)
    .use(rehype.default)
    .use(() => (tree: Nodes) => safeLinks(tree, defaultUrlTransform))
    .use(stringify.default)
    .process(markdown);
  return String(file);
}

/** Okuyucunun kendisi inmedi; dosyada bir sorun olduğu söylenmesin diye ayrı bir hata. */
export class PdfReaderMissing extends Error {}

/** pdf.js'in metin parçası; testte kütüphanesiz kurulabilsin diye yalnız kullanılan alanlar. */
export interface PdfItem {
  str: string;
  hasEOL: boolean;
}

/**
 * Bir PDF sayfasının parçalarını satırlara toplar. Satır sonları kalır: Markdown, arada boş satır
 * yoksa onları tek paragraf sayar. pdf.js'in verdiği parçalarda paragraf bilgisi yoktur.
 */
export function joinPdfItems(items: readonly PdfItem[]): string {
  let text = '';
  for (const { str, hasEOL } of items) text += hasEOL ? `${str}\n` : str;
  return (
    text
      // Satır sonunda tireyle bölünmüş kelimeyi birleştir.
      .replace(/(\p{L})-\n(\p{Ll})/gu, '$1$2')
      .replace(/[ \t]+\n/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim()
  );
}

/**
 * Bütün sayfaların metni. Taranmış PDF'te metin olmadığı için boş döner; bozuk ya da parolalı
 * dosyada fırlatır.
 */
export async function pdfToText(file: Blob): Promise<string> {
  const pdf = await import('pdfjs-dist').catch((cause: unknown) => {
    throw new PdfReaderMissing('pdf.js inmedi', { cause });
  });
  // Bu yazım Vite'ın işçi dosyasını derlemeye katmasını sağlar; ayrı bir adresten çekilmez.
  pdf.GlobalWorkerOptions.workerSrc = new URL(
    'pdfjs-dist/build/pdf.worker.min.mjs',
    import.meta.url,
  ).href;
  const task = pdf.getDocument({ data: new Uint8Array(await file.arrayBuffer()) });
  try {
    const document = await task.promise;
    const pages: string[] = [];
    for (let number = 1; number <= document.numPages; number += 1) {
      const content = await (await document.getPage(number)).getTextContent();
      pages.push(joinPdfItems(content.items.filter((item) => 'str' in item)));
    }
    return pages.filter(Boolean).join('\n\n');
  } finally {
    // İşçiyi ve belgenin belleğini bırakır; hata olsa da.
    await task.destroy();
  }
}

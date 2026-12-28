/** İndirilen dosyayı testte okumak için: ne adla indi, içinde ne var. */
import { vi } from 'vitest';

/**
 * Uygulamanın en son indirttiği dosyayı veren işlevi döner. İndirme bağlantısına tıklamak jsdom'da
 * sayfa değiştirmeye kalkar; o susturulur.
 */
export function watchDownloads(): () => { name: string; blob: Blob } | undefined {
  let last: { name: string; blob: Blob } | undefined;
  let blob: Blob | undefined;
  vi.spyOn(URL, 'createObjectURL').mockImplementation((value) => {
    if (value instanceof Blob) blob = value;
    return 'blob:test';
  });
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function click(
    this: HTMLAnchorElement,
  ) {
    if (this.download && blob) last = { name: this.download, blob };
  });
  return () => last;
}

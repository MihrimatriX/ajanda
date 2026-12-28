/**
 * 100 projelik listenin uygulamadaki okuyucusu. Veri `catalog.json`dadır; `scripts/write-list.mjs`
 * de aynı dosyadan `PROJE-LISTESI.md`yi üretir. Satırlar nesne değil dizidir ki yüz proje alt alta
 * okunabilsin; alan adları burada verilir. Dosya depoda durduğu, kullanıcıdan gelmediği için
 * çalışırken Zod ile denetlenmez.
 */
import rows from './catalog.json';

/** girdi: kendi başına özellik. birlesti: başka bir özelliğin içinde. disarida: alınmadı. */
export type Status = 'girdi' | 'birlesti' | 'disarida';

export interface Project {
  no: number;
  name: string;
  status: Status;
  /**
   * Uygulamadaki adresi; hesap çubuğunda çalışanlar için `komut`, dışarıda kalanlar için nedenin
   * kodu.
   */
  place: string;
  note: string;
}

export const projects: readonly Project[] = (
  rows as [number, string, Status, string, string][]
).map(([no, name, status, place, note]) => ({ no, name, status, place, note }));

/** Uygulamada karşılığı var mı: girdi ya da birleşti. */
export const isIn = ({ status }: Project): boolean => status !== 'disarida';

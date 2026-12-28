/**
 * Kariyer'in ortak başlığı ve sekmeleri; alt sayfa `<Outlet />`e gelir. Sayfa başlığı burada olduğu
 * için alt sayfalar `Page` kullanmaz.
 */
import { Outlet } from 'react-router';
import { Page, SubNav } from '@/ui/page';

const items = [
  { to: '/kariyer', label: 'Başvurular' },
  { to: '/kariyer/cv', label: 'CV' },
  { to: '/kariyer/fotograf', label: 'Fotoğraf' },
  { to: '/kariyer/kartvizit', label: 'Kartvizit' },
  { to: '/kariyer/imza', label: 'İmza' },
  { to: '/kariyer/github', label: 'GitHub' },
] as const;

export function CareerLayout() {
  return (
    <Page title="Kariyer" tabs={<SubNav label="Kariyer bölümleri" items={items} />}>
      <Outlet />
    </Page>
  );
}

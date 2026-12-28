/**
 * Yaşam bölümünün çerçevesi: başlık, alt sekmeler ve alt sayfanın yeri. Tarifler, antrenman ve hava
 * durumu buradadır; sekme değişince başlık yerinde kalır.
 */
import { Outlet } from 'react-router';
import { Page, SubNav } from '@/ui/page';

const items = [
  { to: '/yasam', label: 'Tarifler', end: true },
  { to: '/yasam/antrenman', label: 'Antrenman' },
  { to: '/yasam/hava', label: 'Hava' },
];

export function LifeLayout() {
  return (
    <Page title="Yaşam" tabs={<SubNav label="Yaşam bölümleri" items={items} />}>
      <Outlet />
    </Page>
  );
}

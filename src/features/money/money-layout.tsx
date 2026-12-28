/**
 * Para bölümünün çerçevesi: başlık, alt sekmeler ve alt sayfanın yeri. `/para` altındaki dört
 * adresin üst yoludur (bkz. app/routes.tsx); sekme değişince başlık ve sekmeler yerinde kalır.
 */
import { Outlet } from 'react-router';
import { Page, SubNav } from '@/ui/page';

const items = [
  // `end` olmazsa “Bu ay” alt sayfalarda da seçili görünür, çünkü hepsi `/para` ile başlar.
  { to: '/para', label: 'Bu ay', end: true },
  { to: '/para/birikim', label: 'Birikim' },
  { to: '/para/bolusme', label: 'Bölüşme' },
  { to: '/para/kur', label: 'Kur' },
];

export function MoneyLayout() {
  return (
    <Page title="Para" tabs={<SubNav label="Para bölümleri" items={items} />}>
      <Outlet />
    </Page>
  );
}

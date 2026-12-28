/**
 * Para bölümünün çerçevesi: başlık, alt sekmeler ve alt sayfanın yeri. `/para` altındaki dört
 * adresin üst yoludur (bkz. app/routes.tsx); sekme değişince başlık ve sekmeler yerinde kalır.
 */
import { Outlet } from 'react-router';
import { TabbedPage } from '@/ui/page';

const items = [
  { to: '/para', label: 'Bu ay' },
  { to: '/para/birikim', label: 'Birikim' },
  { to: '/para/bolusme', label: 'Bölüşme' },
  { to: '/para/kur', label: 'Kur' },
] as const;

export function MoneyLayout() {
  return (
    <TabbedPage title="Para" label="Para bölümleri" items={items}>
      <Outlet />
    </TabbedPage>
  );
}

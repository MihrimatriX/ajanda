/**
 * Dış servis kullanan sayfaların kapısı. Servis kapalıyken sayfanın kendisi yerine neyin nereye
 * gideceği yazar; açma kararı orada, o bilgiyle verilir. Aynı anahtar Ayarlar'da da durur.
 */
import type { ReactNode } from 'react';
import type { ServiceName } from '@/db/schema';
import { serviceInfo, setService, useServices } from '@/db/services';
import { Button } from '@/ui/button';
import { Empty } from '@/ui/page';

/** `primary`: sayfanın tek işi buysa düğme öne çıkar; iki kapının yan yana durduğu yerde çıkmaz. */
export function ServiceGate({
  name,
  primary = true,
  children,
}: {
  name: ServiceName;
  primary?: boolean;
  children: ReactNode;
}) {
  const on = useServices()[name];
  if (on) return children;
  const { provider, enable, sends } = serviceInfo[name];
  return (
    <Empty
      action={
        <Button variant={primary ? 'primary' : 'plain'} onClick={() => void setService(name, true)}>
          {enable}
        </Button>
      }
    >
      Bunun için internetten bilgi gerekir, bu yüzden kapalı başlar. Açarsan {provider} servisine
      şunlar gider: {sends} Kayıtların gitmez. Ayarlar’dan istediğin zaman kapatırsın.
    </Empty>
  );
}

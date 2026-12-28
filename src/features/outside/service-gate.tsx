/**
 * Dış servis kullanan sayfaların kapısı. Servis kapalıyken sayfanın kendisi yerine neyin nereye
 * gideceği yazar; açma kararı orada, o bilgiyle verilir. Aynı anahtar Ayarlar'da da durur.
 */
import type { ReactNode } from 'react';
import type { ServiceName } from '@/db/schema';
import { serviceInfo, setService, useServices } from '@/db/services';
import { Button } from '@/ui/button';
import { Icon } from '@/ui/icon';
import styles from './service-gate.module.css';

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
    <div className={styles.gate}>
      <p>Bunun için internetten bilgi gerekir, bu yüzden kapalı başlar.</p>
      <dl>
        <dt>Nereye</dt>
        <dd>{provider}</dd>
        <dt>Ne gider</dt>
        <dd>{sends}</dd>
        <dt>Ne gitmez</dt>
        <dd>Kayıtların.</dd>
      </dl>
      <Button variant={primary ? 'primary' : 'plain'} onClick={() => void setService(name, true)}>
        {enable}
      </Button>
      <p className="muted small">
        <Icon name="settings" size={16} /> Ayarlar’dan istediğin zaman kapatırsın.
      </p>
    </div>
  );
}

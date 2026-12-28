/** Odak sayfasındaki pil göstergesinin kaynağı: Battery Status API. */

import { useEffect, useState } from 'react';

/** TypeScript'in DOM tiplerinde yok; yalnız kullanılan alanlar yazılı. */
interface BatteryManager extends EventTarget {
  readonly charging: boolean;
  readonly level: number;
}

export interface Battery {
  charging: boolean;
  percent: number;
}

/** Pil bilgisi. Firefox ve Safari bu bilgiyi vermez; orada `null` kalır ve gösterge çizilmez. */
export function useBattery(): Battery | null {
  const [battery, setBattery] = useState<Battery | null>(null);

  useEffect(() => {
    const getBattery = (navigator as { getBattery?: () => Promise<BatteryManager> }).getBattery;
    if (!getBattery) return undefined;
    const controller = new AbortController();
    const connect = async () => {
      // `navigator`dan koparılan işlev, sahibi verilmezse “Illegal invocation” fırlatır.
      const manager = await getBattery.call(navigator);
      if (controller.signal.aborted) return;
      const read = () =>
        setBattery({ charging: manager.charging, percent: Math.round(manager.level * 100) });
      read();
      manager.addEventListener('levelchange', read, { signal: controller.signal });
      manager.addEventListener('chargingchange', read, { signal: controller.signal });
    };
    // İzin politikası kapatmışsa söz reddedilir; gösterge yok sayılır.
    connect().catch(() => {});
    return () => controller.abort();
  }, []);

  return battery;
}

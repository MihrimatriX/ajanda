import { playEffect, type Effect } from '@/lib/audio';
import { usePreferences } from '@/lib/preferences';

/** Oyun sesini çalan işlev; ses kapalıysa hiçbir şey yapmaz. Olay işleyicisinden çağrılır. */
export function useSound(): (effect: Effect) => void {
  const { sound } = usePreferences();
  return (effect) => {
    if (sound) playEffect(effect);
  };
}

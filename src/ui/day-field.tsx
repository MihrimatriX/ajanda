/** Formsuz, yazdıkça kaydeden tarih alanı: başvuru sayfasındaki başvuru ve görüşme günleri. */
import { useEffect, useRef } from 'react';
import { isDayKey, type DayKey } from '@/lib/dates';
import { TextField } from './field';

/** Klavyeyle yıl yazılırken geçilen 0002 ve 0202 gibi değerler kaydedilmesin. */
const EARLIEST: DayKey = '1900-01-01';

/**
 * Değer tarayıcıda durur (`defaultValue`): `value` ile yönetilseydi gün ya da yıl yarım yazılırken
 * alan boş sayılır, kayıt silinir ve React yazılan parçaları temizlerdi. Dışarıdan gelen değişiklik
 * (örneğin aşama değişince yazılan başvuru günü) alan odakta değilken içine konur.
 */
export function DayField({
  label,
  value,
  onSave,
}: {
  label: string;
  value: DayKey | null;
  onSave: (day: DayKey | null) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const field = input.current;
    if (field && field !== document.activeElement) field.value = value ?? '';
  }, [value]);
  return (
    <TextField
      ref={input}
      label={label}
      type="date"
      defaultValue={value ?? ''}
      onChange={({ target }) => {
        if (isDayKey(target.value) && target.value >= EARLIEST) onSave(target.value);
      }}
      onBlur={({ target }) => {
        // Bilerek boşaltılan alan. Yarım kalan tarihte `badInput` doğrudur; eski gün korunur.
        if (target.value === '' && !target.validity.badInput) onSave(null);
      }}
    />
  );
}

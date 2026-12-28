/** İlerleme çubuğu: günün hedefleri ve kart çalışması. shadcn/ui'dan uyarlandı, altında Radix var. */
import { cn } from 'cn';
import { Progress as Bar } from 'radix-ui';

export function Progress({
  label,
  value,
  max,
  className,
}: {
  label: string;
  value: number;
  /** Değer bunu aşabilir; sayı büyümeyi sürdürür, çubuk dolu kalır. */
  max: number;
  className?: string | undefined;
}) {
  const shown = Math.min(Math.max(value, 0), max);
  return (
    <Bar.Root
      aria-label={label}
      value={shown}
      max={max}
      className={cn('block h-2 w-full overflow-hidden rounded-full bg-(--accent-mid)', className)}
    >
      <Bar.Indicator
        className="block h-full rounded-full bg-(--vivid) transition-[width] duration-300 ease-(--ease)"
        style={{ width: `${(shown / max) * 100}%` }}
      />
    </Bar.Root>
  );
}

/** Küçük hava simgeleri: gün listesi, saatler ve Bugün’deki satır. Anlamı hep yanındaki yazı taşır. */
import type { Scene } from './forecast';

const cloud = 'M7 17h9.5a3.5 3.5 0 0 0 .4-7A5 5 0 0 0 7.4 9.2 4 4 0 0 0 7 17z';
const highCloud = 'M7 14h9.5a3.5 3.5 0 0 0 .4-7A5 5 0 0 0 7.4 6.2 4 4 0 0 0 7 14z';

const paths: Record<Scene, { day: string; night?: string }> = {
  clear: {
    day: 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M18.7 5.3l-1.4 1.4M6.7 17.3l-1.4 1.4',
    night: 'M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z',
  },
  partly: {
    day: 'M8 19h8.5a3 3 0 0 0 .3-6 4.4 4.4 0 0 0-8.4-.7A3.4 3.4 0 0 0 8 19zM5 11.5a4 4 0 0 1 6.5-4M8.5 2.5v1.5M2.5 8.5H4M4.2 4.2l1.1 1.1M12.8 4.2l-1.1 1.1',
    night:
      'M8 19h8.5a3 3 0 0 0 .3-6 4.4 4.4 0 0 0-8.4-.7A3.4 3.4 0 0 0 8 19zM12 7.5A4.5 4.5 0 0 1 9 3a5 5 0 0 0-4.5 8',
  },
  cloudy: { day: cloud },
  fog: { day: `${highCloud}M4 17.5h13M7 21h13` },
  rain: { day: `${highCloud}M8.5 17l-1 3.5M12.5 17l-1 3.5M16.5 17l-1 3.5` },
  snow: { day: `${highCloud}M8 18h.01M12 18h.01M16 18h.01M10 21.5h.01M14 21.5h.01` },
  thunder: { day: `${highCloud}M12.5 14l-2.5 4h3.5l-2 4` },
};

export function WeatherIcon({
  scene,
  night = false,
  size = 24,
}: {
  scene: Scene;
  night?: boolean;
  size?: number;
}) {
  const { day, night: dark = day } = paths[scene];
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={night ? dark : day} />
    </svg>
  );
}

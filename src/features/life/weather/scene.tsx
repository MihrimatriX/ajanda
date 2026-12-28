/**
 * Hareketli hava sahnesi. Yedi hava, gündüz ve gece; hepsi aynı tepelerin üstünde çizilir, değişen
 * gökyüzü ve yağıştır. Hareket yalnız CSS'tedir (scene.module.css), JavaScript kare kare çizmez.
 *
 * Süsdür, ekran okuyucuya görünmez; havanın adı yanında yazar. Kendiliğinden başlayan ve süren
 * hareket durdurulabilmelidir (WCAG 2.2.2), düğmesi bu yüzden var. “Hareketi azalt” açıksa sahne
 * baştan durur.
 */
import { useState } from 'react';
import { IconButton } from '@/ui/button';
import type { Scene } from './forecast';
import styles from './scene.module.css';

const WIDTH = 320;
const HEIGHT = 180;

/** Altın orana göre serpiştirme: rastgele görünür ama her çizimde aynı yerdedir. */
const scatter = (count: number, seed: number) =>
  Array.from({ length: count }, (_, i) => ({
    x: (((i + seed) * 0.618034) % 1) * (WIDTH + 40),
    y: ((i + 0.5) / count) * HEIGHT,
  }));

const drops = scatter(34, 0.2);
const nearFlakes = scatter(20, 0.4);
const farFlakes = scatter(26, 0.7);
const stars = scatter(18, 0.1).map(({ x, y }) => ({ x: x * 0.88, y: y * 0.55 }));

/** Aynı desen iki kez, üst üste durur; bir boy aşağı kayınca baştan başladığı belli olmaz. */
const copies = [0, 1] as const;

function Cloud({ x, y, size }: { x: number; y: number; size: number }) {
  return (
    <path
      transform={`translate(${x} ${y}) scale(${size})`}
      d="M14 40a14 14 0 0 1 1-28 20 20 0 0 1 37-5 16 16 0 0 1 23 13 10 10 0 0 1-2 20z"
    />
  );
}

function Rain() {
  return (
    <g className={styles.rain}>
      {copies.map((copy) =>
        drops.map(({ x, y }) => (
          <path
            key={`${copy}-${y}`}
            d={`M${x + copy * 24} ${y - copy * HEIGHT}l-1.7 12.5`}
            data-far={y % 3 < 1 || undefined}
          />
        )),
      )}
    </g>
  );
}

function Snow() {
  const layer = (flakes: typeof nearFlakes, radius: number) =>
    copies.map((copy) =>
      flakes.map(({ x, y }) => (
        <circle key={`${copy}-${y}`} cx={x - 20} cy={y - copy * HEIGHT} r={radius} />
      )),
    );
  return (
    <g className={styles.snow}>
      <g data-layer="far">{layer(farFlakes, 1.3)}</g>
      <g data-layer="near">{layer(nearFlakes, 2.3)}</g>
    </g>
  );
}

function Sky({ scene, night }: { scene: Scene; night: boolean }) {
  const open = scene === 'clear' || scene === 'partly';
  return (
    <>
      {night && open && (
        <g className={styles.stars}>
          {stars.map(({ x, y }, i) => (
            <circle key={y} cx={x} cy={y + 6} r={i % 3 === 0 ? 1.4 : 0.9} data-slow={i % 2 === 0} />
          ))}
        </g>
      )}
      {open &&
        (night ? (
          <path className={styles.moon} d="M248 30a26 26 0 1 0 22 42 22 22 0 0 1-22-42z" />
        ) : (
          <g className={styles.sun}>
            <circle cx="234" cy="58" r="22" />
            <g className={styles.rays}>
              {Array.from({ length: 12 }, (_, i) => (
                <path key={i} d="M234 26v-9" transform={`rotate(${i * 30} 234 58)`} />
              ))}
            </g>
          </g>
        ))}
    </>
  );
}

export function WeatherScene({ scene, night }: { scene: Scene; night: boolean }) {
  const [still, setStill] = useState(false);
  const wet = scene === 'rain' || scene === 'thunder';
  return (
    <div className={styles.frame}>
      <svg
        aria-hidden="true"
        className={styles.scene}
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        data-scene={scene}
        data-night={night || undefined}
        data-still={still || undefined}
      >
        <Sky scene={scene} night={night} />
        {scene !== 'clear' && scene !== 'fog' && (
          <g className={styles.clouds}>
            <g>
              <Cloud x={176} y={48} size={1.25} />
            </g>
            <g>
              {scene === 'partly' ? (
                <Cloud x={52} y={34} size={0.8} />
              ) : (
                <>
                  <Cloud x={42} y={24} size={1.5} />
                  <Cloud x={128} y={8} size={1.2} />
                </>
              )}
            </g>
          </g>
        )}
        {scene === 'thunder' && (
          <path className={styles.bolt} d="M222 92l-15 26h11l-7 24 22-32h-12l10-18z" />
        )}
        <path className={styles.back} d="M0 138q52-34 108-14t104-8 108 8v56H0z" />
        {wet && <Rain />}
        {scene === 'snow' && <Snow />}
        <path className={styles.front} d="M0 158q70-26 150-8t170-10v40H0z" />
        <g className={styles.trees}>
          <path d="M56 156v-10M56 124l10 24H46zM74 156v-8M74 132l8 18H66z" />
        </g>
        {scene === 'fog' && (
          <g className={styles.fog}>
            <path d="M-20 74h210M150 96h190M-10 118h250M120 140h230" />
          </g>
        )}
      </svg>
      <IconButton
        className={styles.toggle}
        size="s"
        icon={still ? 'play' : 'pause'}
        label={still ? 'Sahneyi oynat' : 'Sahneyi durdur'}
        onClick={() => setStill(!still)}
      />
    </div>
  );
}

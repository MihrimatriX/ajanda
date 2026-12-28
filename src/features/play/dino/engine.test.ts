import { describe, expect, it } from 'vitest';
import {
  advance,
  DINO,
  kinds,
  newWorld,
  press,
  release,
  scoreOf,
  speedOf,
  START_SPEED,
  STEP,
  step,
  TOP_SPEED,
  type Kind,
  type World,
} from './engine';

/** Tohumlu sayı üreteci: aynı tohum aynı yolu kurar. */
const seeded = (seed: number) => {
  let state = seed;
  return (max: number) => {
    state = (state * 1_103_515_245 + 12_345) % 2_147_483_648;
    return Math.floor((state / 2_147_483_648) * max);
  };
};

const run = (world: World, seconds: number, int = seeded(1)): World => {
  let next = world;
  for (let i = 0; i < Math.round(seconds / STEP); i += 1) next = step(next, int);
  return next;
};
const peak = (held: number): number => {
  let world: World = { ...press(newWorld()), gap: Infinity };
  let highest = 0;
  for (let i = 0; i < 120; i += 1) {
    if (i * STEP >= held) world = release(world);
    world = step(world);
    highest = Math.max(highest, world.y);
  }
  return highest;
};

describe('Koşu motoru', () => {
  it('kısa basış alçak, uzun basış yüksek zıplatır; en kısası bile taşı aşar', () => {
    expect(peak(0)).toBeGreaterThan(kinds.stone.height + 8);
    expect(peak(0.1)).toBeGreaterThan(peak(0));
    expect(peak(1)).toBeGreaterThan(peak(0.1) + 15);
  });

  it('yere değmeden az önce basılan tuş inince zıplatır, çok önce basılan zıplatmaz', () => {
    const falling: World = { ...newWorld(), y: 20, velocity: -300, gap: Infinity };
    expect(run(press(falling), 0.1).velocity).toBeGreaterThan(0);
    const high: World = { ...falling, y: 90, velocity: 0 };
    expect(run(press(high), 0.5)).toMatchObject({ y: 0, velocity: 0 });
  });

  it('havada ikinci kez zıplanmaz', () => {
    const rising = run({ ...press(newWorld()), gap: Infinity }, 0.15);
    expect(run(press(rising), 0.3).y).toBeCloseTo(run(rising, 0.3).y);
  });

  it('60 ve 144 Hz ekranda aynı sonuç çıkar, takılan kare oyunu atlatmaz', () => {
    const play = (rate: number) => {
      const int = seeded(7);
      let world = press(newWorld());
      for (let i = 0; i < rate * 2; i += 1) world = advance(world, 1 / rate, int);
      return world;
    };
    expect(Math.abs(play(60).distance - play(144).distance)).toBeLessThan(5);
    expect(advance(newWorld(), 5).time).toBeLessThan(0.11);
  });

  it('hız artar ama bir yerde durur; puan yoldan gelir', () => {
    expect(speedOf(newWorld())).toBe(START_SPEED);
    expect(speedOf({ ...newWorld(), time: 500 })).toBe(TOP_SPEED);
    expect(scoreOf({ ...newWorld(), distance: 199 })).toBe(9);
  });

  it('zıplanmazsa çarpılır ve oyun orada durur', () => {
    let world = newWorld();
    const int = seeded(3);
    for (let i = 0; i < 600; i += 1) world = advance(world, 1 / 60, int);
    expect(world.crashed).not.toBeNull();
    expect(world.time).toBeLessThan(4);
  });

  it('her engel her hızda rahatça aşılır: basmak için en az 0,15 saniyelik aralık vardır', () => {
    for (const kind of Object.keys(kinds) as Kind[]) {
      for (const time of [0, 25, 100]) {
        let window = 0;
        for (let early = 0; early < 0.6; early += STEP) {
          const start: World = { ...newWorld(), time, gap: Infinity };
          const x = DINO.x + DINO.width + speedOf(start) * early;
          let world = press({ ...start, obstacles: [{ id: 1, kind, x }] });
          while (world.obstacles.length > 0 && !world.crashed) world = step(world);
          if (!world.crashed) window += STEP;
        }
        expect(window, `${kind}, ${time}. saniye`).toBeGreaterThan(0.15);
      }
    }
  });

  it('basit bir oyuncu altmış farklı yolda bir buçuk dakika boyunca hiç çarpmaz', () => {
    for (let seed = 1; seed <= 60; seed += 1) {
      const int = seeded(seed);
      let world = newWorld();
      while (world.time < 90 && !world.crashed) {
        const front = DINO.x + DINO.width;
        const next = world.obstacles.find(({ x }) => x > front);
        // Yalnız önündeki engele bakar, saniyenin onda biri kala basar ve basılı tutar.
        if (world.y === 0 && next && next.x - front < speedOf(world) * 0.11) world = press(world);
        world = step(world, int);
      }
      expect(world.crashed, `tohum ${seed}`).toBeNull();
      expect(new Set(world.obstacles.map(({ id }) => id)).size).toBe(world.obstacles.length);
    }
  });
});

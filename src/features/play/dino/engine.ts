/**
 * Koşunun kuralları: zıplama, engeller, çarpışma, puan. Çizim bilmez, saat okumaz.
 *
 * Fizik sabit adımla ilerler (`STEP`); ekran 60 ya da 144 Hz olsun, aynı basış aynı zıplamadır. Yavaş mod
 * hızı değil zamanı yavaşlatır: engellerin aralığı ve aşılabilirliği iki modda da aynı kalır.
 *
 * Uzunluklar tuvalin kendi birimindedir (yükseklik 200, draw.ts); `y` yerden yukarıya artar.
 */
import { randomInt } from '@/lib/random';

type Int = (max: number) => number;

/** Saniye. */
export const STEP = 1 / 120;
/** Takılan bir kareden sonra oyun bu kadardan fazlasını atlamaz. */
const LONGEST_FRAME = 0.1;

/** Dinozorun çarpışma kutusu. Çizimden dardır: kuyruğu değen yanmaz. */
export const DINO = { x: 52, width: 26 } as const;

const GRAVITY = 2000;
const JUMP = 620;
/** Tuş erken bırakılınca yükselme hızı buna iner; kısa basış alçak zıplatır. */
const CUT = 250;
/** En kısa basış bile bu yüksekliğe çıkar, en alçak engeli aşar. */
const SHORTEST_HOP = 20;
/** Yere değmeden bu kadar önce basılan tuş boşa gitmez. */
const BUFFER = 0.12;
/** Tam zıplamanın havada geçen süresi. */
const AIR_TIME = (2 * JUMP) / GRAVITY;

export const START_SPEED = 230;
export const TOP_SPEED = 480;
const ACCELERATION = 5;
/** Engel, en geniş görünümün de dışında doğar. */
const SPAWN_X = 700;

/** `from`: kaçıncı saniyeden sonra çıkar. Kolaydan zora sıralıdır. */
export const kinds = {
  stone: { width: 22, height: 15, from: 0 },
  bush: { width: 32, height: 24, from: 0 },
  log: { width: 56, height: 18, from: 8 },
  stump: { width: 26, height: 32, from: 14 },
  mound: { width: 28, height: 42, from: 24 },
} as const;
export type Kind = keyof typeof kinds;
const kindNames = Object.keys(kinds) as Kind[];

export interface Obstacle {
  id: number;
  kind: Kind;
  /** Sol kenarı. */
  x: number;
}

export interface World {
  time: number;
  distance: number;
  /** Ayakların yerden yüksekliği; yerdeyken 0. */
  y: number;
  velocity: number;
  held: boolean;
  /** Basılmış ama daha kullanılmamış zıplamanın kalan ömrü. */
  buffer: number;
  obstacles: readonly Obstacle[];
  spawned: number;
  /** Sonraki engele kalan yol. */
  gap: number;
  /** Bir adıma yetmeyip sonraki kareye kalan süre. */
  debt: number;
  crashed: Kind | null;
}

export const newWorld = (): World => ({
  time: 0,
  distance: 0,
  y: 0,
  velocity: 0,
  held: false,
  buffer: 0,
  obstacles: [],
  spawned: 0,
  gap: 0,
  debt: 0,
  crashed: null,
});

export const speedOf = ({ time }: World): number =>
  Math.min(TOP_SPEED, START_SPEED + time * ACCELERATION);
export const scoreOf = ({ distance }: World): number => Math.floor(distance / 20);

export const press = (world: World): World => ({ ...world, held: true, buffer: BUFFER });
export const release = (world: World): World => ({ ...world, held: false });

export const hits = (y: number, { kind, x }: Obstacle): boolean =>
  x < DINO.x + DINO.width && x + kinds[kind].width > DINO.x && y < kinds[kind].height;

/**
 * İki engelin arası: tam bir zıplama, üstüne nefes payı, üstüne şans. Yol hızla birlikte uzadığı için
 * sonraki engel hiçbir hızda dinozor havadayken gelmez.
 */
const gapAfter = (kind: Kind, speed: number, int: Int): number =>
  kinds[kind].width + speed * (AIR_TIME + 0.3 + int(100) / 110);

/** Tek sabit adım. */
export function step(world: World, int: Int = randomInt): World {
  const speed = speedOf(world);
  const moved = speed * STEP;
  let { y, velocity, buffer, gap, spawned } = world;

  buffer = Math.max(0, buffer - STEP);
  if (y === 0 && buffer > 0) {
    velocity = JUMP;
    buffer = 0;
  }
  if (y > 0 || velocity > 0) {
    if (!world.held && velocity > CUT && y > SHORTEST_HOP) velocity = CUT;
    velocity -= GRAVITY * STEP;
    y += velocity * STEP;
    if (y <= 0) {
      y = 0;
      velocity = 0;
    }
  }

  const obstacles = world.obstacles
    .map((obstacle) => ({ ...obstacle, x: obstacle.x - moved }))
    .filter(({ kind, x }) => x + kinds[kind].width > -60);
  gap -= moved;
  if (gap <= 0) {
    const known = kindNames.filter((name) => kinds[name].from <= world.time);
    const kind = known[int(known.length)] ?? 'stone';
    spawned += 1;
    obstacles.push({ id: spawned, kind, x: SPAWN_X });
    gap = gapAfter(kind, speed, int);
  }

  return {
    ...world,
    time: world.time + STEP,
    distance: world.distance + moved,
    y,
    velocity,
    buffer,
    obstacles,
    spawned,
    gap,
    crashed: obstacles.find((obstacle) => hits(y, obstacle))?.kind ?? null,
  };
}

/** Bir ekran karesi kadar ilerletir; çarpınca durur. */
export function advance(world: World, seconds: number, int: Int = randomInt): World {
  let next = world;
  let debt = world.debt + Math.min(seconds, LONGEST_FRAME);
  while (debt >= STEP && !next.crashed) {
    next = step(next, int);
    debt -= STEP;
  }
  return { ...next, debt };
}

/**
 * Koşunun tuvale çizimi. Resim dosyası yoktur, hepsi yoldur: mürekkeple çizilmiş engeller ve kapak
 * rengi atkısı olan, uzun boyunlu bir otobur. Baskının iki rengi buradaki iki renktir.
 *
 * Çizim yalnız oyunun durumuna bakar; adım atan bacak bile gidilen yoldan hesaplanır, kendi saati yoktur.
 */
import { DINO, kinds, type Kind, type World } from './engine';

/** Tuvalin kendi birimindeki yüksekliği; genişlik, tuvalin en boy oranından çıkar. */
export const HEIGHT = 200;
const GROUND = 166;

export interface Colors {
  ink: string;
  soft: string;
  line: string;
  paper: string;
  accent: string;
}

type Context = CanvasRenderingContext2D;

const names = {
  ink: '--ink',
  soft: '--ink-soft',
  line: '--line-strong',
  paper: '--paper',
  accent: '--accent',
} satisfies Record<keyof Colors, string>;

/**
 * Renkler tokens.css'ten okunur. Değişkenin kendisi `light-dark(…)` metnidir, tuval onu anlamaz;
 * tuvalin `color`ına yazılıp hesaplanmış hâli geri okunur.
 */
export function readColors(canvas: HTMLCanvasElement): Colors {
  const read = (name: string) => {
    canvas.style.color = `var(${name})`;
    return getComputedStyle(canvas).color;
  };
  const colors = {
    ink: read(names.ink),
    soft: read(names.soft),
    line: read(names.line),
    paper: read(names.paper),
    accent: read(names.accent),
  };
  canvas.style.color = '';
  return colors;
}

function line(context: Context, points: readonly (readonly [number, number])[]) {
  context.beginPath();
  for (const [x, y] of points) context.lineTo(x, y);
  context.stroke();
}

/** Bacak: kalçadan yere iki parça; `swing` -1 geride, 1 önde. `lift` ayağı kaldırır. */
function leg(context: Context, hip: number, swing: number, lift: number) {
  line(context, [
    [hip, -16],
    [hip + swing * 4 + lift * 2, -8 - lift * 2],
    [hip + swing * 7, -3.5 - lift * 5],
    [hip + swing * 7 + 2, -3.5 - lift * 5],
  ]);
}

function dinosaur(context: Context, world: World, { ink, soft, paper, accent }: Colors) {
  const airborne = world.y > 0;
  const stride = world.distance / 17;
  const bob = airborne || world.distance === 0 ? 0 : Math.abs(Math.sin(stride)) * 1.5;

  context.save();
  // Çizimin sıfırı ayakların altı ve gövdenin ortasıdır.
  context.translate(DINO.x + DINO.width / 2, GROUND - world.y);
  context.lineCap = 'round';
  context.lineJoin = 'round';

  // Arkadaki bacaklar soluk; öndekilerle ters adımda.
  context.lineWidth = 7;
  const legs = [
    [-13, 0],
    [10, Math.PI],
  ] as const;
  for (const [far, shift] of [
    [true, Math.PI],
    [false, 0],
  ] as const) {
    context.strokeStyle = far ? soft : ink;
    for (const [hip, phase] of legs) {
      const angle = stride + phase + shift;
      const swing = airborne ? (hip < 0 ? -0.8 : 0.6) : world.distance === 0 ? 0 : Math.sin(angle);
      const lift = airborne ? 0.8 : world.distance === 0 ? 0 : Math.max(0, Math.cos(angle));
      leg(context, hip + (far ? 3 : 0), swing, lift);
    }
  }

  context.translate(0, -bob);
  context.fillStyle = ink;
  context.strokeStyle = ink;

  // Kuyruk, gövde, boyun ve baş tek dolu biçim: sırttan kuyruğa, karından boyna.
  context.beginPath();
  context.moveTo(-50, -17);
  context.bezierCurveTo(-39, -13, -32, -23, -24, -30);
  context.bezierCurveTo(-15, -38, 0, -39, 9, -34);
  context.bezierCurveTo(15, -37, 16, -47, 18, -57);
  context.bezierCurveTo(19, -65, 25, -70, 32, -69);
  context.bezierCurveTo(39, -68, 44, -64, 43, -61);
  context.bezierCurveTo(42, -58, 36, -58, 32, -58);
  context.bezierCurveTo(27, -58, 27, -53, 26.5, -47);
  context.bezierCurveTo(26, -34, 25, -23, 17, -17);
  context.bezierCurveTo(8, -11, -11, -11, -19, -14);
  context.bezierCurveTo(-29, -18, -38, -9, -50, -17);
  context.closePath();
  context.fill();

  // Göz; çarpınca kapanır.
  context.strokeStyle = paper;
  context.fillStyle = paper;
  context.lineWidth = 1.6;
  if (world.crashed) {
    line(context, [
      [29, -65],
      [33.5, -63],
    ]);
  } else {
    context.beginPath();
    context.arc(31.5, -63.8, 1.7, 0, Math.PI * 2);
    context.fill();
  }

  // Atkı: boyunda bir halka, arkaya uçan iki uç. Yerde yolla, havada hızla savrulur.
  const wind = world.crashed ? 0 : airborne ? -world.velocity / 60 : Math.sin(stride / 2) * 3;
  const droop = world.crashed || world.distance === 0 ? 9 : 0;
  const wrap = [
    [17, -48],
    [28, -45],
  ] as const;
  // Önce kâğıt renginde kalın, sonra bölümün renginde ince: atkı koyu gövdeden ayrılsın.
  for (const [color, extra] of [
    [paper, 3.5],
    [accent, 0],
  ] as const) {
    context.strokeStyle = color;
    context.lineWidth = 5 + extra;
    for (const spread of [-3, 3]) {
      context.beginPath();
      context.moveTo(17, -48);
      context.quadraticCurveTo(
        7,
        -54 + spread + wind + droop,
        -8 + droop * 1.4,
        -50 + spread * 1.6 - wind + droop * 1.7,
      );
      context.stroke();
    }
    context.lineWidth = 6.5 + extra;
    line(context, wrap);
  }
  context.restore();
}

/** Engel, sol alt köşesi sıfırda çizilir. */
const shapes: Record<Kind, (context: Context, width: number, height: number) => void> = {
  stone(context, w, h) {
    context.beginPath();
    context.moveTo(0, 0);
    context.lineTo(3, -h * 0.65);
    context.lineTo(w * 0.42, -h);
    context.lineTo(w * 0.8, -h * 0.8);
    context.lineTo(w, 0);
    context.closePath();
    context.fill();
    context.stroke();
    line(context, [
      [w * 0.42, -h],
      [w * 0.5, -h * 0.5],
      [w * 0.36, -h * 0.25],
    ]);
  },
  bush(context, w, h) {
    context.beginPath();
    context.moveTo(2, 0);
    context.bezierCurveTo(-5, -h * 0.5, w * 0.12, -h * 0.75, w * 0.26, -h * 0.66);
    context.bezierCurveTo(w * 0.3, -h * 1.12, w * 0.7, -h * 1.12, w * 0.74, -h * 0.66);
    context.bezierCurveTo(w * 0.9, -h * 0.75, w + 5, -h * 0.5, w - 2, 0);
    context.closePath();
    context.fill();
    context.stroke();
    for (const [x, y] of [
      [0.3, 0.35],
      [0.52, 0.62],
      [0.7, 0.3],
    ] as const)
      line(context, [
        [w * x - 3, -h * y + 2],
        [w * x, -h * y - 1],
        [w * x + 3, -h * y + 2],
      ]);
  },
  log(context, w, h) {
    const r = h / 2;
    context.beginPath();
    context.moveTo(5, -h);
    context.lineTo(w - 5, -h);
    context.ellipse(w - 5, -r, 5, r, 0, -Math.PI / 2, Math.PI / 2);
    context.lineTo(5, 0);
    context.ellipse(5, -r, 5, r, 0, Math.PI / 2, Math.PI * 1.5);
    context.closePath();
    context.fill();
    context.stroke();
    context.beginPath();
    context.ellipse(5, -r, 5, r, 0, 0, Math.PI * 2);
    context.moveTo(6.5, -r);
    context.ellipse(5, -r, 1.5, r * 0.4, 0, 0, Math.PI * 2);
    context.stroke();
    line(context, [
      [18, -h * 0.68],
      [34, -h * 0.68],
    ]);
    line(context, [
      [26, -h * 0.3],
      [44, -h * 0.3],
    ]);
  },
  stump(context, w, h) {
    context.beginPath();
    context.moveTo(-2, 0);
    context.quadraticCurveTo(4, -6, 3, -h + 4);
    context.lineTo(w - 3, -h + 4);
    context.quadraticCurveTo(w - 4, -6, w + 2, 0);
    context.closePath();
    context.fill();
    context.stroke();
    context.beginPath();
    context.ellipse(w / 2, -h + 4, w / 2 - 3, 4, 0, 0, Math.PI * 2);
    context.fill();
    context.stroke();
    line(context, [
      [w * 0.35, -h * 0.6],
      [w * 0.33, -h * 0.25],
    ]);
    line(context, [
      [w * 0.62, -h * 0.68],
      [w * 0.64, -h * 0.4],
    ]);
  },
  mound(context, w, h) {
    context.beginPath();
    context.moveTo(-3, 0);
    context.bezierCurveTo(4, -h * 0.3, 2, -h * 0.62, w * 0.3, -h * 0.68);
    context.bezierCurveTo(w * 0.32, -h * 0.95, w * 0.42, -h, w * 0.52, -h);
    context.bezierCurveTo(w * 0.66, -h, w * 0.72, -h * 0.8, w * 0.7, -h * 0.55);
    context.bezierCurveTo(w * 0.95, -h * 0.45, w - 2, -h * 0.2, w + 3, 0);
    context.closePath();
    context.fill();
    context.stroke();
    for (const [x, y] of [
      [0.5, 0.74],
      [0.36, 0.4],
      [0.66, 0.24],
    ] as const) {
      context.beginPath();
      context.arc(w * x, -h * y, 1.6, 0, Math.PI * 2);
      context.stroke();
    }
  },
};

/** Uzaktaki tepeler ve bulutlar; yoldan yavaş kayar. */
function background(context: Context, width: number, distance: number) {
  const hills = distance * 0.12;
  context.beginPath();
  for (let x = 0; x <= width + 6; x += 6) {
    const at = x + hills;
    context.lineTo(x, GROUND - 30 - Math.sin(at / 71) * 11 - Math.sin(at / 31) * 4);
  }
  context.stroke();
  const every = 260;
  const clouds = distance * 0.2;
  for (let i = Math.floor(clouds / every); i * every - clouds < width; i += 1) {
    const x = i * every - clouds + 90;
    // Yükseklik sıradan hesaplanır; bulut ekrandan geçerken yeri değişmez.
    const y = 26 + ((i * 37) % 30);
    line(context, [
      [x, y],
      [x + 34, y],
    ]);
    line(context, [
      [x + 12, y - 6],
      [x + 26, y - 6],
    ]);
  }
}

export function draw(
  context: Context,
  world: World,
  { width, colors, calm }: { width: number; colors: Colors; calm: boolean },
): void {
  context.clearRect(0, 0, width, HEIGHT);
  context.lineCap = 'round';
  context.lineJoin = 'round';
  context.strokeStyle = colors.line;
  context.lineWidth = 1;
  if (!calm) background(context, width, world.distance);

  // Yer: tek çizgi ve altında yolla kayan kısa çentikler.
  context.lineWidth = 2;
  context.strokeStyle = colors.ink;
  line(context, [
    [0, GROUND],
    [width, GROUND],
  ]);
  context.strokeStyle = colors.line;
  const every = 47;
  for (let i = Math.floor(world.distance / every); i * every - world.distance < width; i += 1) {
    const x = i * every - world.distance;
    const y = GROUND + 9 + ((i * 7) % 3) * 6;
    line(context, [
      [x, y],
      [x + 5 + ((i * 5) % 4) * 3, y],
    ]);
  }

  context.strokeStyle = colors.ink;
  context.fillStyle = colors.paper;
  for (const { kind, x } of world.obstacles) {
    if (x > width + 10) continue;
    context.save();
    context.translate(x, GROUND);
    shapes[kind](context, kinds[kind].width, kinds[kind].height);
    context.restore();
  }
  dinosaur(context, world, colors);
}

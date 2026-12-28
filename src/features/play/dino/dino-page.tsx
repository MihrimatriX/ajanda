/**
 * `/mola/kosu`: tek tuşluk koşu oyunu. Oyunun durumu saniyede yüz yirmi kez değişir ve React'e hiç
 * girmez, bir `ref`te durur; React yalnız aşamayı ve puanı bilir.
 *
 * Tuvalin altındaki tek düğme hep aynı yerdedir ve yalnız adı değişir (Başla, Duraklat, Sürdür, Yeniden
 * koş): odak hiç kaybolmaz, sıradaki iş hep oradadır.
 */
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { GamePage, Keys, Score } from '@/features/play/game-page';
import { formatNumber } from '@/lib/numbers';
import { Button } from '@/ui/button';
import { Checkbox } from '@/ui/field';
import { addPlay, useStats } from '../plays';
import { useSound } from '../use-sound';
import { advance, newWorld, press, release, scoreOf, type Kind } from './engine';
import { createStage, type Stage } from './stage';
import styles from './dino-page.module.css';

type Phase = 'ready' | 'running' | 'paused' | 'over';

const SLOW = 'Yavaş mod';
/** Yavaş modda zamanın akışı. */
const SLOW_RATE = 0.65;
/** Çarptıktan sonra bu kadar süre yeniden başlamaz: zıplamak için basılan tuş yeni oyun açmasın. */
const REST_MS = 500;

const buttons = {
  ready: { label: 'Başla', icon: 'play' },
  running: { label: 'Duraklat', icon: 'pause' },
  paused: { label: 'Sürdür', icon: 'play' },
  over: { label: 'Yeniden koş', icon: 'reset' },
} as const;

const crashes: Record<Kind, string> = {
  stone: 'Taşa takıldın.',
  bush: 'Çalıya daldın.',
  log: 'Kütüğe takıldın.',
  stump: 'Ağaç köküne çarptın.',
  mound: 'Termit yuvasına çarptın.',
};

export function DinoPage() {
  const { best, last } = useStats('dino');
  const sound = useSound();
  const [phase, setPhase] = useState<Phase>('ready');
  const [score, setScore] = useState(0);
  const [ending, setEnding] = useState('');
  // Son oyundaki seçim sürer; ayrıca saklanan bir ayar yoktur.
  const [slow, setSlow] = useState(last?.detail === SLOW);

  const canvas = useRef<HTMLCanvasElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const stage = useRef<Stage | null>(null);
  const world = useRef(newWorld());
  const endedAt = useRef(-Infinity);
  /** Son dokunuş zıplatmak için miydi. */
  const tapped = useRef(false);

  useEffect(() => {
    if (!canvas.current) return undefined;
    const current = createStage(canvas.current);
    stage.current = current;
    const repaint = () => {
      current.refresh();
      current.paint(world.current);
    };
    repaint();
    const sizes = new ResizeObserver(repaint);
    sizes.observe(canvas.current);
    const dark = window.matchMedia('(prefers-color-scheme: dark)');
    dark.addEventListener('change', repaint);
    // Tema ve kapak rengi belgenin kökünde durur; başka sekmeden de değişebilir.
    const theme = new MutationObserver(repaint);
    theme.observe(document.documentElement, { attributeFilter: ['data-theme', 'style'] });
    return () => {
      sizes.disconnect();
      theme.disconnect();
      dark.removeEventListener('change', repaint);
    };
  }, []);

  /** Bir ekran karesi. Oyun bitince `false` döner ve döngü bir daha kurulmaz. */
  const frame = useEffectEvent((seconds: number): boolean => {
    world.current = advance(world.current, slow ? seconds * SLOW_RATE : seconds);
    stage.current?.paint(world.current);
    const points = scoreOf(world.current);
    setScore(points);
    const { crashed } = world.current;
    if (!crashed) return true;

    const record = best !== null && points > best;
    endedAt.current = performance.now();
    setPhase('over');
    setEnding(
      `${crashes[crashed]} ${formatNumber(points)} puan${record ? ', yeni en iyi sonucun' : ''}.`,
    );
    sound(record ? 'win' : 'loss');
    void addPlay('dino', { score: points, detail: slow ? SLOW : '' });
    return false;
  });

  useEffect(() => {
    if (phase !== 'running') return undefined;
    let before: number | null = null;
    const tick = (now: number) => {
      const seconds = before === null ? 0 : (now - before) / 1000;
      before = now;
      if (frame(seconds)) id = requestAnimationFrame(tick);
    };
    let id = requestAnimationFrame(tick);
    const onHide = () => {
      if (document.hidden) setPhase('paused');
    };
    document.addEventListener('visibilitychange', onHide);
    return () => {
      cancelAnimationFrame(id);
      document.removeEventListener('visibilitychange', onHide);
    };
  }, [phase]);

  const jump = () => {
    if (world.current.y === 0) sound('move');
    world.current = press(world.current);
  };
  const letGo = () => {
    world.current = release(world.current);
  };

  const act = () => {
    // Tuval dokunularak da başlar; odak orada kalmaz, boşluk tuşu sayfayı kaydırmasın.
    button.current?.focus({ preventScroll: true });
    if (phase === 'running') {
      setPhase('paused');
      return;
    }
    if (phase === 'over' && performance.now() - endedAt.current < REST_MS) return;
    if (phase !== 'paused') {
      world.current = newWorld();
      setScore(0);
    }
    letGo();
    setPhase('running');
  };

  const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.target instanceof Element && event.target.closest('input, textarea, select, dialog'))
      return;
    if (event.key === 'p' || event.key === 'P') {
      if (!event.repeat) act();
    } else if (phase === 'running' && (event.key === ' ' || event.key === 'ArrowUp')) {
      // Sayfa kaymasın, odaktaki “Duraklat” da basılmış sayılmasın.
      event.preventDefault();
      if (!event.repeat) jump();
    }
  });
  const onKeyUp = useEffectEvent((event: KeyboardEvent) => {
    if (event.key !== ' ' && event.key !== 'ArrowUp') return;
    // Firefox düğmeye tuş bırakılınca basar; keydown'ı durdurmak orada yetmez.
    if (phase === 'running') event.preventDefault();
    letGo();
  });
  const playing = phase === 'running' || phase === 'paused';
  useEffect(() => {
    if (!playing) return undefined;
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('keyup', onKeyUp);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('keyup', onKeyUp);
    };
  }, [playing]);

  const status: Record<Phase, string> = {
    ready: 'Boşluk tuşuyla ya da resme dokunarak zıpla. Basılı tutarsan daha yükseğe çıkarsın.',
    running: 'Koşuyorsun.',
    paused: 'Duraklatıldı.',
    over: ending,
  };
  const { label, icon } = buttons[phase];

  return (
    <GamePage
      title="Dinozor koşusu"
      sound
      help={
        <>
          <p>
            Önüne taş, çalı, kütük, ağaç kökü ve termit yuvası çıkar. Kısa basış alçak, uzun basış
            yüksek zıplatır. Koştukça hızlanırsın. Başka sekmeye geçince oyun kendiliğinden durur.
          </p>
          <Keys
            items={[
              ['Boşluk ya da ↑', 'Zıplar'],
              ['P', 'Duraklatır, sürdürür'],
            ]}
          />
        </>
      }
    >
      <div className={styles.page}>
        <p className={styles.points}>
          <span className="numeral">{formatNumber(score)}</span> puan
        </p>
        {/* Dokunma, düğmenin ve tuşların yaptığını resmin üstünden de yaptırır; ayrı bir iş değildir. */}
        {/* oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions */}
        <div
          className={styles.stage}
          data-running={phase === 'running' || undefined}
          // Zıplama basınca, başlama bırakınca: resmin üstünden sayfayı kaydıran parmak oyunu açmasın.
          onPointerDown={(event) => {
            tapped.current = phase === 'running';
            if (tapped.current && event.isPrimary && event.button === 0) jump();
          }}
          onClick={() => {
            if (!tapped.current) act();
          }}
          // Tarayıcı basılan yere odak verip düğmeninkini almasın.
          onMouseDown={(event) => event.preventDefault()}
          onPointerUp={letGo}
          onPointerCancel={letGo}
          onPointerLeave={letGo}
        >
          <canvas
            ref={canvas}
            role="img"
            aria-label="Atkılı, uzun boyunlu bir dinozor düz bir yolda koşuyor; önüne engeller çıkıyor."
          />
        </div>
        <p role="status" className={styles.status} data-over={phase === 'over' || undefined}>
          {status[phase]}
        </p>
        <div className="row">
          <Button
            ref={button}
            icon={icon}
            variant={phase === 'running' ? 'plain' : 'primary'}
            onClick={act}
          >
            {label}
          </Button>
          <Checkbox
            label={SLOW}
            checked={slow}
            disabled={playing}
            onChange={(event) => setSlow(event.target.checked)}
          />
        </div>
        <Score game="dino" kind="score" />
      </div>
    </GamePage>
  );
}

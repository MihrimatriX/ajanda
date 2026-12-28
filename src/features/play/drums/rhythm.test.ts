import { describe, expect, it } from 'vitest';
import {
  isEmpty,
  LOOKAHEAD,
  moveCell,
  plan,
  presetOf,
  presets,
  reached,
  rowOf,
  STEPS,
  stepSeconds,
  toggleStep,
  voices,
  type Beat,
} from './rhythm';

const blank = { bpm: 120, steps: {} };

describe('kalıp', () => {
  it('kayıtta olmayan ya da kısa kalmış satır on altı adıma tamamlanır', () => {
    expect(rowOf({}, 'kick')).toEqual(Array.from({ length: STEPS }, () => false));
    expect(rowOf({ kick: [true] }, 'kick')).toHaveLength(STEPS);
    expect(rowOf({ kick: [true] }, 'kick')[0]).toBe(true);
  });

  it('adım açılır, yeniden basınca kapanır; öbür sesler değişmez', () => {
    const on = toggleStep(blank, 'snare', 4);
    expect(rowOf(on.steps, 'snare').indexOf(true)).toBe(4);
    expect(isEmpty(on.steps)).toBe(false);
    expect(rowOf(on.steps, 'kick')).not.toContain(true);
    expect(isEmpty(toggleStep(on, 'snare', 4).steps)).toBe(true);
    expect(blank.steps).toEqual({});
  });

  it('hazır ritimler dolu, on altı adımlık ve birbirinden farklıdır', () => {
    for (const preset of presets) {
      expect(isEmpty(preset.steps)).toBe(false);
      for (const [voice, steps] of Object.entries(preset.steps)) {
        expect(voices.map(({ id }) => id as string)).toContain(voice);
        expect(steps).toHaveLength(STEPS);
      }
      expect(presetOf(preset.steps)?.name).toBe(preset.name);
    }
    expect(presetOf({})).toBeUndefined();
    expect(presetOf(toggleStep(presets[0]!, 'crash', 0).steps)).toBeUndefined();
  });
});

describe('zamanlama', () => {
  it('120 vuruşta bir adım saniyenin sekizde biridir', () => {
    expect(stepSeconds(120)).toBe(0.125);
  });

  it('zamanlayıcı düzensiz çalışsa da her adım bir kez ve tam yerinde planlanır', () => {
    let next: Beat = { step: 0, time: 1 };
    const all: Beat[] = [];
    // 25 milisaniyelik zamanlayıcının gerçekte yaptığı gibi: kimi zaman geç, kimi zaman sık.
    const gaps = [0.025, 0.04, 0.003, 0.09, 0.025];
    for (let now = 1, i = 0; now < 5; now += gaps[i % gaps.length]!, i += 1) {
      const result = plan(next, now, 120);
      all.push(...result.due);
      next = result.next;
    }
    expect(all.length).toBeGreaterThan(32);
    all.forEach(({ step, time }, i) => {
      expect(step).toBe(i % STEPS);
      expect(time).toBeCloseTo(1 + i * 0.125, 6);
    });
  });

  it('yalnız payın içindekiler planlanır', () => {
    const { due, next } = plan({ step: 15, time: 10 }, 10, 120);
    expect(due).toEqual([{ step: 15, time: 10 }]);
    expect(next.step).toBe(0);
    expect(next.time).toBeGreaterThanOrEqual(10 + LOOKAHEAD);
  });

  it('uzun takılmada kaçan adımlar üst üste çalınmaz, ritim kaymaz', () => {
    const { due } = plan({ step: 0, time: 0 }, 1.01, 120);
    expect(due).toEqual([{ step: 9, time: 1.125 }]);
  });

  it('tempo değişince sonraki adımlar yeni aralıkla gelir', () => {
    const { next } = plan({ step: 0, time: 0 }, 0, 60);
    expect(next.time).toBe(0.25);
  });

  it('işaret, sesi duyulan son adımdadır', () => {
    const queue = [
      { step: 3, time: 1 },
      { step: 4, time: 1.1 },
      { step: 5, time: 1.2 },
    ];
    expect(reached(queue, 0.9)).toEqual({ step: null, rest: queue });
    expect(reached(queue, 1.15)).toEqual({ step: 4, rest: [{ step: 5, time: 1.2 }] });
  });
});

describe('ok tuşları', () => {
  it('ızgarada gezer, kenardan taşmaz', () => {
    expect(moveCell({ voice: 0, step: 0 }, 'ArrowRight')).toEqual({ voice: 0, step: 1 });
    expect(moveCell({ voice: 0, step: 0 }, 'ArrowDown')).toEqual({ voice: 1, step: 0 });
    expect(moveCell({ voice: 0, step: 0 }, 'ArrowLeft')).toEqual({ voice: 0, step: 0 });
    expect(moveCell({ voice: 7, step: 15 }, 'ArrowDown')).toEqual({ voice: 7, step: 15 });
    expect(moveCell({ voice: 2, step: 7 }, 'End')).toEqual({ voice: 2, step: 15 });
    expect(moveCell({ voice: 2, step: 7 }, 'a')).toBeNull();
  });
});

import { describe, expect, it } from 'vitest';
import { createRng } from '../../core/random.js';
import {
  MODE,
  TASK,
  VERDICT,
  buildPlan,
  buildTasks,
  checkAnswer,
  generateProblem,
  inputRange,
  isValidRemainder,
  vesselSpec,
} from './engine.js';
import { formatEquation } from './format.js';

/** Проходить усі кроки правильними відповідями й повертає зібрану частку. */
function solve(plan) {
  const tasks = buildTasks(plan);
  let quotientDigits = '';
  let rest = 0;
  for (const t of tasks) {
    const res = checkAnswer(t, t.answer, plan);
    expect(res.verdict).toBe(VERDICT.EXACT);
    if (t.type === TASK.QUOTIENT) quotientDigits += String(t.answer);
    if (t.type === TASK.REST) rest = t.answer;
  }
  return { quotient: Number(quotientDigits), rest, tasks };
}

describe('buildPlan', () => {
  it('розкладає 744 : 6 = 124', () => {
    const plan = buildPlan(744, 6);
    expect(plan.blocks.map((b) => [b.part, b.q, b.product, b.remainder, b.nextPart])).toEqual([
      [7, 1, 6, 1, 14],
      [14, 2, 12, 2, 24],
      [24, 4, 24, 0, null],
    ]);
    expect(plan.quotient).toBe(124);
    expect(plan.remainder).toBe(0);
  });

  it('17 : 5 = 3 Rest 2', () => {
    const plan = buildPlan(17, 5);
    expect(plan.firstPartEnd).toBe(1);
    expect(plan.blocks).toHaveLength(1);
    expect(plan.quotient).toBe(3);
    expect(plan.remainder).toBe(2);
    expect(formatEquation(plan)).toBe('17 : 5 = 3 Rest 2');
  });

  it('нуль у частці: 618 : 6 = 103', () => {
    const plan = buildPlan(618, 6);
    expect(plan.blocks.map((b) => b.q)).toEqual([1, 0, 3]);
    const tasks = buildTasks(plan);
    // для цифри 0 немає кроків «множимо/віднімаємо»
    const zeroBlockTasks = tasks.filter((t) => t.block === 1).map((t) => t.type);
    expect(zeroBlockTasks).toEqual([TASK.QUOTIENT, TASK.BRING_DOWN]);
    expect(solve(plan).quotient).toBe(103);
  });

  it('відхиляє неможливі завдання', () => {
    expect(() => buildPlan(3, 5)).toThrow();
    expect(() => buildPlan(10, 0)).toThrow();
    expect(() => buildPlan(1.5, 1)).toThrow();
  });
});

describe('checkAnswer', () => {
  const plan = buildPlan(17, 5);
  const tasks = buildTasks(plan);
  const byType = (type) => tasks.find((t) => t.type === type);

  it('замало / забагато / точно для частки', () => {
    const t = byType(TASK.QUOTIENT);
    expect(checkAnswer(t, 2, plan).verdict).toBe(VERDICT.UNDER);
    expect(checkAnswer(t, 4, plan).verdict).toBe(VERDICT.OVER);
    expect(checkAnswer(t, 3, plan).verdict).toBe(VERDICT.EXACT);
  });

  it('остача ≥ дільника завжди відхиляється як «перелив»', () => {
    const t = byType(TASK.REMAINDER);
    for (const v of [5, 6, 7, 12]) {
      const res = checkAnswer(t, v, plan);
      expect(res.verdict).toBe(VERDICT.OVER);
      expect(res.reason).toBe('remainderNotLess');
    }
    expect(checkAnswer(t, 1, plan).verdict).toBe(VERDICT.UNDER);
    expect(checkAnswer(t, 3, plan).verdict).toBe(VERDICT.OVER);
    expect(checkAnswer(t, 3, plan).reason).toBe('remainderOver');
  });

  it('Rest перевіряє 0 ≤ Rest < дільник', () => {
    const t = byType(TASK.REST);
    expect(checkAnswer(t, 5, plan).reason).toBe('restNotLess');
    expect(checkAnswer(t, 9, plan).reason).toBe('restNotLess');
    expect(checkAnswer(t, -1, plan).verdict).toBe(VERDICT.INVALID);
    expect(checkAnswer(t, 1, plan).reason).toBe('restWrong');
    expect(checkAnswer(t, 2, plan).verdict).toBe(VERDICT.EXACT);
  });

  it('порожнє чи дробове значення — некоректне', () => {
    const t = byType(TASK.QUOTIENT);
    expect(checkAnswer(t, null, plan).verdict).toBe(VERDICT.INVALID);
    expect(checkAnswer(t, NaN, plan).verdict).toBe(VERDICT.INVALID);
    expect(checkAnswer(t, 2.5, plan).verdict).toBe(VERDICT.INVALID);
  });

  it('перше неповне ділене', () => {
    const p = buildPlan(744, 6);
    const t = buildTasks(p)[0];
    expect(checkAnswer(t, 7, p).verdict).toBe(VERDICT.EXACT);
    expect(checkAnswer(t, 74, p).reason).toBe('firstPartTooBig');
    expect(checkAnswer(t, 5, p).reason).toBe('firstPartNotPrefix');
    const p2 = buildPlan(255, 5);
    expect(checkAnswer(buildTasks(p2)[0], 2, p2).reason).toBe('firstPartTooSmall');
  });

  it('isValidRemainder', () => {
    expect(isValidRemainder(0, 5)).toBe(true);
    expect(isValidRemainder(4, 5)).toBe(true);
    expect(isValidRemainder(5, 5)).toBe(false);
    expect(isValidRemainder(-1, 5)).toBe(false);
  });
});

describe('vesselSpec', () => {
  it('перелив у посудині для частки рівно тоді, коли q·d > неповного діленого', () => {
    const plan = buildPlan(744, 6);
    const tasks = buildTasks(plan);
    for (const t of tasks.filter((x) => x.type === TASK.QUOTIENT)) {
      const spec = vesselSpec(t, plan);
      for (let v = 0; v <= 9; v += 1) {
        const overflow = spec.fillFor(v) > spec.capacity;
        expect(overflow).toBe(checkAnswer(t, v, plan).verdict === VERDICT.OVER);
      }
    }
  });

  it('мітка остачі завжди нижча за вінця ковша', () => {
    const plan = buildPlan(9999, 7);
    for (const t of buildTasks(plan).filter((x) => x.type === TASK.REMAINDER || x.type === TASK.REST)) {
      const spec = vesselSpec(t, plan);
      expect(spec.target).toBeLessThan(spec.capacity);
    }
  });
});

describe('generateProblem', () => {
  for (const mode of Object.values(MODE)) {
    it(`режим ${mode}: 3000 завдань розв'язуються без «застрягання»`, () => {
      const rng = createRng(12345);
      for (let i = 0; i < 3000; i += 1) {
        const { dividend, divisor } = generateProblem(mode, { rng });
        const plan = buildPlan(dividend, divisor);
        expect(plan.quotient).toBe(Math.floor(dividend / divisor));
        expect(plan.remainder).toBe(dividend % divisor);
        if (mode === MODE.NO_REMAINDER) expect(plan.remainder).toBe(0);
        if (mode === MODE.WITH_REMAINDER) expect(plan.remainder).toBeGreaterThan(0);
        for (const b of plan.blocks) {
          expect(b.q).toBeGreaterThanOrEqual(0);
          expect(b.q).toBeLessThanOrEqual(9);
          expect(isValidRemainder(b.remainder, divisor)).toBe(true);
        }
        const { quotient, rest, tasks } = solve(plan);
        expect(quotient).toBe(plan.quotient);
        expect(rest).toBe(plan.remainder);
        // відповідь кожного кроку вміщується в межі повзунка
        for (const t of tasks) {
          const { min, max } = inputRange(t, plan);
          expect(t.answer).toBeGreaterThanOrEqual(min);
          expect(t.answer).toBeLessThanOrEqual(max);
        }
      }
    });
  }

  it('не повторює попереднє завдання', () => {
    const rng = createRng(7);
    let prev = generateProblem(MODE.NO_REMAINDER, { rng });
    for (let i = 0; i < 200; i += 1) {
      const next = generateProblem(MODE.NO_REMAINDER, { rng, avoid: prev });
      expect(next.dividend === prev.dividend && next.divisor === prev.divisor).toBe(false);
      prev = next;
    }
  });
});

describe('formatEquation', () => {
  it('без остачі не показує Rest', () => {
    expect(formatEquation(buildPlan(744, 6))).toBe('744 : 6 = 124');
  });
  it('з остачею — «Rest»', () => {
    expect(formatEquation(buildPlan(5287, 13))).toBe('5287 : 13 = 406 Rest 9');
  });
});

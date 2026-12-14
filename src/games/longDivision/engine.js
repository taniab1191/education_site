/**
 * Чиста логіка ділення в стовпчик (німецька «schriftliche Division»).
 * Тут немає DOM: лише розрахунок кроків, перевірка відповідей і генерація
 * завдань, тому модуль повністю покритий тестами (engine.test.js).
 */
import { createRng } from '../../core/random.js';

export const TASK = Object.freeze({
  FIRST_PART: 'firstPart', // перше неповне ділене
  QUOTIENT: 'quotient', // скільки разів дільник вміщується
  PRODUCT: 'product', // що віднімаємо (добуток)
  REMAINDER: 'remainder', // різниця / залишок після віднімання
  BRING_DOWN: 'bringDown', // зносимо наступну цифру
  REST: 'rest', // остаточна остача (Rest)
});

export const VERDICT = Object.freeze({
  EXACT: 'exact',
  UNDER: 'under',
  OVER: 'over',
  INVALID: 'invalid',
});

/**
 * Розкладає ділення на блоки. Кожен блок — одне «неповне ділене»:
 *   part : divisor → q, q·divisor = product, part − product = remainder,
 *   далі (якщо є цифри) зносимо bringDigit → nextPart.
 */
export function buildPlan(dividend, divisor) {
  if (!Number.isInteger(dividend) || !Number.isInteger(divisor)) {
    throw new Error('Ділене і дільник мають бути цілими числами');
  }
  if (divisor < 1 || dividend < divisor) {
    throw new Error('Потрібно: дільник ≥ 1 і ділене ≥ дільника');
  }

  const digits = String(dividend).split('').map(Number);
  let idx = 0;
  let part = digits[0];
  while (part < divisor && idx < digits.length - 1) {
    idx += 1;
    part = part * 10 + digits[idx];
  }
  const firstPartEnd = idx;

  const blocks = [];
  for (;;) {
    const q = Math.floor(part / divisor);
    const product = q * divisor;
    const remainder = part - product;
    const block = {
      index: blocks.length,
      part,
      endIdx: idx,
      q,
      product,
      remainder,
      bringDigit: null,
      bringIdx: null,
      nextPart: null,
    };
    blocks.push(block);
    if (idx >= digits.length - 1) break;
    idx += 1;
    block.bringDigit = digits[idx];
    block.bringIdx = idx;
    block.nextPart = remainder * 10 + digits[idx];
    part = block.nextPart;
  }

  const quotient = Number(blocks.map((b) => b.q).join(''));
  const remainder = blocks[blocks.length - 1].remainder;
  return { dividend, divisor, digits, firstPartEnd, blocks, quotient, remainder };
}

/**
 * Послідовність інтерактивних кроків для учня.
 * Для цифри частки 0 кроки «множимо/віднімаємо» пропускаються:
 * дільник не вміщується, тож у частці пишемо 0 і одразу зносимо наступну цифру.
 */
export function buildTasks(plan) {
  const tasks = [{ type: TASK.FIRST_PART, answer: plan.blocks[0].part, block: 0 }];
  for (const b of plan.blocks) {
    tasks.push({ type: TASK.QUOTIENT, answer: b.q, block: b.index });
    if (b.q > 0) {
      tasks.push({ type: TASK.PRODUCT, answer: b.product, block: b.index });
      tasks.push({ type: TASK.REMAINDER, answer: b.remainder, block: b.index });
    }
    if (b.bringDigit !== null) {
      tasks.push({ type: TASK.BRING_DOWN, answer: b.nextPart, block: b.index });
    }
  }
  if (plan.remainder > 0) {
    tasks.push({ type: TASK.REST, answer: plan.remainder, block: plan.blocks.length - 1 });
  }
  return tasks;
}

/** Остача завжди має задовольняти 0 ≤ остача < дільник. */
export function isValidRemainder(value, divisor) {
  return Number.isInteger(value) && value >= 0 && value < divisor;
}

/**
 * Перевіряє відповідь учня для поточного кроку.
 * Повертає { verdict, reason, params } — тексти формуються в i18n.
 */
export function checkAnswer(task, value, plan) {
  const d = plan.divisor;
  const b = plan.blocks[task.block];
  if (value === null || value === undefined || Number.isNaN(value) || !Number.isFinite(value)) {
    return { verdict: VERDICT.INVALID, reason: 'empty', params: {} };
  }
  if (!Number.isInteger(value)) {
    return { verdict: VERDICT.INVALID, reason: 'notInteger', params: {} };
  }
  if (value < 0) {
    return { verdict: VERDICT.INVALID, reason: 'negative', params: { value } };
  }

  const answer = task.answer;
  const cmp = value === answer ? VERDICT.EXACT : value < answer ? VERDICT.UNDER : VERDICT.OVER;
  const base = { value, d, answer, dividend: plan.dividend };

  switch (task.type) {
    case TASK.FIRST_PART: {
      if (cmp === VERDICT.EXACT) return ok('firstPart', { ...base, part: answer });
      const prefix = isPrefix(value, plan.dividend);
      if (!prefix) return { verdict: cmp, reason: 'firstPartNotPrefix', params: base };
      if (cmp === VERDICT.UNDER) {
        return { verdict: cmp, reason: 'firstPartTooSmall', params: base };
      }
      return { verdict: cmp, reason: 'firstPartTooBig', params: base };
    }
    case TASK.QUOTIENT: {
      const params = { ...base, part: b.part, q: value, product: value * d, room: b.part - value * d };
      if (cmp === VERDICT.EXACT) return ok(answer === 0 ? 'quotientZero' : 'quotient', params);
      return { verdict: cmp, reason: cmp === VERDICT.UNDER ? 'quotientUnder' : 'quotientOver', params };
    }
    case TASK.PRODUCT: {
      const params = { ...base, q: b.q, part: b.part };
      if (cmp === VERDICT.EXACT) return ok('product', params);
      return { verdict: cmp, reason: cmp === VERDICT.UNDER ? 'productUnder' : 'productOver', params };
    }
    case TASK.REMAINDER: {
      const params = { ...base, part: b.part, product: b.product };
      if (cmp === VERDICT.EXACT) return ok('remainder', params);
      // Остача ≥ дільника: дільник ще вміщується — це завжди «перелив».
      if (!isValidRemainder(value, d)) {
        return { verdict: VERDICT.OVER, reason: 'remainderNotLess', params };
      }
      return { verdict: cmp, reason: cmp === VERDICT.UNDER ? 'remainderUnder' : 'remainderOver', params };
    }
    case TASK.BRING_DOWN: {
      const params = { ...base, rem: b.remainder, digit: b.bringDigit };
      if (cmp === VERDICT.EXACT) return ok('bringDown', params);
      return { verdict: cmp, reason: 'bringDownWrong', params };
    }
    case TASK.REST: {
      const params = { ...base, quotient: plan.quotient, maxRest: d - 1 };
      if (!isValidRemainder(value, d)) {
        return { verdict: VERDICT.OVER, reason: 'restNotLess', params };
      }
      if (cmp === VERDICT.EXACT) return ok('rest', params);
      return { verdict: cmp, reason: 'restWrong', params };
    }
    default:
      throw new Error(`Невідомий тип кроку: ${task.type}`);
  }
}

function ok(reason, params) {
  return { verdict: VERDICT.EXACT, reason, params };
}

function isPrefix(value, dividend) {
  const s = String(dividend);
  const v = String(value);
  return v.length <= s.length && s.startsWith(v);
}

/**
 * Налаштування посудини для кроку.
 * - capacity: значення, що відповідає вінцю посудини;
 * - target: рівень мітки (правильна відповідь у «одиницях рідини»);
 * - fillFor(v): скільки рідини наливає відповідь v;
 * - scoop: розмір ковша (дільник), якщо посудина міряє ковшами;
 * - ticks: поділки шкали.
 */
export function vesselSpec(task, plan) {
  const d = plan.divisor;
  const b = plan.blocks[task.block];
  const multiples = (limit) => {
    const ticks = [];
    for (let m = d; m <= limit; m += d) ticks.push(m);
    return ticks;
  };
  switch (task.type) {
    case TASK.QUOTIENT:
      return {
        kind: 'scoops',
        capacity: Math.max(b.part, 1),
        target: b.q * d,
        scoop: d,
        ticks: multiples(b.part),
        fillFor: (v) => v * d,
      };
    case TASK.PRODUCT:
      return {
        kind: 'scoops',
        capacity: Math.max(b.part, 1),
        target: b.product,
        scoop: d,
        ticks: multiples(b.part),
        fillFor: (v) => v,
      };
    case TASK.REMAINDER:
    case TASK.REST:
      return {
        kind: 'leftover',
        capacity: d,
        target: task.type === TASK.REST ? plan.remainder : b.remainder,
        scoop: d,
        ticks: [],
        fillFor: (v) => v,
      };
    case TASK.FIRST_PART:
    case TASK.BRING_DOWN:
    default: {
      const target = task.answer;
      return {
        kind: 'plain',
        capacity: Math.max(Math.ceil(target * 1.25), target + 2, 4),
        target,
        scoop: null,
        ticks: [],
        fillFor: (v) => v,
      };
    }
  }
}

/** Межі повзунка для кроку (не підказують відповідь серединою шкали). */
export function inputRange(task, plan) {
  const d = plan.divisor;
  const b = plan.blocks[task.block];
  switch (task.type) {
    case TASK.QUOTIENT:
      return { min: 0, max: 9 };
    case TASK.REMAINDER:
    case TASK.REST:
      return { min: 0, max: Math.max(9, d * 2) };
    case TASK.PRODUCT:
      return { min: 0, max: roundUpPow10(b.part) };
    case TASK.FIRST_PART:
      return { min: 0, max: roundUpPow10(Math.max(task.answer, plan.dividend > 9999 ? 9999 : plan.dividend)) };
    case TASK.BRING_DOWN:
    default:
      return { min: 0, max: roundUpPow10(Math.max(task.answer, d * 10)) };
  }
}

function roundUpPow10(n) {
  return 10 ** Math.max(1, String(Math.max(0, n)).length) - 1;
}

/* ------------------------------------------------------------------ */
/*                       Генерація завдань                              */
/* ------------------------------------------------------------------ */

export const MODE = Object.freeze({
  NO_REMAINDER: 'noRemainder',
  WITH_REMAINDER: 'withRemainder',
  LARGE: 'large',
});

const FALLBACK = {
  [MODE.NO_REMAINDER]: [744, 6],
  [MODE.WITH_REMAINDER]: [17, 5],
  [MODE.LARGE]: [5287, 13],
};

function candidate(mode, rng) {
  switch (mode) {
    case MODE.NO_REMAINDER: {
      const d = rng.int(2, 9);
      const q = rng.int(12, Math.floor(999 / d));
      return [q * d, d];
    }
    case MODE.WITH_REMAINDER: {
      const d = rng.int(3, 9);
      const q = rng.int(3, Math.floor((999 - (d - 1)) / d));
      const r = rng.int(1, d - 1);
      return [q * d + r, d];
    }
    case MODE.LARGE: {
      const d = rng.chance(0.5) ? rng.int(11, 25) : rng.int(3, 9);
      return [rng.int(1000, 9999), d];
    }
    default:
      throw new Error(`Невідомий режим: ${mode}`);
  }
}

/** Перевіряє, що завдання відповідає режиму і всі кроки коректні. */
export function isProblemValid(mode, dividend, divisor) {
  let plan;
  try {
    plan = buildPlan(dividend, divisor);
  } catch {
    return false;
  }
  if (plan.quotient !== Math.floor(dividend / divisor)) return false;
  if (plan.remainder !== dividend % divisor) return false;
  for (const b of plan.blocks) {
    if (b.q < 0 || b.q > 9) return false;
    if (!isValidRemainder(b.remainder, divisor)) return false;
  }
  if (plan.blocks[0].part < divisor) return false;
  if (mode === MODE.NO_REMAINDER && plan.remainder !== 0) return false;
  if (mode === MODE.WITH_REMAINDER && plan.remainder === 0) return false;
  if (plan.quotient < 2) return false;
  return true;
}

/**
 * Генерує завдання для режиму. Завжди повертає коректне завдання
 * (у найгіршому разі — запасне), тож гра ніколи не «застрягає».
 */
export function generateProblem(mode, { rng = createRng(), avoid = null } = {}) {
  for (let attempt = 0; attempt < 200; attempt += 1) {
    const [dividend, divisor] = candidate(mode, rng);
    if (avoid && avoid.dividend === dividend && avoid.divisor === divisor) continue;
    if (isProblemValid(mode, dividend, divisor)) return { mode, dividend, divisor };
  }
  const [dividend, divisor] = FALLBACK[mode] ?? FALLBACK[MODE.NO_REMAINDER];
  return { mode, dividend, divisor };
}

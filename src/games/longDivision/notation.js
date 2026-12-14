/**
 * Відмальовує запис ділення в стовпчик у німецькому стилі:
 *
 *   744 : 6 = 124          17 : 5 = 3 Rest 2
 *  -6                     -15
 *   14                      2
 *  -12
 *    24
 *   -24
 *     0
 *
 * Колонка 1 сітки зарезервована під знак «−», цифри діленого — колонки 2…n+1.
 */
import { el } from '../../core/dom.js';
import { REST_WORD } from '../../i18n/uk.js';
import { TASK } from './engine.js';

const PART_TASKS = new Set([TASK.QUOTIENT, TASK.PRODUCT, TASK.REMAINDER]);

/** Стан дошки після виконання `doneCount` кроків. */
export function buildBoardModel(plan, tasks, doneCount) {
  const n = plan.digits.length;
  const active = tasks[doneCount] ?? null;
  const model = {
    n,
    dividend: plan.digits.map((d) => ({ text: String(d), cls: [] })),
    divisor: plan.divisor,
    quotient: [],
    quotientActive: false,
    rest: null,
    restActive: false,
    rows: [],
    finished: doneCount >= tasks.length,
  };

  let partRow = null; // рядок, у якому зараз «живе» неповне ділене (null — у заголовку)

  const numberCells = (value, endIdx, { minLength = 1 } = {}) => {
    const s = String(value).padStart(minLength, '0');
    const start = endIdx - s.length + 1;
    let leading = true;
    return s.split('').map((ch, k) => {
      const isLeadingZero = leading && ch === '0' && k < s.length - 1;
      if (ch !== '0') leading = false;
      return { idx: start + k, text: ch, cls: isLeadingZero ? ['is-zero'] : [] };
    });
  };

  for (let i = 0; i <= doneCount && i < tasks.length; i += 1) {
    const task = tasks[i];
    const isActive = i === doneCount;
    const b = plan.blocks[task.block];

    switch (task.type) {
      case TASK.FIRST_PART: {
        if (isActive) {
          model.dividend.forEach((c) => c.cls.push('is-candidate'));
        } else {
          for (let k = 0; k <= plan.firstPartEnd; k += 1) model.dividend[k].cls.push('is-first');
        }
        break;
      }
      case TASK.QUOTIENT: {
        if (isActive) model.quotientActive = true;
        else model.quotient.push(String(task.answer));
        break;
      }
      case TASK.PRODUCT: {
        const cells = isActive
          ? [{ idx: b.endIdx, text: '?', cls: ['is-input'] }]
          : numberCells(b.product, b.endIdx);
        const width = Math.max(String(b.part).length, String(b.product).length);
        model.rows.push({
          kind: 'product',
          minusIdx: b.endIdx - String(b.product).length,
          cells,
          underline: { from: b.endIdx - width, to: b.endIdx },
        });
        break;
      }
      case TASK.REMAINDER: {
        const row = {
          kind: 'remainder',
          cells: isActive
            ? [{ idx: b.endIdx, text: '?', cls: ['is-input'] }]
            : numberCells(b.remainder, b.endIdx),
        };
        model.rows.push(row);
        if (!isActive) partRow = row;
        break;
      }
      case TASK.BRING_DOWN: {
        const target = partRow;
        if (isActive) {
          model.dividend[b.bringIdx].cls.push('is-next');
          if (target) target.cells.push({ idx: b.bringIdx, text: '?', cls: ['is-input'] });
        } else {
          model.dividend[b.bringIdx].cls.push('is-brought');
          if (target) {
            target.cells.push({ idx: b.bringIdx, text: String(b.bringDigit), cls: ['is-brought'] });
            // провідні нулі нового числа (наприклад «04») показуємо блідо
            let leading = true;
            target.cells.forEach((c, k) => {
              if (c.text !== '0' || k === target.cells.length - 1) leading = false;
              if (leading) c.cls = [...new Set([...c.cls, 'is-zero'])];
              else c.cls = c.cls.filter((x) => x !== 'is-zero');
            });
          }
        }
        break;
      }
      case TASK.REST: {
        if (isActive) model.restActive = true;
        else model.rest = task.answer;
        break;
      }
      default:
        break;
    }

    // підсвічуємо неповне ділене, з яким зараз працюємо
    if (isActive && PART_TASKS.has(task.type)) {
      if (task.block === 0) {
        for (let k = 0; k <= plan.firstPartEnd; k += 1) model.dividend[k].cls.push('is-part');
      } else if (partRow) {
        partRow.cells.forEach((c) => c.cls.push('is-part'));
      }
    }
  }

  if (model.finished && plan.remainder > 0) model.rest = plan.remainder;
  return model;
}

/** Створює DOM дошки з моделі. */
export function renderBoard(model) {
  // довгий рядок «ділене : дільник = частка Rest остача» трохи зменшуємо
  const lineLength =
    model.n + String(model.divisor).length + model.quotient.length + 1 + (model.rest !== null || model.restActive ? 6 : 0);
  const grid = el('div', {
    class: `ld-grid ${lineLength > 13 ? 'is-wide' : ''}`,
    style: { gridTemplateColumns: `repeat(${model.n + 1}, var(--cell-w)) auto` },
  });
  const col = (idx) => idx + 2; // idx −1 → колонка 1 (знак «−»)

  // Рядок 1: ділене : дільник = частка [Rest остача]
  model.dividend.forEach((c, k) => {
    grid.append(
      el(
        'span',
        { class: `ld-cell ${c.cls.join(' ')}`, style: { gridRow: 1, gridColumn: col(k) } },
        c.text,
        c.cls.includes('is-next') ? el('i', { class: 'ld-arrow', 'aria-hidden': 'true' }, '↓') : null,
      ),
    );
  });

  const tail = el('span', { class: 'ld-tail', style: { gridRow: 1, gridColumn: `${col(model.n)} / -1` } });
  tail.append(
    el('span', { class: 'ld-op' }, ':'),
    el('span', { class: 'ld-num' }, String(model.divisor)),
    el('span', { class: 'ld-op' }, '='),
  );
  const q = el('span', { class: 'ld-quotient' });
  for (const digit of model.quotient) q.append(el('span', { class: 'ld-qdigit' }, digit));
  if (model.quotientActive) q.append(el('span', { class: 'ld-qdigit is-input' }, '?'));
  if (!model.quotient.length && !model.quotientActive) q.append(el('span', { class: 'ld-qdigit is-empty' }, '…'));
  tail.append(q);
  if (model.rest !== null || model.restActive) {
    tail.append(
      el(
        'span',
        { class: 'ld-rest' },
        el('span', { class: 'ld-rest-word' }, REST_WORD),
        el(
          'span',
          { class: `ld-num ${model.restActive ? 'is-input' : 'is-rest'}` },
          model.restActive ? '?' : String(model.rest),
        ),
      ),
    );
  }
  grid.append(tail);

  // Рядки віднімання
  model.rows.forEach((row, r) => {
    const gridRow = r + 2;
    if (row.kind === 'product') {
      grid.append(
        el('span', { class: 'ld-cell ld-minus', style: { gridRow, gridColumn: col(row.minusIdx) } }, '-'),
      );
      grid.append(
        el('span', {
          class: 'ld-underline',
          style: { gridRow, gridColumn: `${col(row.underline.from)} / ${col(row.underline.to) + 1}` },
          'aria-hidden': 'true',
        }),
      );
    }
    for (const c of row.cells) {
      grid.append(
        el('span', { class: `ld-cell ${c.cls.join(' ')}`, style: { gridRow, gridColumn: col(c.idx) } }, c.text),
      );
    }
  });

  return grid;
}

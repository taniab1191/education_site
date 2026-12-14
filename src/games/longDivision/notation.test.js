import { describe, expect, it } from 'vitest';
import { buildPlan, buildTasks } from './engine.js';
import { buildBoardModel } from './notation.js';

const rowText = (row) => row.cells.map((c) => c.text).join('');

describe('buildBoardModel', () => {
  it('повний запис 744 : 6 = 124 у німецькому стилі', () => {
    const plan = buildPlan(744, 6);
    const tasks = buildTasks(plan);
    const model = buildBoardModel(plan, tasks, tasks.length);
    expect(model.finished).toBe(true);
    expect(model.quotient.join('')).toBe('124');
    expect(model.rest).toBeNull();
    expect(model.rows.map((r) => `${r.kind === 'product' ? '-' : ''}${rowText(r)}`)).toEqual([
      '-6',
      '14',
      '-12',
      '24',
      '-24',
      '0',
    ]);
  });

  it('з остачею: 17 : 5 = 3 Rest 2', () => {
    const plan = buildPlan(17, 5);
    const tasks = buildTasks(plan);
    const model = buildBoardModel(plan, tasks, tasks.length);
    expect(model.rest).toBe(2);
    // активний крок Rest показує «?»
    const active = buildBoardModel(plan, tasks, tasks.length - 1);
    expect(active.restActive).toBe(true);
    expect(active.rest).toBeNull();
  });

  it('нулі в частці: провідні нулі рядка позначені блідими', () => {
    const plan = buildPlan(6012, 6);
    const tasks = buildTasks(plan);
    const model = buildBoardModel(plan, tasks, tasks.length);
    expect(model.quotient.join('')).toBe('1002');
    const row = model.rows.find((r) => rowText(r) === '0012');
    expect(row).toBeTruthy();
    expect(row.cells.map((c) => c.cls.includes('is-zero'))).toEqual([true, true, false, false]);
  });

  it('цифри стоять у правильних колонках', () => {
    const plan = buildPlan(744, 6);
    const tasks = buildTasks(plan);
    const model = buildBoardModel(plan, tasks, tasks.length);
    const last = model.rows[model.rows.length - 1];
    expect(last.cells.map((c) => c.idx)).toEqual([2]); // «0» під останньою цифрою
    const firstProduct = model.rows[0];
    expect(firstProduct.minusIdx).toBe(-1); // знак «−» у резервній колонці
  });
});

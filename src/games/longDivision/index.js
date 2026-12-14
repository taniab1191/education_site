import { uk } from '../../i18n/uk.js';
import { MODE, buildPlan } from './engine.js';
import { LongDivisionGame } from './LongDivisionGame.js';

/** Опис гри для реєстру. */
export const longDivisionGame = {
  id: 'longDivision',
  order: 10,
  status: 'active',
  icon: 'divide',
  title: uk.games.longDivision.title,
  description: uk.games.longDivision.description,
  modes: [MODE.NO_REMAINDER, MODE.WITH_REMAINDER, MODE.LARGE].map((id) => ({
    id,
    label: uk.modes[id].label,
    desc: uk.modes[id].desc,
  })),
  mount(container, { app, mode, problem }) {
    const game = new LongDivisionGame(container, { app, mode, problem: parseProblem(problem, mode) });
    return { destroy: () => game.destroy() };
  },
};

/** «744:6» → { dividend: 744, divisor: 6 }; некоректний запис ігнорується. */
function parseProblem(text, mode) {
  const match = /^(\d{1,5}):(\d{1,2})$/.exec(String(text ?? '').trim());
  if (!match) return null;
  const dividend = Number(match[1]);
  const divisor = Number(match[2]);
  try {
    const plan = buildPlan(dividend, divisor);
    // у режимі «без остачі» не показуємо задачу з остачею
    if (mode === MODE.NO_REMAINDER && plan.remainder !== 0) return null;
  } catch {
    return null;
  }
  return { dividend, divisor };
}

import { REST_WORD } from '../../i18n/uk.js';

/** «744 : 6 = 124» або «17 : 5 = 3 Rest 2» (німецький запис ділення). */
export function formatEquation(plan) {
  const base = `${plan.dividend} : ${plan.divisor} = ${plan.quotient}`;
  return plan.remainder > 0 ? `${base} ${REST_WORD} ${plan.remainder}` : base;
}

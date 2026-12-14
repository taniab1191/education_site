/**
 * Піксельна посудина з міткою-ціллю.
 *  - under: рідина зупиняється нижче мітки;
 *  - exact: рідина рівно до мітки, мітка світиться;
 *  - over:  рідина доходить до вінець і переливається через край.
 */
import { el, prefersReducedMotion, wait } from '../../core/dom.js';
import { pixelArt } from '../PixelIcon/PixelIcon.js';
import { uk } from '../../i18n/uk.js';
import './vessel.css';

const INNER_H = 200; // висота внутрішньої частини, px
const PX = 4; // розмір «пікселя»

const SCOOP_ART = [
  '......BB',
  '.....BB.',
  '....BB..',
  'BBBBBB..',
  'BwwwwB..',
  'BwwwwB..',
  '.BBBB...',
];

export class Vessel {
  constructor() {
    this.level = 0;
    this.liquid = el('div', { class: 'vessel-liquid' }, el('div', { class: 'vessel-liquid-top' }));
    this.bubbles = el('div', { class: 'vessel-bubbles', 'aria-hidden': 'true' });
    this.ticks = el('div', { class: 'vessel-ticks', 'aria-hidden': 'true' });
    this.mark = el(
      'div',
      { class: 'vessel-mark' },
      el('span', { class: 'vessel-mark-label' }, '◄ ', uk.ld.vessel.target),
    );
    this.brim = el('div', { class: 'vessel-brim-label' });
    this.status = el('div', { class: 'vessel-status', role: 'status', 'aria-live': 'polite' });
    this.stream = el('div', { class: 'vessel-stream', 'aria-hidden': 'true' });
    this.spill = el(
      'div',
      { class: 'vessel-spill', 'aria-hidden': 'true' },
      ...Array.from({ length: 10 }, (_, i) =>
        el('i', { style: { '--i': i, '--side': i % 2 ? 1 : -1 } }),
      ),
    );
    this.puddle = el('div', { class: 'vessel-puddle', 'aria-hidden': 'true' });
    this.glass = el(
      'div',
      { class: 'vessel-glass' },
      this.liquid,
      this.bubbles,
      this.ticks,
      this.mark,
    );
    this.scoop = el(
      'div',
      { class: 'vessel-scoop' },
      pixelArt(SCOOP_ART, { B: '#2a1b3d', w: '#58b7ff' }, { scale: 4 }),
      el('span', { class: 'vessel-scoop-label' }),
    );
    this.readout = el('div', { class: 'vessel-readout' }, '—');
    this.root = el(
      'div',
      { class: 'vessel' },
      el('div', { class: 'vessel-stage' }, this.stream, this.brim, this.glass, this.spill, this.puddle),
      el('div', { class: 'vessel-footer' }, this.scoop, this.readout),
      this.status,
    );
  }

  /** Нова конфігурація для кроку; рідина зливається. */
  configure({ capacity, target, ticks = [], kind = 'plain', scoop = null, showBrimValue = false }) {
    this.token = (this.token ?? 0) + 1; // перериває незавершене наливання
    this.capacity = Math.max(1, capacity);
    this.target = target;
    this.kind = kind;
    this.root.dataset.kind = kind;
    this.root.classList.remove('is-over', 'is-exact', 'is-under', 'is-pouring');
    this.setLevel(0, true);

    const markPx = this.toPx(target);
    this.mark.style.bottom = `${markPx}px`;
    this.mark.classList.toggle('at-bottom', markPx === 0);

    this.ticks.replaceChildren();
    let lastLabelPx = -100;
    for (const value of ticks) {
      const px = this.toPx(value);
      const showLabel = px - lastLabelPx >= 16;
      if (showLabel) lastLabelPx = px;
      this.ticks.append(
        el(
          'div',
          { class: 'vessel-tick', style: { bottom: `${px}px` } },
          showLabel ? el('span', {}, String(value)) : null,
        ),
      );
    }

    if (scoop) {
      this.scoop.hidden = false;
      this.scoop.querySelector('.vessel-scoop-label').textContent = `${uk.ld.vessel.scoop} = ${scoop}`;
    } else {
      this.scoop.hidden = true;
    }
    this.brim.textContent = showBrimValue ? `${uk.ld.vessel.brim}: ${this.capacity}` : uk.ld.vessel.brim;
    this.status.textContent = '';
    this.readout.textContent = '—';
  }

  toPx(value) {
    const frac = Math.max(0, Math.min(1, value / this.capacity));
    return Math.round((frac * INNER_H) / PX) * PX;
  }

  setLevel(px, instant = false) {
    this.liquid.classList.toggle('no-anim', instant);
    this.liquid.style.height = `${px}px`;
    this.level = px;
  }

  /**
   * Наливає рідину. fill — кількість рідини, verdict — under | exact | over.
   * Повертає проміс, що завершується після анімації.
   */
  async pour(fill, verdict, { readout = String(fill), onPour } = {}) {
    const token = this.token;
    this.root.classList.remove('is-over', 'is-exact', 'is-under');
    this.status.textContent = '';
    this.readout.textContent = readout;
    let targetPx;
    if (verdict === 'over') targetPx = INNER_H;
    else if (verdict === 'exact') targetPx = this.toPx(this.target);
    else targetPx = Math.min(this.toPx(fill), Math.max(0, this.toPx(this.target) - PX));

    const reduced = prefersReducedMotion();
    // спершу зливаємо попередню спробу
    if (this.level > 0) {
      this.setLevel(0, true);
      await wait(reduced ? 0 : 60);
    }
    const duration = reduced ? 0 : Math.round(350 + (targetPx / INNER_H) * 650);
    this.liquid.style.setProperty('--dur', `${duration}ms`);
    this.root.classList.add('is-pouring');
    onPour?.(duration / 1000);
    this.setLevel(targetPx);
    await wait(duration + 40);
    this.root.classList.remove('is-pouring');
    if (token !== this.token) return;
    this.root.classList.add(`is-${verdict}`);
    this.status.textContent =
      verdict === 'over' ? uk.ld.vessel.overflow : verdict === 'exact' ? uk.ld.vessel.full : uk.ld.vessel.notFull;
    if (verdict === 'over' && !reduced) await wait(500);
  }

  /** Показує рівень без анімації переливу (наприклад, після успішного кроку). */
  show(fill, { readout = String(fill) } = {}) {
    this.root.classList.remove('is-over', 'is-under');
    this.root.classList.add('is-exact');
    this.readout.textContent = readout;
    this.setLevel(Math.min(INNER_H, this.toPx(fill)), true);
  }

  reset() {
    this.token = (this.token ?? 0) + 1;
    this.root.classList.remove('is-over', 'is-exact', 'is-under', 'is-pouring');
    this.setLevel(0, true);
    this.readout.textContent = '—';
    this.status.textContent = '';
  }
}

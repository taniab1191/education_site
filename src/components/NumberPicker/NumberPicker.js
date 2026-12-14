/**
 * Введення числа: кнопки −/+, поле, повзунок і кнопка «Налити!».
 */
import { el } from '../../core/dom.js';
import { icon } from '../PixelIcon/PixelIcon.js';
import { uk } from '../../i18n/uk.js';
import './numberPicker.css';

export class NumberPicker {
  constructor({ onSubmit, onChange, sound } = {}) {
    this.onSubmit = onSubmit;
    this.onChange = onChange;
    this.sound = sound;
    this.min = 0;
    this.max = 9;
    const c = uk.ld.controls;

    this.input = el('input', {
      class: 'np-input',
      type: 'text',
      inputmode: 'numeric',
      autocomplete: 'off',
      maxlength: 5,
      'aria-label': c.input,
      onInput: () => this.handleTyping(),
      onKeydown: (e) => this.handleKey(e),
    });
    this.slider = el('input', {
      class: 'np-slider',
      type: 'range',
      min: 0,
      max: 9,
      step: 1,
      value: 0,
      'aria-label': c.slider,
      onInput: () => {
        this.setValue(Number(this.slider.value));
        this.sound?.tick();
      },
    });
    this.minusBtn = el(
      'button',
      { class: 'px-btn np-step', type: 'button', 'aria-label': c.minus, onClick: () => this.bump(-1) },
      icon('minus', { scale: 3 }),
    );
    this.plusBtn = el(
      'button',
      { class: 'px-btn np-step', type: 'button', 'aria-label': c.plus, onClick: () => this.bump(1) },
      icon('plus', { scale: 3 }),
    );
    this.pourBtn = el(
      'button',
      {
        class: 'px-btn px-btn-primary np-pour',
        type: 'button',
        'aria-label': c.pourLabel,
        onClick: () => this.submit(),
      },
      icon('check', { scale: 3 }),
      el('span', {}, c.pour),
    );
    this.root = el(
      'div',
      { class: 'number-picker' },
      el('div', { class: 'np-row' }, this.minusBtn, this.input, this.plusBtn),
      el('div', { class: 'np-slider-wrap' }, el('span', { class: 'np-min' }), this.slider, el('span', { class: 'np-max' })),
      this.pourBtn,
    );
  }

  setRange(min, max) {
    this.min = min;
    this.max = max;
    this.slider.min = String(min);
    this.slider.max = String(max);
    this.root.querySelector('.np-min').textContent = String(min);
    this.root.querySelector('.np-max').textContent = String(max);
    this.input.maxLength = String(max).length + 1;
  }

  /** null — поле порожнє. */
  getValue() {
    const raw = this.input.value.trim();
    if (raw === '') return null;
    if (!/^-?\d+$/.test(raw)) return NaN;
    return Number(raw);
  }

  setValue(v, { silent = false } = {}) {
    if (v === null) {
      this.input.value = '';
      this.slider.value = String(this.min);
    } else {
      this.input.value = String(v);
      this.slider.value = String(Math.max(this.min, Math.min(this.max, v)));
    }
    if (!silent) this.onChange?.(this.getValue());
  }

  handleTyping() {
    // лишаємо тільки цифри
    const cleaned = this.input.value.replace(/[^\d]/g, '');
    if (cleaned !== this.input.value) this.input.value = cleaned;
    const v = this.getValue();
    if (v !== null && !Number.isNaN(v)) this.slider.value = String(Math.max(this.min, Math.min(this.max, v)));
    this.onChange?.(v);
  }

  handleKey(e) {
    if (e.key === 'Enter') {
      e.preventDefault();
      this.submit();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      this.bump(1);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      this.bump(-1);
    }
  }

  bump(delta) {
    const current = this.getValue();
    const base = current === null || Number.isNaN(current) ? (delta > 0 ? this.min - 1 : this.min + 1) : current;
    const next = Math.max(this.min, Math.min(this.max, base + delta));
    this.setValue(next);
    this.sound?.click();
  }

  submit() {
    if (this.disabled) return;
    this.onSubmit?.(this.getValue());
  }

  setDisabled(disabled) {
    this.disabled = disabled;
    for (const n of [this.input, this.slider, this.minusBtn, this.plusBtn, this.pourBtn]) n.disabled = disabled;
  }

  focus() {
    this.input.focus({ preventScroll: true });
    this.input.select();
  }
}

/**
 * Анімований компаньйон: піксельна сова з хмаринкою реплік.
 *   const m = new Mascot(); container.append(m.root);
 *   m.say('Добре!', 'happy');   m.say('Спробуй ще! …', 'sad');
 */
import { el, prefersReducedMotion } from '../../core/dom.js';
import { pixelArt } from '../PixelIcon/PixelIcon.js';
import { OWL_PALETTE, owlMap } from './sprite.js';
import './mascot.css';

const MOOD_CLASSES = ['is-happy', 'is-sad', 'is-think', 'is-talk', 'is-point'];

export class Mascot {
  constructor({ name = 'Сова Цифринка', scale = 7, compact = false } = {}) {
    this.scale = scale;
    this.mood = 'idle';
    this.spriteHost = el('div', { class: 'mascot-sprite' });
    this.textVisible = el('span', { class: 'mascot-text', 'aria-hidden': 'true' });
    this.textSr = el('span', { class: 'sr-only' });
    this.bubble = el(
      'div',
      { class: 'mascot-bubble px-panel', role: 'status', 'aria-live': 'polite' },
      el('div', { class: 'mascot-name' }, name),
      el('p', {}, this.textVisible, this.textSr),
    );
    this.figure = el(
      'div',
      { class: 'mascot-figure' },
      el('div', { class: 'mascot-sparkles', 'aria-hidden': 'true' }),
      this.spriteHost,
      el('div', { class: 'mascot-shadow', 'aria-hidden': 'true' }),
    );
    this.root = el('div', { class: `mascot ${compact ? 'is-compact' : ''}` }, this.bubble, this.figure);
    this.render('idle');

    this.blinkTimer = setInterval(() => {
      if (this.mood === 'idle' || this.mood === 'talk') {
        this.render('blink');
        setTimeout(() => this.render(this.mood), 160);
      }
    }, 3200);
  }

  render(mood) {
    this.spriteHost.replaceChildren(
      pixelArt(owlMap(mood), OWL_PALETTE, { scale: this.scale, className: 'mascot-owl' }),
    );
  }

  setMood(mood) {
    this.mood = mood;
    this.render(mood);
    this.figure.classList.remove(...MOOD_CLASSES);
    // перезапуск CSS-анімації
    void this.figure.offsetWidth;
    if (mood !== 'idle') this.figure.classList.add(`is-${mood}`);
    if (mood === 'happy') this.sparkle();
  }

  sparkle() {
    const host = this.figure.querySelector('.mascot-sparkles');
    host.replaceChildren();
    for (let i = 0; i < 8; i += 1) {
      const s = el('i', { class: 'sparkle' });
      s.style.setProperty('--a', `${i * 45}deg`);
      s.style.setProperty('--delay', `${(i % 3) * 60}ms`);
      host.append(s);
    }
  }

  /** Показує репліку з ефектом друкарської машинки. */
  say(text, mood = 'talk', { revert = 2600 } = {}) {
    clearTimeout(this.revertTimer);
    clearInterval(this.typeTimer);
    this.setMood(mood);
    this.textSr.textContent = text;
    this.bubble.classList.remove('pop');
    void this.bubble.offsetWidth;
    this.bubble.classList.add('pop');

    if (prefersReducedMotion()) {
      this.textVisible.textContent = text;
    } else {
      let i = 0;
      this.textVisible.textContent = '';
      this.typeTimer = setInterval(() => {
        i += 2;
        this.textVisible.textContent = text.slice(0, i);
        if (i >= text.length) clearInterval(this.typeTimer);
      }, 22);
    }
    if (revert) {
      this.revertTimer = setTimeout(() => {
        this.figure.classList.remove(...MOOD_CLASSES);
        this.mood = 'idle';
        this.render('idle');
      }, revert);
    }
  }

  destroy() {
    clearInterval(this.blinkTimer);
    clearInterval(this.typeTimer);
    clearTimeout(this.revertTimer);
    this.root.remove();
  }
}

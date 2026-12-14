/**
 * Верхня панель: кнопка «Меню», назва, лічильник зірок і перемикач звуку.
 */
import { el } from '../../core/dom.js';
import { icon } from '../PixelIcon/PixelIcon.js';
import { uk } from '../../i18n/uk.js';
import './topBar.css';

export class TopBar {
  constructor({ sound, onHome }) {
    this.sound = sound;
    const tb = uk.topBar;
    this.backBtn = el(
      'button',
      {
        class: 'px-btn topbar-back',
        type: 'button',
        'aria-label': tb.backToMenu,
        onClick: () => {
          sound.click();
          onHome();
        },
      },
      icon('back', { scale: 3 }),
      el('span', {}, tb.menu),
    );
    this.logo = el('div', { class: 'topbar-logo', 'aria-hidden': 'true' }, icon('divide', { scale: 4 }));
    this.title = el('h1', { class: 'topbar-title' }, uk.app.title);
    this.starsValue = el('span', { class: 'topbar-stars-value' }, '0');
    this.stars = el(
      'div',
      { class: 'topbar-stars', title: tb.stars },
      icon('star', { scale: 3 }),
      el('span', { class: 'sr-only' }, `${tb.stars}: `),
      this.starsValue,
    );
    this.muteIcon = el('span', { class: 'topbar-mute-icon' });
    this.muteText = el('span', {});
    this.muteBtn = el(
      'button',
      {
        class: 'px-btn topbar-mute',
        type: 'button',
        onClick: () => sound.toggle(),
      },
      this.muteIcon,
      this.muteText,
    );
    this.root = el(
      'header',
      { class: 'topbar' },
      el('div', { class: 'topbar-left' }, this.backBtn, this.logo),
      this.title,
      el('div', { class: 'topbar-right' }, this.stars, this.muteBtn),
    );
    this.renderMute(sound.isMuted());
    sound.onChange((m) => this.renderMute(m));
    this.showBack(false);
  }

  renderMute(muted) {
    const tb = uk.topBar;
    this.muteIcon.replaceChildren(icon(muted ? 'speakerOff' : 'speaker', { scale: 3 }));
    this.muteText.textContent = muted ? tb.soundOff : tb.soundOn;
    this.muteBtn.setAttribute('aria-label', muted ? tb.unmuteLabel : tb.muteLabel);
    this.muteBtn.setAttribute('aria-pressed', String(muted));
    this.muteBtn.classList.toggle('is-muted', muted);
  }

  setTitle(text) {
    this.title.textContent = text;
  }

  showBack(visible) {
    this.backBtn.hidden = !visible;
    this.logo.hidden = visible;
  }

  setStars(n, { bump = false } = {}) {
    this.starsValue.textContent = String(n);
    if (bump) {
      this.stars.classList.remove('bump');
      void this.stars.offsetWidth;
      this.stars.classList.add('bump');
    }
  }
}

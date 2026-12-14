/**
 * Хаб: картки міні-ігор із реєстру, вибір режиму та кнопка «Грати!».
 * Нові ігри з'являються тут автоматично після реєстрації в gameRegistry.
 */
import { el } from '../../core/dom.js';
import { listGames } from '../../core/gameRegistry.js';
import { load, save } from '../../core/storage.js';
import { Mascot } from '../../components/Mascot/Mascot.js';
import { icon } from '../../components/PixelIcon/PixelIcon.js';
import { t, uk } from '../../i18n/uk.js';
import './hub.css';

export function createHub({ app }) {
  const games = listGames();
  const firstActive = games.find((g) => g.status === 'active');
  let selectedGame = games.find((g) => g.id === load('lastGame', null) && g.status === 'active') ?? firstActive;
  let selectedMode = load(`mode:${selectedGame.id}`, selectedGame.modes[0]?.id);
  if (!selectedGame.modes.some((m) => m.id === selectedMode)) selectedMode = selectedGame.modes[0]?.id;

  const mascot = new Mascot({ scale: 6, compact: true });
  mascot.say(uk.hub.mascotGreeting, 'talk', { revert: 1800 });

  const cardsHost = el('div', { class: 'hub-cards', role: 'list' });
  const modesHost = el('div', { class: 'hub-modes', role: 'radiogroup', 'aria-label': uk.hub.modeHeading });
  const playBtn = el(
    'button',
    { class: 'px-btn px-btn-primary hub-play', type: 'button', onClick: play },
    icon('play', { scale: 4 }),
    el('span', {}, uk.hub.play),
  );

  function play() {
    app.sound.click();
    save('lastGame', selectedGame.id);
    save(`mode:${selectedGame.id}`, selectedMode);
    app.startGame(selectedGame.id, selectedMode);
  }

  function renderCards() {
    cardsHost.replaceChildren(
      ...games.map((g) => {
        const locked = g.status !== 'active';
        const selected = g.id === selectedGame.id;
        return el(
          'button',
          {
            class: `hub-card px-panel ${locked ? 'is-locked' : ''} ${selected ? 'is-selected' : ''}`,
            type: 'button',
            role: 'listitem',
            'aria-pressed': locked ? null : String(selected),
            'aria-disabled': locked ? 'true' : null,
            onClick: () => {
              if (locked) {
                app.sound.buzz();
                mascot.say(uk.hub.mascotLocked, 'sad');
                return;
              }
              app.sound.click();
              selectedGame = g;
              renderCards();
              renderModes();
            },
          },
          el('div', { class: 'hub-card-icon' }, icon(g.icon, { scale: 6 })),
          el('div', { class: 'hub-card-title' }, g.title),
          el('div', { class: 'hub-card-desc' }, locked ? uk.hub.lockedHint : g.description),
          locked
            ? el('div', { class: 'hub-card-badge is-lock' }, icon('lock', { scale: 2 }), uk.hub.locked)
            : selected
              ? el('div', { class: 'hub-card-badge' }, icon('star', { scale: 2 }), uk.hub.selected)
              : null,
        );
      }),
    );
  }

  const modeTitle = el('h3', { class: 'px-panel-title' });

  function renderModes() {
    modeTitle.textContent = `${uk.hub.modeHeading}: ${selectedGame.title}`;
    modesHost.replaceChildren(
      ...selectedGame.modes.map((m, i) =>
        el(
          'button',
          {
            class: `px-btn hub-mode ${m.id === selectedMode ? 'is-active' : ''}`,
            type: 'button',
            role: 'radio',
            'aria-checked': String(m.id === selectedMode),
            onClick: () => {
              app.sound.click();
              selectedMode = m.id;
              save(`mode:${selectedGame.id}`, selectedMode);
              mascot.say(t(uk.hub.mascotMode, { mode: m.label }), 'happy', { revert: 1400 });
              renderModes();
            },
          },
          el('span', { class: 'hub-mode-num' }, String(i + 1)),
          el('span', { class: 'hub-mode-text' }, el('b', {}, m.label), el('small', {}, m.desc)),
        ),
      ),
    );
  }

  renderCards();
  renderModes();

  const root = el(
    'main',
    { class: 'screen hub' },
    el(
      'section',
      { class: 'hub-hero' },
      el(
        'div',
        { class: 'hub-hero-text' },
        el('p', { class: 'hub-tagline' }, uk.app.tagline),
        el('h2', { class: 'hub-heading' }, uk.hub.heading),
      ),
      el('div', { class: 'hub-mascot' }, mascot.root),
    ),
    cardsHost,
    el(
      'section',
      { class: 'hub-mode-panel px-panel' },
      modeTitle,
      modesHost,
      playBtn,
    ),
  );

  return {
    root,
    destroy() {
      mascot.destroy();
      root.remove();
    },
    focus() {
      playBtn.focus();
    },
  };
}

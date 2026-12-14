/**
 * Оболонка застосунку: верхня панель, перемикання екранів (хаб ↔ гра),
 * зірки гравця та спільний звук. Ігри отримують `app` у mount().
 */
import { el } from './dom.js';
import { getGame } from './gameRegistry.js';
import { sound } from './sound.js';
import { load, save } from './storage.js';
import { TopBar } from '../components/TopBar/TopBar.js';
import { createHub } from '../screens/Hub/Hub.js';
import { uk } from '../i18n/uk.js';

export function createApp(root) {
  let current = null;
  let stars = load('stars', 0);
  const main = el('div', { class: 'app-main' });

  const app = {
    sound,
    get stars() {
      return stars;
    },
    addStars(n) {
      stars += n;
      save('stars', stars);
      topBar.setStars(stars, { bump: true });
    },
    showHub() {
      mount(createHub({ app }));
      topBar.setTitle(uk.app.title);
      topBar.showBack(false);
      document.title = uk.app.title;
    },
    startGame(gameId, modeId, options = {}) {
      const game = getGame(gameId);
      if (!game || game.status !== 'active') return;
      if (!game.modes.some((m) => m.id === modeId)) modeId = game.modes[0]?.id;
      const host = el('main', { class: 'screen game-screen' });
      mountRaw(host);
      const instance = game.mount(host, { app, mode: modeId, ...options });
      current = {
        root: host,
        destroy() {
          instance?.destroy?.();
          host.remove();
        },
      };
      topBar.setTitle(game.title);
      topBar.showBack(true);
      document.title = `${game.title} — ${uk.app.title}`;
    },
  };

  const topBar = new TopBar({ sound, onHome: () => app.showHub() });
  topBar.setStars(stars);

  function mountRaw(node) {
    current?.destroy();
    current = null;
    main.replaceChildren(node);
    window.scrollTo({ top: 0 });
  }

  function mount(screen) {
    mountRaw(screen.root);
    current = screen;
    screen.focus?.();
  }

  root.replaceChildren(topBar.root, main);

  // Пряме посилання на гру: ?game=longDivision&mode=withRemainder&problem=17:5
  const params = new URLSearchParams(window.location.search);
  if (params.get('game') && getGame(params.get('game'))?.status === 'active') {
    app.startGame(params.get('game'), params.get('mode'), { problem: params.get('problem') });
  } else {
    app.showHub();
  }
  return app;
}

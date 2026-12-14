import { el, prefersReducedMotion } from './dom.js';

const COLORS = ['#ffcc33', '#3cba54', '#7b5cff', '#e0475b', '#3fa7f5', '#ffffff'];

/** Піксельне конфеті на весь екран. */
export function confetti(count = 60) {
  if (prefersReducedMotion()) return;
  const host = el('div', { class: 'confetti', 'aria-hidden': 'true' });
  for (let i = 0; i < count; i += 1) {
    const piece = el('i');
    piece.style.left = `${Math.random() * 100}%`;
    piece.style.background = COLORS[i % COLORS.length];
    piece.style.setProperty('--dx', `${(Math.random() - 0.5) * 200}px`);
    piece.style.setProperty('--dur', `${1600 + Math.random() * 1400}ms`);
    piece.style.setProperty('--delay', `${Math.random() * 500}ms`);
    host.append(piece);
  }
  document.body.append(host);
  setTimeout(() => host.remove(), 3600);
}

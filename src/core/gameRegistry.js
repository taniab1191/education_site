/**
 * Реєстр міні-ігор. Кожна гра описується об'єктом:
 * {
 *   id: 'longDivision',
 *   title, description,        // українські тексти
 *   icon: 'divide',            // ключ піксельної іконки (PixelIcon)
 *   status: 'active' | 'locked',
 *   order: число для сортування в хабі,
 *   modes: [{ id, label, desc }],
 *   mount(container, { mode, app }) => { destroy() } // лише для активних ігор
 * }
 * Щоб додати нову гру: створіть src/games/<назва>/index.js і зареєструйте її
 * в src/games/index.js — хаб автоматично покаже нову картку.
 */
const games = new Map();

export function registerGame(def) {
  if (!def?.id) throw new Error('Гра повинна мати id');
  if (games.has(def.id)) throw new Error(`Гра «${def.id}» вже зареєстрована`);
  if (def.status === 'active' && typeof def.mount !== 'function') {
    throw new Error(`Активна гра «${def.id}» повинна мати mount()`);
  }
  games.set(def.id, { order: 100, modes: [], status: 'locked', ...def });
}

export function getGame(id) {
  return games.get(id) ?? null;
}

export function listGames() {
  return [...games.values()].sort((a, b) => a.order - b.order);
}

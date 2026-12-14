/**
 * Тут реєструються всі міні-ігри. Щоб додати нову:
 *   1) створіть папку src/games/<id>/ з index.js, що експортує опис гри;
 *   2) додайте registerGame(...) нижче (status: 'active' і mount()).
 */
import { registerGame } from '../core/gameRegistry.js';
import { uk } from '../i18n/uk.js';
import { longDivisionGame } from './longDivision/index.js';

registerGame(longDivisionGame);

// Майбутні міні-ігри: поки що заблоковані «слоти» в хабі.
const comingSoon = [
  { id: 'multiplication', icon: 'multiply', order: 20 },
  { id: 'columnAddition', icon: 'plus', order: 30 },
  { id: 'fractions', icon: 'fraction', order: 40 },
  { id: 'geometry', icon: 'shapes', order: 50 },
];
for (const g of comingSoon) {
  registerGame({
    ...g,
    status: 'locked',
    title: uk.games[g.id].title,
    description: uk.games[g.id].description,
  });
}

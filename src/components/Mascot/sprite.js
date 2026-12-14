/**
 * Піксельна сова-компаньйон. Базова карта 16×18 + варіанти очей для настроїв.
 */
export const OWL_PALETTE = {
  B: '#2a1b3d', // контур
  b: '#9c6b45', // пір'я
  e: '#6b4428', // вушка
  d: '#7a4e2f', // крила
  W: '#f4e9d0', // обідок очей
  w: '#ffffff', // білок
  P: '#1b1b2f', // зіниця
  o: '#f7a531', // дзьоб
  O: '#d97a16', // тінь дзьоба
  l: '#f2d6a2', // черевце
  v: '#d9b37a', // візерунок на черевці
  f: '#f7a531', // лапки
  t: '#5ec8ff', // сльозинка
  s: '#fff27a', // іскорка
  c: '#e0475b', // рум'янець
};

const BASE = [
  '..B..........B..',
  '.BeB........BeB.',
  '.BeeBBBBBBBBeeB.',
  'BbbbbbbbbbbbbbbB',
  'BbbWWWWbbWWWWbbB',
  'BbWwwwwWWwwwwWbB',
  'BbWwwwwWWwwwwWbB',
  'BbWwwwwWWwwwwWbB',
  'BbWwwwwWWwwwwWbB',
  'BbbWWWWooWWWWbbB',
  'BdbbbbbOObbbbbdB',
  'BddllllllllllddB',
  'BddlvllvllvllddB',
  'BddllvllvllvlddB',
  '.BddllllllllddB.',
  '..BBbbbbbbbbBB..',
  '...BBBBBBBBBB...',
  '....ff....ff....',
];

/** Внутрішність ока 4×4 (рядки 5–8) для кожного настрою. */
const EYES = {
  idle: ['wwww', 'wPPw', 'wPPw', 'wwww'],
  lookUp: ['wPPw', 'wPPw', 'wwww', 'wwww'],
  lookDown: ['wwww', 'wwww', 'wPPw', 'wPPw'],
  lookSide: ['wwww', 'wwPP', 'wwPP', 'wwww'],
  blink: ['bbbb', 'bbbb', 'PPPP', 'wwww'],
  happy: ['wwww', 'wPPw', 'PwwP', 'wwww'],
  sad: ['bbbb', 'wwww', 'wPPw', 'wPPw'],
};

/** Повертає карту сови для настрою: idle | talk | happy | sad | think | blink. */
export function owlMap(mood = 'idle') {
  const eyeKey =
    { happy: 'happy', sad: 'sad', think: 'lookUp', blink: 'blink', talk: 'idle', point: 'lookSide' }[mood] ??
    'idle';
  const eye = EYES[eyeKey];
  const rows = BASE.map((r) => r.split(''));
  for (let i = 0; i < 4; i += 1) {
    for (let j = 0; j < 4; j += 1) {
      rows[5 + i][3 + j] = eye[i][j];
      rows[5 + i][9 + j] = eye[i][j];
    }
  }
  if (mood === 'happy') {
    rows[9][2] = 'c';
    rows[9][13] = 'c';
  }
  if (mood === 'sad') {
    rows[9][2] = 't';
    rows[10][2] = 't';
  }
  if (mood === 'talk') {
    rows[10][7] = 'B';
    rows[10][8] = 'B';
  }
  return rows.map((r) => r.join(''));
}

export const OWL_SIZE = { w: 16, h: 18 };

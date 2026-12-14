/**
 * Усі видимі тексти застосунку (українською).
 * Рядки з {плейсхолдерами} підставляються функцією t().
 */

/** Позначення остачі в німецькому записі ділення: 17 : 5 = 3 Rest 2. */
export const REST_WORD = 'Rest';

export const uk = {
  app: {
    title: 'Піксельна школа',
    tagline: 'Вчимося, граючи!',
    loading: 'Завантаження…',
  },
  topBar: {
    menu: 'Меню',
    backToMenu: 'Повернутися в меню',
    soundOn: 'Звук',
    soundOff: 'Тиша',
    muteLabel: 'Вимкнути звук',
    unmuteLabel: 'Увімкнути звук',
    stars: 'Зірки',
  },
  hub: {
    heading: 'Обери гру',
    modeHeading: 'Обери режим',
    play: 'Грати!',
    locked: 'Незабаром',
    lockedHint: 'Ця гра ще в розробці. Скоро відкриється!',
    selected: 'Обрано',
    mascotGreeting: 'Привіт! Я Сова Цифринка. Обери режим і натисни «Грати!»',
    mascotLocked: 'Цю гру ще будують. Спробуй ділення в стовпчик!',
    mascotMode: 'Чудовий вибір: «{mode}».',
  },
  games: {
    longDivision: {
      title: 'Ділення в стовпчик',
      description: 'Ділимо великі числа крок за кроком і наповнюємо посудини.',
    },
    multiplication: { title: 'Таблиця множення', description: 'Тренування множення.' },
    columnAddition: { title: 'Додавання в стовпчик', description: 'Додаємо з переходом через десяток.' },
    fractions: { title: 'Дроби', description: 'Ділимо піцу на частини.' },
    geometry: { title: 'Фігури', description: 'Периметр і площа.' },
  },
  modes: {
    noRemainder: { label: 'Без остачі', desc: 'Числа діляться націло.' },
    withRemainder: { label: 'З остачею', desc: 'Наприкінці лишається Rest (остача).' },
    large: { label: 'Великі числа', desc: 'Чотирицифрові числа та двоцифрові дільники.' },
  },
  ld: {
    boardTitle: 'Запис',
    vesselTitle: 'Посудина',
    stepsTitle: 'Кроки',
    problemLabel: 'Завдання',
    restGloss: 'Rest = остача',
    controls: {
      pour: 'Налити!',
      pourLabel: 'Налити й перевірити',
      minus: 'Менше',
      plus: 'Більше',
      input: 'Твоя відповідь',
      slider: 'Повзунок відповіді',
      resetStep: 'Скинути крок',
      newProblem: 'Нове завдання',
      hint: 'Підказка',
      menu: 'Меню',
    },
    stageNames: {
      firstPart: 'Неповне ділене',
      quotient: 'Ділимо',
      product: 'Множимо',
      remainder: 'Віднімаємо',
      bringDown: 'Зносимо цифру',
      rest: 'Остача (Rest)',
    },
    prompts: {
      firstPart:
        'Крок 1. Знайди перше неповне ділене: візьми стільки перших цифр числа {dividend}, щоб у них вмістився дільник {d}.',
      quotient: 'Скільки разів {d} вміщується в {part}? Налий стільки ковшів по {d}, щоб не перелилося.',
      product: 'Множимо: {q} · {d} = ? Запиши число, яке віднімаємо від {part}.',
      remainder: 'Віднімаємо: {part} − {product} = ? Залишок має бути меншим за дільник {d}.',
      bringDown: 'Зносимо вниз наступну цифру {digit}. Яке число тепер ділимо?',
      rest: 'Цифр для зносу більше немає. Запиши остачу: Rest = ? (вона менша за {d})',
    },
    vesselCaption: {
      firstPart: 'Налий перше неповне ділене. Мітка покаже, скільки треба.',
      quotient: 'Посудина вміщує {part}. Один ківш = {d}.',
      product: 'Наливаємо {q} {scoops} по {d}. Вінця посудини — {part}.',
      remainder: 'Це ківш дільника: {d}. Залишок мусить бути меншим — повний ківш уже не набереш.',
      bringDown: 'Залишок {rem} і знесена цифра {digit} разом утворюють нове число.',
      rest: 'Остача менша за ківш {d}: ще один повний ківш з неї не набрати.',
      empty: 'Налий відповідь і подивись на мітку.',
    },
    vessel: {
      target: 'мітка',
      brim: 'вінця',
      scoop: 'ківш',
      overflow: 'Перелилося!',
      full: 'Рівно!',
      notFull: 'Не до мітки',
      scoopsPoured: '{n} × {d} = {sum}',
    },
    ok: {
      firstPart: 'Добре! Починаємо з числа {part}: у ньому {d} вміщується.',
      quotient: 'Добре! {d} вміщується в {part} {q} {times}. Пишемо {q} у частку.',
      quotientZero: 'Добре! {d} не вміщується в {part}, тому в частці пишемо 0.',
      product: 'Добре! {q} · {d} = {answer}. Записуємо під числом {part}.',
      remainder: 'Добре! {part} − {product} = {answer}, і {answer} менше за {d}.',
      bringDown: 'Добре! Зносимо {digit}: тепер ділимо {answer}.',
      rest: 'Добре! Остача {answer} менша за {d}: це Rest.',
    },
    retry: {
      empty: 'Спробуй ще! Спершу введи число.',
      notInteger: 'Спробуй ще! Потрібне ціле число.',
      negative: 'Спробуй ще! Число не може бути від’ємним.',
      firstPartNotPrefix: 'Спробуй ще! Бери лише перші цифри числа {dividend} — підряд, зліва направо.',
      firstPartTooSmall: 'Спробуй ще! Посудина не повна: у {value} дільник {d} не вміщується жодного разу. Візьми ще одну цифру.',
      firstPartTooBig: 'Спробуй ще! Перелилося: цифр забагато. Візьми найменше число з перших цифр, у якому {d} вміщується.',
      quotientUnder: 'Спробуй ще! Посудина не повна: {q} · {d} = {product}, а до {part} лишається {room} — ще один ківш {d} вміститься.',
      quotientOver: 'Спробуй ще! Перелилося: {q} · {d} = {product}, а це більше за {part}.',
      productUnder: 'Спробуй ще! Замало — не дотягнули до мітки. Помнож уважно: {q} · {d}.',
      productOver: 'Спробуй ще! Перелилося — забагато. Помнож уважно: {q} · {d}.',
      remainderNotLess: 'Спробуй ще! Залишок {value} не менший за дільник {d} — дільник ще вміщується! Перевір віднімання {part} − {product}.',
      remainderUnder: 'Спробуй ще! Не до мітки. Відніми ще раз: {part} − {product}.',
      remainderOver: 'Спробуй ще! Перелилося. Відніми ще раз: {part} − {product}.',
      bringDownWrong: 'Спробуй ще! Допиши цифру {digit} праворуч до залишку {rem}.',
      restNotLess: 'Спробуй ще! Остача (Rest) має бути меншою за дільник: від 0 до {maxRest}. Якщо {value} — дільник {d} ще вміщується!',
      restWrong: 'Спробуй ще! Подивись на останнє число внизу стовпчика — це і є Rest.',
    },
    hints: {
      firstPart: 'Порівнюй з {d}: 1 цифра, 2 цифри… Зупинись, щойно число стане не меншим за {d}.',
      quotient: 'Таблиця множення на {d}: {table}.',
      product: 'Порахуй {q} {scoops} по {d}: {chain}.',
      remainder: 'Порахуй від {product} до {part}: скільки ще бракує?',
      bringDown: 'Візьми залишок {rem} і допиши поруч цифру {digit}.',
      rest: 'Rest — це останній залишок у стовпчику. Він завжди менший за {d}.',
    },
    done: {
      title: 'Завдання виконано!',
      solved: 'Розв’язано: {equation}',
      perfect: 'Без жодної помилки! Отримуй 3 зірки!',
      good: 'Помилок: {n}. Отримуй {stars} {starsWord}!',
      next: 'Наступне завдання',
      menu: 'У меню',
      mascotFinal: 'Добре! {equation}',
      mascotFinalExact: 'Добре! Ділиться націло: остача 0.',
    },
    mascot: {
      start: 'Розв’яжемо {dividend} : {d}! Почнемо з першого неповного діленого.',
      resetStep: 'Почнімо цей крок заново.',
      newProblem: 'Нове завдання!',
    },
  },
};

/** Підставляє {ключі} у рядок шаблону. */
export function t(template, params = {}) {
  return String(template).replace(/\{(\w+)\}/g, (m, key) =>
    params[key] === undefined || params[key] === null ? m : String(params[key]),
  );
}

/** Українські форми множини: 1 раз, 2 рази, 5 разів. */
export function plural(n, one, few, many) {
  const a = Math.abs(n) % 100;
  const b = a % 10;
  if (a > 10 && a < 20) return many;
  if (b > 1 && b < 5) return few;
  if (b === 1) return one;
  return many;
}

export const timesWord = (n) => plural(n, 'раз', 'рази', 'разів');
export const scoopsWord = (n) => plural(n, 'ківш', 'ковші', 'ковшів');
export const starsWord = (n) => plural(n, 'зірку', 'зірки', 'зірок');

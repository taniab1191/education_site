# Піксельна школа (Pixel School)

A retro pixel-art educational web game. All UI text is in Ukrainian.
Version 0.1 ships one playable mini-game, **Ділення в стовпчик** (long division
in the German "schriftliche Division" style). Locked slots in the hub are ready
for future mini-games.

## Run

```bash
npm install
```

```bash
npm run dev
```

Other scripts: `npm run build` builds a static site in `dist/` (it works from
any sub-folder), `npm run preview` serves that build, and `npm test` runs the
unit tests (Vitest).

Direct link to a specific problem, for example for a lesson:
`/?game=longDivision&mode=withRemainder&problem=17:5`
(modes: `noRemainder`, `withRemainder`, `large`).

## How the game works

The learner solves each problem in German notation (`744 : 6 = 124`,
`17 : 5 = 3 Rest 2`). Every sub-step is interactive:

| Step | Ukrainian label | Vessel meaning |
| --- | --- | --- |
| First partial dividend | Неповне ділене | plain vessel, mark at the answer |
| How many times? | Ділимо | vessel holds the partial dividend; each answer unit pours one *scoop* the size of the divisor |
| Product to subtract | Множимо | same vessel, ticks at multiples of the divisor |
| Difference | Віднімаємо | a scoop the size of the divisor: a valid remainder never fills it |
| Bring down the next digit | Зносимо цифру | plain vessel |
| Final remainder | Остача (Rest) | scoop of the divisor: `0 ≤ Rest < divisor` |

Each submitted value is poured into the vessel:

- **less** than needed: the liquid stops below the mark. The owl says
  "Спробуй ще!" and explains what is missing.
- **more** than needed: the vessel overflows and spills. The owl says
  "Спробуй ще!" and explains the overflow.
- **exact**: the liquid reaches the mark. The owl says "Добре!" and the game
  moves to the next step.

A remainder `≥ divisor` is always rejected, with a hint that the divisor still
fits. When a quotient digit is 0, the multiply and subtract steps are skipped,
as on paper: write 0 and bring down the next digit.

## Structure

```
src/
  main.js                     entry point
  core/
    app.js                    shell: top bar, hub ↔ game screens, stars
    gameRegistry.js           register/list mini-games
    sound.js                  Web Audio 8-bit synth + mute (saved in localStorage)
    dom.js, storage.js, random.js, effects.js
  i18n/uk.js                  every visible string (Ukrainian) + plural helpers
  components/
    Mascot/                   pixel owl “Сова Цифринка” with moods + speech bubble
    Vessel/                   vessel with target mark, fill, overflow/spill
    NumberPicker/             −/+ buttons, numeric input, slider, “Налити!”
    TopBar/                   menu button, title, stars, sound toggle
    PixelIcon/                pixel-map → crisp SVG renderer + icon set
  screens/Hub/                game cards, mode selector, “Грати!”
  games/
    index.js                  registers active + locked (coming soon) games
    longDivision/
      engine.js               pure logic: plan, steps, validation, generation
      notation.js             German-style board model + renderer
      LongDivisionGame.js     step state machine / UI controller
      *.test.js               unit tests
```

## Adding a new mini-game

1. Create `src/games/<id>/index.js` that exports a definition:
   `{ id, title, description, icon, status: 'active', order, modes: [{ id, label, desc }], mount(container, { app, mode }) }`.
   `mount` returns `{ destroy() }`. It can use `app.sound`, `app.addStars(n)`
   and `app.showHub()`, plus the shared `Mascot`, `Vessel` and
   `NumberPicker` components.
2. Register it in `src/games/index.js`. If it replaces a "coming soon" slot,
   remove that slot from the list.
3. Put its texts in `src/i18n/uk.js`.

## Notes

- Fonts: *Press Start 2P* (headings, digits) and *Tiny5* (body text), both
  bundled locally through `@fontsource`. Both cover Ukrainian letters
  (І, Ї, Є, Ґ).
- Problem generation checks every candidate with `isProblemValid`, which
  checks quotient digits 0–9 and every remainder below the divisor. If no
  valid candidate is found, it falls back to a known-good problem, so a
  problem can never get stuck. The tests solve 3,000 generated problems per
  mode.
- `Rest` is kept as the remainder keyword (German notation, as specified).
  The board explains it in Ukrainian: "Rest = остача".

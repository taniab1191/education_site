/**
 * Контролер гри «Ділення в стовпчик».
 * Поєднує чисту логіку (engine.js), запис (notation.js), посудину,
 * поле введення та сову-компаньйона.
 */
import { el, wait } from '../../core/dom.js';
import { confetti } from '../../core/effects.js';
import { Mascot } from '../../components/Mascot/Mascot.js';
import { NumberPicker } from '../../components/NumberPicker/NumberPicker.js';
import { Vessel } from '../../components/Vessel/Vessel.js';
import { icon } from '../../components/PixelIcon/PixelIcon.js';
import { REST_WORD, scoopsWord, starsWord, t, timesWord, uk } from '../../i18n/uk.js';
import {
  TASK,
  VERDICT,
  buildPlan,
  buildTasks,
  checkAnswer,
  generateProblem,
  inputRange,
  vesselSpec,
} from './engine.js';
import { formatEquation } from './format.js';
import { buildBoardModel, renderBoard } from './notation.js';
import './longDivision.css';

const STAGES = [TASK.FIRST_PART, TASK.QUOTIENT, TASK.PRODUCT, TASK.REMAINDER, TASK.BRING_DOWN, TASK.REST];

export class LongDivisionGame {
  constructor(container, { app, mode, problem = null }) {
    this.app = app;
    this.sound = app.sound;
    this.mode = mode;
    this.container = container;
    this.busy = false;
    this.destroyed = false;
    this.buildLayout();
    this.newProblem(problem);
  }

  /* ------------------------------ Розмітка ------------------------------ */

  buildLayout() {
    const L = uk.ld;
    this.mascot = new Mascot({ scale: 7 });
    this.vessel = new Vessel();
    this.picker = new NumberPicker({
      sound: this.sound,
      onSubmit: (v) => this.submit(v),
    });

    this.problemLabel = el('div', { class: 'ld-problem' });
    this.board = el('div', { class: 'ld-board', role: 'img' });
    this.restGloss = el('div', { class: 'ld-gloss' }, L.restGloss);
    this.stepCounter = el('div', { class: 'ld-step-counter' });
    this.stepName = el('div', { class: 'ld-step-name' });
    this.prompt = el('p', { class: 'ld-prompt-text', id: 'ld-prompt', 'aria-live': 'polite' });
    this.vesselCaption = el('p', { class: 'ld-vessel-caption' });
    this.progress = el('ol', { class: 'ld-progress', 'aria-label': L.stepsTitle });
    this.stageList = el('ul', { class: 'ld-stages' });

    const ctrlBtn = (cls, ic, label, onClick) =>
      el('button', { class: `px-btn ${cls}`, type: 'button', onClick }, icon(ic, { scale: 3 }), el('span', {}, label));

    this.hintBtn = ctrlBtn('px-btn-gold', 'bulb', L.controls.hint, () => this.hint());
    this.resetBtn = ctrlBtn('', 'undo', L.controls.resetStep, () => this.resetStep());
    this.newBtn = ctrlBtn('px-btn-accent', 'refresh', L.controls.newProblem, () => {
      this.sound.click();
      this.newProblem();
      this.mascot.say(uk.ld.mascot.newProblem, 'happy', { revert: 1200 });
    });

    this.picker.input.setAttribute('aria-describedby', 'ld-prompt');

    this.overlay = el('div', { class: 'ld-overlay', hidden: true });

    this.root = el(
      'div',
      { class: 'ld' },
      el(
        'div',
        { class: 'ld-toolbar' },
        this.problemLabel,
        el('div', { class: 'ld-toolbar-buttons' }, this.hintBtn, this.resetBtn, this.newBtn),
      ),
      el(
        'section',
        { class: 'ld-left' },
        el(
          'div',
          { class: 'ld-board-panel' },
          el('div', { class: 'ld-board-title' }, L.boardTitle),
          this.board,
          this.restGloss,
        ),
        el(
          'div',
          { class: 'ld-prompt px-panel' },
          el('div', { class: 'ld-prompt-head' }, this.stepCounter, this.stepName),
          this.prompt,
          this.progress,
        ),
      ),
      el(
        'section',
        { class: 'ld-center px-panel' },
        el('h2', { class: 'px-panel-title' }, L.vesselTitle),
        this.vessel.root,
        this.vesselCaption,
        this.picker.root,
      ),
      el(
        'aside',
        { class: 'ld-right' },
        this.mascot.root,
        el('div', { class: 'ld-stages-panel px-panel' }, el('h2', { class: 'px-panel-title' }, L.stepsTitle), this.stageList),
      ),
      this.overlay,
    );
    this.container.append(this.root);
  }

  /* ------------------------------ Стан гри ------------------------------ */

  newProblem(problem = null) {
    this.hideOverlay();
    const p =
      problem ??
      generateProblem(this.mode, {
        avoid: this.plan ? { dividend: this.plan.dividend, divisor: this.plan.divisor } : null,
      });
    this.problemId = (this.problemId ?? 0) + 1; // скасовує анімації попереднього завдання
    this.plan = buildPlan(p.dividend, p.divisor);
    this.tasks = buildTasks(this.plan);
    this.index = 0;
    this.mistakes = 0;
    this.busy = false;
    this.problemLabel.replaceChildren(
      el('span', { class: 'ld-problem-label' }, `${uk.ld.problemLabel}:`),
      el('span', { class: 'ld-problem-eq' }, `${this.plan.dividend} : ${this.plan.divisor}`),
    );
    this.restGloss.hidden = this.plan.remainder === 0;
    this.renderStages();
    this.enterTask();
    this.mascot.say(t(uk.ld.mascot.start, { dividend: this.plan.dividend, d: this.plan.divisor }), 'talk', {
      revert: 2000,
    });
  }

  get task() {
    return this.tasks[this.index] ?? null;
  }

  /** Параметри для текстів поточного кроку. */
  taskParams(task = this.task) {
    const plan = this.plan;
    const b = plan.blocks[task.block];
    return {
      dividend: plan.dividend,
      d: plan.divisor,
      part: b.part,
      q: b.q,
      product: b.product,
      rem: b.remainder,
      digit: b.bringDigit,
      scoops: scoopsWord(b.q),
    };
  }

  enterTask() {
    const task = this.task;
    this.renderBoard();
    this.renderProgress();
    if (!task) return;
    const params = this.taskParams(task);
    const spec = vesselSpec(task, this.plan);
    this.spec = spec;
    this.vessel.configure({ ...spec, showBrimValue: spec.kind !== 'plain' });
    this.vesselCaption.textContent = t(uk.ld.vesselCaption[task.type], params);
    const { min, max } = inputRange(task, this.plan);
    this.picker.setRange(min, max);
    this.picker.setValue(null, { silent: true });
    this.picker.setDisabled(false);
    this.stepCounter.textContent = `${this.index + 1} / ${this.tasks.length}`;
    this.stepName.textContent = uk.ld.stageNames[task.type];
    this.prompt.textContent = t(uk.ld.prompts[task.type], params);
    this.renderStages();
    this.picker.focus();
  }

  async submit(value) {
    const task = this.task;
    if (!task || this.busy || this.destroyed) return;
    const res = checkAnswer(task, value, this.plan);
    const L = uk.ld;

    if (res.verdict === VERDICT.INVALID) {
      this.sound.buzz();
      this.mascot.say(t(L.retry[res.reason], res.params), 'sad', { revert: 3000 });
      this.picker.focus();
      return;
    }

    this.busy = true;
    const problemId = this.problemId;
    const stale = () => this.destroyed || problemId !== this.problemId;
    this.picker.setDisabled(true);
    this.sound.click();
    const fill = this.spec.fillFor(value);
    const readout =
      task.type === TASK.QUOTIENT
        ? t(L.vessel.scoopsPoured, { n: value, d: this.plan.divisor, sum: value * this.plan.divisor })
        : String(value);
    await this.vessel.pour(fill, res.verdict, {
      readout,
      onPour: (sec) => this.sound.pour(sec),
    });
    if (stale()) return;

    if (res.verdict === VERDICT.EXACT) {
      this.sound.step();
      const params = { ...res.params, times: timesWord(res.params.q ?? 0) };
      this.mascot.say(t(L.ok[res.reason], params), 'happy', { revert: 1600 });
      this.index += 1;
      this.renderBoard({ flash: true });
      await wait(1100);
      if (stale()) return;
      this.busy = false;
      if (this.index >= this.tasks.length) this.finish();
      else this.enterTask();
      return;
    }

    // Неправильно: «замало» або «перелилося»
    this.mistakes += 1;
    if (res.verdict === VERDICT.OVER) this.sound.splash();
    setTimeout(() => !this.destroyed && this.sound.buzz(), res.verdict === VERDICT.OVER ? 250 : 0);
    this.mascot.say(t(L.retry[res.reason], res.params), 'sad', { revert: 3600 });
    this.busy = false;
    this.picker.setDisabled(false);
    this.picker.focus();
  }

  hint() {
    const task = this.task;
    if (!task) return;
    this.sound.click();
    const params = this.taskParams(task);
    const d = this.plan.divisor;
    if (task.type === TASK.QUOTIENT) {
      const items = [];
      for (let k = 1; k <= 9; k += 1) {
        items.push(`${k}·${d}=${k * d}`);
        if (k * d > params.part) break;
      }
      params.table = items.join(', ');
    }
    if (task.type === TASK.PRODUCT) {
      params.chain = `${Array(params.q).fill(d).join(' + ')} = ?`;
    }
    this.mascot.say(t(uk.ld.hints[task.type], params), 'think', { revert: 4000 });
  }

  resetStep() {
    if (this.busy || !this.task) return;
    this.sound.click();
    this.vessel.reset();
    this.picker.setValue(null, { silent: true });
    this.picker.focus();
    this.mascot.say(uk.ld.mascot.resetStep, 'talk', { revert: 1200 });
  }

  finish() {
    const plan = this.plan;
    const L = uk.ld.done;
    const equation = formatEquation(plan);
    this.renderBoard();
    this.renderProgress();
    this.renderStages();
    this.picker.setDisabled(true);
    this.stepName.textContent = L.title;
    this.stepCounter.textContent = `${this.tasks.length} / ${this.tasks.length}`;
    this.prompt.textContent = t(L.solved, { equation });

    // Візуальний зв'язок остачі з посудиною: остача не наповнює ще один ківш.
    if (plan.remainder > 0) {
      this.vessel.configure({ kind: 'leftover', capacity: plan.divisor, target: plan.remainder, scoop: plan.divisor, showBrimValue: true });
      this.vessel.show(plan.remainder, { readout: `${REST_WORD} ${plan.remainder}` });
      this.vesselCaption.textContent = t(uk.ld.vesselCaption.rest, { d: plan.divisor });
    }

    const stars = this.mistakes === 0 ? 3 : this.mistakes <= 2 ? 2 : 1;
    this.sound.success();
    this.app.addStars(stars);
    this.mascot.say(
      plan.remainder > 0 ? t(L.mascotFinal, { equation }) : L.mascotFinalExact,
      'happy',
      { revert: 0 },
    );
    confetti();
    this.showOverlay(stars);
  }

  /* ------------------------------ Рендер ------------------------------ */

  renderBoard({ flash = false } = {}) {
    const model = buildBoardModel(this.plan, this.tasks, this.index);
    const grid = renderBoard(model);
    if (flash) grid.classList.add('flash');
    this.board.replaceChildren(grid);
    this.board.setAttribute(
      'aria-label',
      model.finished ? formatEquation(this.plan) : `${this.plan.dividend} : ${this.plan.divisor} = ${model.quotient.join('') || '?'}`,
    );
  }

  renderProgress() {
    this.progress.replaceChildren(
      ...this.tasks.map((task, i) =>
        el('li', {
          class: `ld-progress-seg ${i < this.index ? 'is-done' : i === this.index ? 'is-active' : ''}`,
          title: uk.ld.stageNames[task.type],
        }),
      ),
    );
  }

  renderStages() {
    const current = this.task?.type ?? null;
    const used = new Set(this.tasks.map((t2) => t2.type));
    this.stageList.replaceChildren(
      ...STAGES.filter((s) => used.has(s)).map((s) =>
        el(
          'li',
          { class: `ld-stage ${s === current ? 'is-active' : ''}`, 'aria-current': s === current ? 'step' : null },
          el('span', { class: 'ld-stage-dot', 'aria-hidden': 'true' }),
          uk.ld.stageNames[s],
        ),
      ),
    );
  }

  showOverlay(stars) {
    const L = uk.ld.done;
    const plan = this.plan;
    const eq = el(
      'div',
      { class: 'ld-result-eq' },
      `${plan.dividend} : ${plan.divisor} = ${plan.quotient}`,
      plan.remainder > 0
        ? el('span', { class: 'ld-result-rest' }, ` ${REST_WORD} `, el('b', {}, String(plan.remainder)))
        : null,
    );
    const starRow = el(
      'div',
      { class: 'ld-result-stars', 'aria-label': `${stars} ${starsWord(stars)}` },
      ...[0, 1, 2].map((i) =>
        el('span', { class: `ld-result-star ${i < stars ? 'is-on' : ''}` }, icon('star', { scale: 6 })),
      ),
    );
    const nextBtn = el(
      'button',
      {
        class: 'px-btn px-btn-primary',
        type: 'button',
        onClick: () => {
          this.sound.click();
          this.newProblem();
        },
      },
      icon('play', { scale: 3 }),
      el('span', {}, L.next),
    );
    const menuBtn = el(
      'button',
      {
        class: 'px-btn',
        type: 'button',
        onClick: () => {
          this.sound.click();
          this.app.showHub();
        },
      },
      icon('back', { scale: 3 }),
      el('span', {}, L.menu),
    );
    const message =
      this.mistakes === 0
        ? L.perfect
        : t(L.good, { n: this.mistakes, stars, starsWord: starsWord(stars) });
    this.overlay.replaceChildren(
      el(
        'div',
        { class: 'ld-result px-panel', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'ld-result-title' },
        el('h2', { class: 'ld-result-title', id: 'ld-result-title' }, L.title),
        eq,
        starRow,
        el('p', { class: 'ld-result-msg' }, message),
        el('div', { class: 'ld-result-buttons' }, nextBtn, menuBtn),
      ),
    );
    this.overlay.hidden = false;
    setTimeout(() => nextBtn.focus(), 50);
  }

  hideOverlay() {
    this.overlay.hidden = true;
    this.overlay.replaceChildren();
  }

  destroy() {
    this.destroyed = true;
    this.mascot.destroy();
    this.root.remove();
  }
}

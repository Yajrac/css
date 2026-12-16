// Renders every screen. HTML templates only, no game logic.
import { PASSING_PERCENT } from './quiz.js';

const LETTERS = ['A', 'B', 'C', 'D'];

// Color of each set's chip (full class names so Tailwind can find them)
const ACCENTS = {
  'set-a': 'border-sky-400-a50 bg-sky-400-a10 text-sky-300',
  'set-b': 'border-emerald-400-a50 bg-emerald-400-a10 text-emerald-300',
  'set-c': 'border-amber-400-a50 bg-amber-400-a10 text-amber-300',
  'set-d': 'border-rose-400-a50 bg-rose-400-a10 text-rose-300',
  'set-e': 'border-violet-400-a50 bg-violet-400-a10 text-violet-300',
};

/* ---------- Shared styles ---------- */

const panel = 'rounded-xl border border-slate-800 bg-slate-900-a80 backdrop-blur-sm';
const label = 'font-mono text-xs font-semibold uppercase tracking-[0.2em]';
const btnBase =
  'inline-flex w-full items-center justify-center gap-2 rounded-lg px-6 py-3 font-mono text-sm font-bold uppercase tracking-wider transition focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950 sm:w-auto';
const btnPrimary = `${btnBase} glow-cyan bg-cyan-400 text-slate-950 hover:bg-cyan-300 focus-visible:ring-cyan-300`;
const btnSecondary = `${btnBase} border border-slate-700 bg-slate-900 text-slate-300 hover:border-cyan-400-a60 hover:text-cyan-300 focus-visible:ring-cyan-400`;

function esc(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatDate(iso) {
  return new Date(iso).toLocaleString('en-PH', { dateStyle: 'medium', timeStyle: 'short' });
}

function pad(n) {
  return String(n).padStart(2, '0');
}

// Terminal-style heading: "> Title_"
function prompt(text) {
  return `<span class="font-mono text-2xl font-bold text-slate-100 sm:text-3xl">
    <span class="text-cyan-400">&gt;</span> ${esc(text)}<span class="cursor-blink text-cyan-400">_</span>
  </span>`;
}

// quiet: true = no animation and no scroll to top (used when selecting a choice)
function mount(app, html, { quiet = false } = {}) {
  app.innerHTML = `<div class="${quiet ? '' : 'screen'}">${html}</div>`;
  if (!quiet) window.scrollTo({ top: 0 });
}

/* ---------- Confirmation modal ---------- */

export function isModalOpen() {
  return document.querySelector('[data-modal-root]') !== null;
}

// Opens a modal. Resolves with the data-modal value of the clicked button,
// or null when cancelled (Cancel, Esc or a click on the backdrop).
function openModal(content) {
  return new Promise((resolve) => {
    const root = document.createElement('div');
    root.setAttribute('data-modal-root', '');
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-labelledby', 'modal-title');
    root.className = 'fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center';

    root.innerHTML = `
      <div data-modal="cancel" class="modal-backdrop absolute inset-0 bg-slate-950-a75 backdrop-blur-sm"></div>
      <div class="modal-panel relative w-full max-w-sm rounded-xl border border-slate-700 bg-slate-900 p-6 text-center shadow-2xl">
        ${content}
      </div>`;

    const previousFocus = document.activeElement;

    function close(result) {
      document.removeEventListener('keydown', onKey, true);
      document.body.classList.remove('overflow-hidden');
      root.remove();
      previousFocus?.focus?.();
      resolve(result);
    }

    function onKey(e) {
      if (e.key === 'Escape') {
        e.preventDefault();
        close(null);
      } else if (e.key === 'Tab') {
        // Keep focus inside the modal
        const buttons = [...root.querySelectorAll('button')];
        const i = buttons.indexOf(document.activeElement);
        const nextIndex = e.shiftKey ? (i <= 0 ? buttons.length - 1 : i - 1) : (i + 1) % buttons.length;
        e.preventDefault();
        buttons[nextIndex].focus();
      }
    }

    root.addEventListener('click', (e) => {
      const el = e.target.closest('[data-modal]');
      if (el) close(el.dataset.modal === 'cancel' ? null : el.dataset.modal);
    });
    document.addEventListener('keydown', onKey, true);

    document.body.classList.add('overflow-hidden');
    document.body.appendChild(root);
    root.querySelector('button[data-modal="cancel"]').focus();
  });
}

const modalBtn =
  'rounded-lg px-4 py-3 font-mono text-sm font-bold uppercase tracking-wider transition focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900';
const modalCancel = `${modalBtn} border border-slate-700 bg-slate-800 text-slate-300 hover:border-cyan-400-a60 hover:text-cyan-300 focus-visible:ring-cyan-400`;

// Replacement for the browser's confirm(). Returns Promise<boolean>.
export async function confirmModal({ title, message, confirmText = 'Yes', cancelText = 'Cancel', danger = false }) {
  const confirmCls = danger
    ? 'glow-red bg-rose-400 text-slate-950 hover:bg-rose-300 focus-visible:ring-rose-300'
    : 'glow-cyan bg-cyan-400 text-slate-950 hover:bg-cyan-300 focus-visible:ring-cyan-300';
  const iconCls = danger
    ? 'border-rose-400-a50 bg-rose-400-a10 text-rose-300'
    : 'border-amber-400-a50 bg-amber-400-a10 text-amber-300';

  const result = await openModal(`
    <div class="mx-auto grid size-12 place-items-center rounded-lg border font-mono text-xl font-bold ${iconCls}">!</div>
    <h2 id="modal-title" class="mt-4 font-mono text-lg font-bold text-slate-100">${esc(title)}</h2>
    <p class="mt-2 text-slate-400">${esc(message)}</p>
    <div class="mt-6 flex flex-col-reverse gap-3 sm:flex-row">
      <button type="button" data-modal="cancel" class="${modalCancel} flex-1">${esc(cancelText)}</button>
      <button type="button" data-modal="ok" class="${modalBtn} flex-1 ${confirmCls}">${esc(confirmText)}</button>
    </div>`);
  return result === 'ok';
}

// Asks for the question order before a set starts. Resolves 'random', 'ordered' or null.
export function orderModal(set) {
  const option = (value, name, description) => `
    <button type="button" data-modal="${value}"
      class="w-full rounded-lg border border-slate-700 bg-slate-900 p-4 text-left transition hover:border-cyan-400 hover:bg-cyan-400-a10 focus:outline-none focus-visible:border-cyan-400">
      <span class="block font-mono font-bold text-cyan-300">${name}</span>
      <span class="mt-1 block text-sm text-slate-400">${description}</span>
    </button>`;

  return openModal(`
    <h2 id="modal-title" class="font-mono text-lg font-bold text-slate-100">${esc(set.title)}</h2>
    <p class="mt-2 text-slate-400">How do you want the questions?</p>
    <div class="mt-5 space-y-3">
      ${option('random', 'Random', 'Questions are shuffled every time.')}
      ${option('ordered', 'In order', `Questions 1 to ${set.questions.length}, same order as the reviewer.`)}
    </div>
    <button type="button" data-modal="cancel" class="${modalCancel} mt-5 w-full">Cancel</button>`);
}

/* ---------- Loading / Error ---------- */

export function renderLoading(app) {
  mount(
    app,
    `<p class="py-20 text-center font-mono text-sm text-cyan-300">
      Loading questions<span class="cursor-blink">_</span>
    </p>`
  );
}

export function renderError(app, message) {
  mount(
    app,
    `<div class="mx-auto max-w-xl rounded-xl border border-rose-400-a40 bg-slate-900-a80 p-6 text-center sm:p-8">
      <p class="font-mono text-lg font-bold text-rose-400">ERR: something went wrong</p>
      <p class="mt-2 text-slate-400">${esc(message)}</p>
    </div>`
  );
}

/* ---------- Home ---------- */

function statTile(value, name, accent = 'text-slate-100') {
  return `
    <div class="${panel} p-4 sm:p-5">
      <p class="font-mono text-2xl font-bold tabular-nums sm:text-3xl ${accent}">${value}</p>
      <p class="mt-1 ${label} text-[10px] text-slate-500 sm:text-xs">${name}</p>
    </div>`;
}

function renderStats(stats) {
  const hasData = stats.taken > 0;
  const pctColor = (p) => (p >= PASSING_PERCENT ? 'text-emerald-400' : 'text-amber-400');
  return `
    <div>
      <div class="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        ${statTile(stats.taken, 'Quizzes taken', 'text-cyan-300')}
        ${statTile(hasData ? `${stats.average}%` : '--', 'Average score', hasData ? pctColor(stats.average) : 'text-slate-600')}
        ${statTile(hasData ? `${stats.best}%` : '--', 'Best score', hasData ? pctColor(stats.best) : 'text-slate-600')}
        ${statTile(`${stats.setsPassed}/${stats.setCount}`, 'Sets passed', stats.setsPassed === stats.setCount ? 'text-emerald-400' : 'text-slate-100')}
      </div>
    </div>`;
}

export function renderHome(app, sets, best, stats) {
  const totalQuestions = sets.reduce((sum, s) => sum + s.questions.length, 0);

  const setCards = sets
    .map((set) => {
      const b = best[set.id];
      const passed = b && b.percent >= PASSING_PERCENT;
      const letter = set.id.slice(-1).toUpperCase();
      return `
      <button type="button" data-action="start-set" data-set="${set.id}"
        class="${panel} group flex w-full flex-col items-stretch p-5 text-left transition hover:-translate-y-0.5 hover:border-cyan-400-a60 focus:outline-none focus-visible:border-cyan-400">
        <div class="flex items-center gap-3">
          <span class="grid size-11 shrink-0 place-items-center rounded-md border font-mono text-lg font-extrabold ${ACCENTS[set.id] ?? 'border-slate-600 text-slate-300'}">${letter}</span>
          <div>
            <h2 class="font-mono font-bold text-slate-100">${esc(set.title)}</h2>
            <p class="font-mono text-xs text-slate-500">${set.questions.length} questions</p>
          </div>
          <span class="ml-auto font-mono text-slate-600 transition group-hover:translate-x-1 group-hover:text-cyan-400">&gt;&gt;</span>
        </div>
        <div class="mt-4 border-t border-slate-800 pt-3">
          <div class="flex items-center justify-between font-mono text-xs">
            <span class="uppercase tracking-wider text-slate-500">Best score</span>
            <span class="font-bold ${b ? (passed ? 'text-emerald-400' : 'text-amber-400') : 'text-slate-600'}">${b ? `${b.percent}% (${b.score}/${b.total})` : 'Not yet'}</span>
          </div>
          <div class="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-800">
            <div class="h-full rounded-full ${passed ? 'bg-emerald-400' : 'bg-amber-400'}" style="width: ${b ? b.percent : 0}%"></div>
          </div>
        </div>
      </button>`;
    })
    .join('');

  const challengeBest = best.challenge;
  const countBtn =
    'rounded-lg border border-cyan-400-a40 bg-slate-950-a60 px-2 py-3 font-mono text-sm font-bold text-cyan-300 transition hover:bg-cyan-400 hover:text-slate-950 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 sm:px-5';

  mount(
    app,
    `<section class="space-y-10">
      ${renderStats(stats)}

      <div>
        <h1>${prompt('Choose a Set')}</h1>
        <p class="mt-2 text-sm text-slate-400">TESDA Computer Systems Servicing NC II reviewer · Passing: <span class="font-mono text-cyan-300">${PASSING_PERCENT}%</span></p>
        <div class="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">${setCards}</div>
      </div>

      <div class="rounded-xl border border-cyan-400-a40 bg-slate-900-a90 p-6 sm:p-8">
        <div class="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p class="${label} text-cyan-400">Challenge Mode</p>
            <h2 class="mt-2 font-mono text-xl font-bold text-slate-100 sm:text-2xl">Mixed questions from every set</h2>
            <p class="mt-1 text-slate-400">Random questions from all ${totalQuestions} questions across every set.</p>
          </div>
          <p class="font-mono text-xs uppercase tracking-wider text-slate-500">Best: <span class="font-bold ${challengeBest ? 'text-cyan-300' : 'text-slate-600'}">${challengeBest ? `${challengeBest.percent}%` : 'Not yet'}</span></p>
        </div>
        <p class="mt-6 ${label} text-slate-500">How many questions?</p>
        <div class="mt-3 grid grid-cols-3 gap-3 sm:flex">
          <button type="button" data-action="start-challenge" data-count="20" class="${countBtn}">20</button>
          <button type="button" data-action="start-challenge" data-count="50" class="${countBtn}">50</button>
          <button type="button" data-action="start-challenge" data-count="all" class="${countBtn}">All (${totalQuestions})</button>
        </div>
      </div>

      <div id="offline-panel" aria-live="polite"></div>
    </section>`
  );
}

// Updates only the offline panel on Home. Does nothing on the other screens.
export function renderOfflinePanel({ name, done, total }) {
  const root = document.getElementById('offline-panel');
  if (!root) return;

  const button = (action, text, cls) =>
    `<button type="button" data-action="${action}" class="${cls} shrink-0">${text}</button>`;
  const views = {
    idle: ['Play without internet', 'Save the game and all questions on this device.', button('offline-download', 'Download for offline', btnSecondary)],
    downloading: ['Downloading...', `${done} of ${total} files`, ''],
    ready: ['✓ Ready offline', 'Open this same link even without internet.', button('offline-remove', 'Remove', btnSecondary)],
    error: ['Download failed', 'Check your internet connection and try again.', button('offline-download', 'Try again', btnPrimary)],
    unsupported: ['Offline mode not available', 'Open this link in Chrome or Safari, not inside another app.', ''],
  };
  const [title, message, action] = views[name];
  const color = { ready: 'text-emerald-400', error: 'text-rose-400' }[name] ?? 'text-slate-100';

  root.innerHTML = `
    <div class="${panel} p-5 sm:p-6">
      <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 class="font-mono font-bold ${color}">${title}</h2>
          <p class="mt-1 text-sm text-slate-400">${message}</p>
        </div>
        ${action}
      </div>
      ${
        name === 'downloading'
          ? `<div class="mt-4 h-1.5 overflow-hidden rounded-full bg-slate-800">
              <div class="h-full rounded-full bg-cyan-400" style="width: ${Math.round((done / total) * 100)}%"></div>
            </div>`
          : ''
      }
    </div>`;
}

/* ---------- Quiz ---------- */

function choiceClasses(i, question, answered, selected, pending) {
  const base = 'flex w-full items-start gap-3 rounded-lg border p-4 text-left transition';
  const badge = 'grid size-7 shrink-0 place-items-center rounded border font-mono text-sm font-bold';
  const tag = 'ml-auto shrink-0 self-center rounded px-2 py-0.5 font-mono text-[10px] font-extrabold tracking-wider text-slate-950';

  // Selected but not submitted yet
  if (!answered && i === pending) {
    return {
      btn: `${base} glow-cyan border-cyan-400 bg-cyan-400-a10 font-semibold text-cyan-50 focus:outline-none`,
      badge: `${badge} border-cyan-400 bg-cyan-400 text-slate-950`,
    };
  }
  if (!answered) {
    return {
      btn: `${base} border-slate-700 bg-slate-900-a60 text-slate-200 hover:border-cyan-400-a60 hover:bg-cyan-400-a5 focus:outline-none focus-visible:border-cyan-400`,
      badge: `${badge} border-slate-600 text-slate-400`,
    };
  }
  // Correct answer: always green (even if you picked a wrong one)
  if (i === question.answer) {
    return {
      btn: `${base} glow-green border-emerald-400 bg-emerald-400-a10 font-semibold text-emerald-50`,
      badge: `${badge} border-emerald-400 bg-emerald-400 text-slate-950`,
      icon: '✓',
      tag: `<span class="${tag} bg-emerald-400">CORRECT</span>`,
    };
  }
  // Your wrong pick: red
  if (i === selected) {
    return {
      btn: `${base} glow-red border-rose-400 bg-rose-400-a10 font-semibold text-rose-50`,
      badge: `${badge} border-rose-400 bg-rose-400 text-slate-950`,
      icon: '✗',
      tag: `<span class="${tag} bg-rose-400">YOUR ANSWER</span>`,
    };
  }
  return {
    btn: `${base} border-slate-800 bg-slate-900-a40 text-slate-500 opacity-60`,
    badge: `${badge} border-slate-700 text-slate-600`,
  };
}

export function renderQuiz(app, quiz, { quiet = false } = {}) {
  const question = quiz.questions[quiz.index];
  const total = quiz.questions.length;
  const answered = quiz.answers.length > quiz.index;
  const last = answered ? quiz.answers[quiz.index] : null;
  const progress = Math.round(((quiz.index + (answered ? 1 : 0)) / total) * 100);
  const isLast = quiz.index === total - 1;

  const choices = question.choices
    .map((text, i) => {
      const cls = choiceClasses(i, question, answered, last?.selected, quiz.pending);
      return `
      <button type="button" data-action="select" data-index="${i}" class="${cls.btn}" ${answered ? 'disabled' : ''}
        aria-pressed="${!answered && i === quiz.pending}">
        <span class="${cls.badge}">${cls.icon ?? LETTERS[i]}</span>
        <span class="pt-0.5">${esc(text)}</span>
        ${cls.tag ?? ''}
      </button>`;
    })
    .join('');

  const footer = 'mt-6 flex flex-col gap-4 border-t border-slate-800 pt-5 sm:flex-row sm:items-center sm:justify-between';
  const feedback = answered
    ? `<div class="${footer}">
        ${
          last.correct
            ? `<p class="rounded-lg border border-emerald-400-a40 bg-emerald-400-a10 px-4 py-3 font-mono font-bold text-emerald-300">✓ Correct!</p>`
            : `<p class="rounded-lg border border-rose-400-a40 bg-rose-400-a10 px-4 py-3 text-rose-200"><span class="font-mono font-bold text-rose-300">✗ Wrong.</span> The correct answer is <strong class="text-emerald-300">${esc(question.choices[question.answer])}</strong></p>`
        }
        <button type="button" data-action="next" class="${btnPrimary} shrink-0">${isLast ? 'See Results' : 'Next &gt;'}</button>
      </div>`
    : `<div class="${footer}">
        <p class="hidden font-mono text-xs text-slate-500 sm:block">Tip: press 1–4 or A–D to select, Enter to submit.</p>
        <p class="text-center font-mono text-xs text-slate-400 sm:hidden">${quiz.pending === null ? 'Select an answer' : 'Tap Submit to check your answer'}</p>
        <button type="button" data-action="submit" ${quiz.pending === null ? 'disabled' : ''}
          class="${btnPrimary} shrink-0 disabled:bg-slate-800 disabled:text-slate-500 disabled:shadow-none">Submit</button>
      </div>`;

  mount(
    app,
    `<section class="mx-auto max-w-3xl">
      <div class="mb-3 flex items-center justify-between gap-3">
        <button type="button" data-action="quit" class="rounded-md px-2 py-1 font-mono text-xs font-semibold uppercase tracking-wider text-slate-400 transition hover:bg-rose-400-a10 hover:text-rose-300">&lt; Quit</button>
        <span class="truncate font-mono text-sm font-bold text-cyan-300">${esc(quiz.title)}</span>
        <div class="flex shrink-0 items-center gap-2 font-mono text-sm font-bold">
          <span class="rounded border border-emerald-400-a40 bg-emerald-400-a10 px-2.5 py-1 text-emerald-300" title="Correct">✓ ${quiz.score}</span>
          <span class="rounded border border-rose-400-a40 bg-rose-400-a10 px-2.5 py-1 text-rose-300" title="Wrong">✗ ${quiz.answers.length - quiz.score}</span>
        </div>
      </div>

      <div class="flex items-center gap-3">
        <div class="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-800">
          <div class="glow-cyan h-full rounded-full bg-cyan-400 transition-all duration-300" style="width: ${progress}%"></div>
        </div>
        <span class="shrink-0 font-mono text-xs font-bold tabular-nums text-slate-400">${pad(quiz.answers.length)}/${pad(total)}</span>
      </div>

      <div class="${panel} mt-5 p-5 sm:p-8">
        <p class="${label} text-cyan-400-a80">
          Question ${pad(quiz.index + 1)}${question.source ? ` <span class="text-slate-500">· ${esc(question.source)}</span>` : ''}
        </p>
        <h2 class="mt-3 text-lg font-semibold leading-snug text-slate-100 sm:text-xl">${esc(question.q)}</h2>
        <div class="mt-6 grid gap-3 sm:grid-cols-2">${choices}</div>
        ${feedback}
      </div>
    </section>`,
    { quiet }
  );

  if (answered) {
    app.querySelector('[data-action="next"]')?.focus();
  } else if (quiz.pending !== null) {
    // Keep focus on the selected choice without moving the screen
    app.querySelector(`[data-action="select"][data-index="${quiz.pending}"]`)?.focus({ preventScroll: true });
  }
}

/* ---------- Results ---------- */

export function renderResults(app, result, isNewBest) {
  const wrongList = result.wrong.length
    ? `<ol class="mt-4 space-y-3">
        ${result.wrong
          .map(
            (w, i) => `
          <li class="rounded-lg border border-slate-800 bg-slate-950-a50 p-4">
            <p class="font-medium text-slate-100"><span class="font-mono text-slate-500">${pad(i + 1)}.</span> ${esc(w.q)}</p>
            ${w.source ? `<p class="mt-1 font-mono text-[10px] uppercase tracking-wider text-slate-500">${esc(w.source)}</p>` : ''}
            <p class="mt-3 text-sm text-rose-300"><span class="font-mono text-xs font-bold">✗ YOUR ANSWER:</span> ${esc(w.yourAnswer)}</p>
            <p class="mt-1 text-sm text-emerald-300"><span class="font-mono text-xs font-bold">✓ CORRECT:</span> ${esc(w.correctAnswer)}</p>
          </li>`
          )
          .join('')}
      </ol>`
    : `<p class="mt-3 font-mono text-emerald-400">Perfect! You got everything right. 🎉</p>`;

  const color = result.passed ? 'text-emerald-400' : 'text-rose-400';

  mount(
    app,
    `<section class="mx-auto max-w-3xl space-y-6">
      <div class="${panel} p-6 text-center sm:p-10">
        <p class="${label} text-cyan-400-a80">${esc(result.title)} complete</p>
        <p class="text-glow mt-4 font-mono text-6xl font-extrabold sm:text-7xl ${color}">${result.percent}%</p>
        <p class="mt-3 font-mono text-sm text-slate-400">${result.score} / ${result.total} correct</p>
        <div class="mt-5 flex flex-wrap justify-center gap-2 font-mono text-xs font-bold uppercase tracking-wider">
          <span class="rounded border px-3 py-1 ${result.passed ? 'border-emerald-400-a40 bg-emerald-400-a10 text-emerald-300' : 'border-rose-400-a40 bg-rose-400-a10 text-rose-300'}">
            ${result.passed ? 'Passed' : 'Needs more review'}
          </span>
          ${isNewBest ? `<span class="rounded border border-amber-400-a40 bg-amber-400-a10 px-3 py-1 text-amber-300">★ New best score!</span>` : ''}
        </div>
        <div class="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <button type="button" data-action="retry" class="${btnPrimary}">Retry</button>
          <button type="button" data-action="home" class="${btnSecondary}">Home</button>
        </div>
      </div>

      <div class="${panel} p-5 sm:p-8">
        <h3 class="${label} text-cyan-400-a80">Wrong answers (${result.wrong.length})</h3>
        ${wrongList}
      </div>
    </section>`
  );
}

/* ---------- History ---------- */

export function renderHistory(app, history) {
  const list = history.length
    ? `<ul class="divide-y divide-slate-800">
        ${history
          .map((h) => {
            const passed = h.percent >= PASSING_PERCENT;
            return `
          <li class="flex items-center justify-between gap-4 py-4">
            <div class="min-w-0">
              <p class="truncate font-mono font-bold text-slate-100">${esc(h.title)}</p>
              <p class="font-mono text-xs text-slate-500">${formatDate(h.date)}</p>
            </div>
            <div class="flex shrink-0 items-center gap-3 font-mono">
              <span class="hidden text-xs text-slate-500 sm:inline">${h.score}/${h.total}</span>
              <span class="rounded border px-3 py-1 text-sm font-bold ${passed ? 'border-emerald-400-a40 bg-emerald-400-a10 text-emerald-300' : 'border-rose-400-a40 bg-rose-400-a10 text-rose-300'}">${h.percent}%</span>
            </div>
          </li>`;
          })
          .join('')}
      </ul>`
    : `<p class="py-10 text-center font-mono text-sm text-slate-500">No quizzes finished yet. Go play one!</p>`;

  mount(
    app,
    `<section class="mx-auto max-w-3xl">
      <div class="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1>${prompt('History')}</h1>
          <p class="mt-1 font-mono text-xs text-slate-500">${history.length} saved ${history.length === 1 ? 'quiz' : 'quizzes'}</p>
        </div>
        ${history.length ? `<button type="button" data-action="clear-history" class="rounded-md border border-rose-400-a40 px-3 py-2 font-mono text-xs font-bold uppercase tracking-wider text-rose-300 transition hover:bg-rose-400-a10">Clear all</button>` : ''}
      </div>
      <div class="${panel} px-5 sm:px-8">${list}</div>
    </section>`
  );
}

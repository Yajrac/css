// Pag-render ng bawat screen. Puro HTML templates lang dito, walang game logic.
import { PASSING_PERCENT } from './quiz.js';

const LETTERS = ['A', 'B', 'C', 'D'];

// Kulay ng bawat set card (buong class name para makita ng Tailwind)
const ACCENTS = {
  'set-a': 'bg-sky-500',
  'set-b': 'bg-emerald-500',
  'set-c': 'bg-amber-500',
  'set-d': 'bg-rose-500',
  'set-e': 'bg-violet-500',
};

const btnPrimary =
  'inline-flex w-full items-center justify-center rounded-xl bg-indigo-600 px-6 py-3 font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 sm:w-auto';
const btnSecondary =
  'inline-flex w-full items-center justify-center rounded-xl bg-white px-6 py-3 font-semibold text-slate-700 shadow-sm ring-1 ring-slate-300 transition hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 sm:w-auto';
const card = 'rounded-2xl bg-white shadow-sm ring-1 ring-slate-200';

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

function mount(app, html) {
  app.innerHTML = `<div class="screen">${html}</div>`;
  window.scrollTo({ top: 0 });
}

/* ---------- Confirmation modal ---------- */

export function isModalOpen() {
  return document.querySelector('[data-modal-root]') !== null;
}

// Pamalit sa confirm() ng browser. Nagbabalik ng Promise<boolean>.
export function confirmModal({ title, message, confirmText = 'Yes', cancelText = 'Cancel', danger = false }) {
  return new Promise((resolve) => {
    const root = document.createElement('div');
    root.setAttribute('data-modal-root', '');
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-labelledby', 'modal-title');
    root.className = 'fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center';

    const confirmCls = danger
      ? 'bg-rose-600 hover:bg-rose-700 focus-visible:ring-rose-500'
      : 'bg-indigo-600 hover:bg-indigo-700 focus-visible:ring-indigo-500';

    root.innerHTML = `
      <div data-modal="cancel" class="modal-backdrop absolute inset-0 bg-slate-900/50 backdrop-blur-sm"></div>
      <div class="modal-panel relative w-full max-w-sm rounded-2xl bg-white p-6 text-center shadow-2xl">
        <div class="mx-auto grid size-12 place-items-center rounded-full text-xl font-bold ${danger ? 'bg-rose-100 text-rose-600' : 'bg-amber-100 text-amber-600'}">!</div>
        <h2 id="modal-title" class="mt-4 text-lg font-semibold text-slate-900">${esc(title)}</h2>
        <p class="mt-2 text-slate-600">${esc(message)}</p>
        <div class="mt-6 flex flex-col-reverse gap-3 sm:flex-row">
          <button type="button" data-modal="cancel" class="flex-1 rounded-xl bg-white px-4 py-3 font-semibold text-slate-700 ring-1 ring-slate-300 transition hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500">${esc(cancelText)}</button>
          <button type="button" data-modal="ok" class="flex-1 rounded-xl px-4 py-3 font-semibold text-white shadow-sm transition focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ${confirmCls}">${esc(confirmText)}</button>
        </div>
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
        close(false);
      } else if (e.key === 'Tab') {
        // Panatilihin ang focus sa loob ng modal
        const buttons = [...root.querySelectorAll('button')];
        const i = buttons.indexOf(document.activeElement);
        const nextIndex = e.shiftKey ? (i <= 0 ? buttons.length - 1 : i - 1) : (i + 1) % buttons.length;
        e.preventDefault();
        buttons[nextIndex].focus();
      }
    }

    root.addEventListener('click', (e) => {
      const el = e.target.closest('[data-modal]');
      if (el) close(el.dataset.modal === 'ok');
    });
    document.addEventListener('keydown', onKey, true);

    document.body.classList.add('overflow-hidden');
    document.body.appendChild(root);
    root.querySelector('button[data-modal="cancel"]').focus();
  });
}

/* ---------- Loading / Error ---------- */

export function renderLoading(app) {
  mount(app, `<p class="py-20 text-center text-slate-500">Nilo-load ang mga tanong…</p>`);
}

export function renderError(app, message) {
  mount(
    app,
    `<div class="${card} mx-auto max-w-xl p-6 text-center sm:p-8">
      <p class="text-lg font-semibold text-rose-600">May problema</p>
      <p class="mt-2 text-slate-600">${esc(message)}</p>
    </div>`
  );
}

/* ---------- Home ---------- */

function statTile(value, label, accent = 'text-slate-900') {
  return `
    <div class="${card} p-4 sm:p-5">
      <p class="text-2xl font-bold tabular-nums sm:text-3xl ${accent}">${value}</p>
      <p class="mt-1 text-sm text-slate-500">${label}</p>
    </div>`;
}

function renderStats(stats) {
  const hasData = stats.taken > 0;
  const pctColor = (p) => (p >= PASSING_PERCENT ? 'text-emerald-600' : 'text-amber-600');
  return `
    <div>
      <h2 class="mb-3 text-sm font-semibold uppercase tracking-wider text-slate-500">Your Stats</h2>
      <div class="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        ${statTile(stats.taken, 'Quizzes taken')}
        ${statTile(hasData ? `${stats.average}%` : '—', 'Average score', hasData ? pctColor(stats.average) : 'text-slate-400')}
        ${statTile(hasData ? `${stats.best}%` : '—', 'Best score', hasData ? pctColor(stats.best) : 'text-slate-400')}
        ${statTile(`${stats.setsPassed} / ${stats.setCount}`, 'Sets passed', stats.setsPassed === stats.setCount ? 'text-emerald-600' : 'text-slate-900')}
      </div>
    </div>`;
}

export function renderHome(app, sets, best, stats) {
  const totalQuestions = sets.reduce((sum, s) => sum + s.questions.length, 0);

  const setCards = sets
    .map((set) => {
      const b = best[set.id];
      const letter = set.id.slice(-1).toUpperCase();
      return `
      <button type="button" data-action="start-set" data-set="${set.id}"
        class="${card} group flex flex-col p-5 text-left transition hover:-translate-y-0.5 hover:shadow-md hover:ring-indigo-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500">
        <div class="flex items-center gap-3">
          <span class="grid size-11 shrink-0 place-items-center rounded-xl ${ACCENTS[set.id] ?? 'bg-slate-500'} text-lg font-bold text-white">${letter}</span>
          <div>
            <h2 class="font-semibold text-slate-900">${esc(set.title)}</h2>
            <p class="text-sm text-slate-500">${set.questions.length} tanong</p>
          </div>
          <span class="ml-auto text-slate-300 transition group-hover:translate-x-1 group-hover:text-indigo-500">→</span>
        </div>
        <div class="mt-4 border-t border-slate-100 pt-3 text-sm">
          <div class="flex items-center justify-between">
            <span class="text-slate-500">Best score</span>
            <span class="font-semibold ${b ? (b.percent >= PASSING_PERCENT ? 'text-emerald-600' : 'text-amber-600') : 'text-slate-400'}">${b ? `${b.percent}% (${b.score}/${b.total})` : 'Wala pa'}</span>
          </div>
          <div class="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
            <div class="h-full rounded-full ${b && b.percent >= PASSING_PERCENT ? 'bg-emerald-500' : 'bg-amber-400'}" style="width: ${b ? b.percent : 0}%"></div>
          </div>
        </div>
      </button>`;
    })
    .join('');

  const challengeBest = best.challenge;
  const countBtn =
    'rounded-xl bg-white/15 px-2 py-3 text-sm font-semibold sm:px-4 sm:text-base text-white ring-1 ring-white/30 transition hover:bg-white hover:text-indigo-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-white';

  mount(
    app,
    `<section class="space-y-8">
      ${renderStats(stats)}

      <div>
        <h1 class="text-2xl font-bold text-slate-900 sm:text-3xl">Pumili ng Set</h1>
        <p class="mt-1 text-slate-600">TESDA Computer Systems Servicing NC II reviewer · Passing: ${PASSING_PERCENT}%</p>
        <div class="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">${setCards}</div>
      </div>

      <div class="rounded-2xl bg-indigo-600 p-6 text-white shadow-lg sm:p-8">
        <div class="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p class="text-sm font-semibold uppercase tracking-wider text-indigo-200">Challenge Mode</p>
            <h2 class="mt-1 text-xl font-bold sm:text-2xl">Halo-halo, lahat ng set</h2>
            <p class="mt-1 text-indigo-100">Random na tanong mula sa ${totalQuestions} tanong ng lahat ng set.</p>
          </div>
          <p class="text-sm text-indigo-100">Best: <span class="font-semibold text-white">${challengeBest ? `${challengeBest.percent}%` : 'Wala pa'}</span></p>
        </div>
        <p class="mt-5 text-sm font-medium text-indigo-100">Ilang tanong?</p>
        <div class="mt-2 grid grid-cols-3 gap-3 sm:flex">
          <button type="button" data-action="start-challenge" data-count="20" class="${countBtn}">20</button>
          <button type="button" data-action="start-challenge" data-count="50" class="${countBtn}">50</button>
          <button type="button" data-action="start-challenge" data-count="all" class="${countBtn}">Lahat (${totalQuestions})</button>
        </div>
      </div>
    </section>`
  );
}

/* ---------- Quiz ---------- */

function choiceClasses(i, question, answered, selected) {
  const base = 'flex w-full items-start gap-3 rounded-xl border-2 p-4 text-left transition';
  const badge = 'grid size-7 shrink-0 place-items-center rounded-lg text-sm font-bold';

  if (!answered) {
    return {
      btn: `${base} border-slate-200 bg-white hover:border-indigo-400 hover:bg-indigo-50 focus:outline-none focus-visible:border-indigo-500`,
      badge: `${badge} bg-slate-100 text-slate-600`,
    };
  }
  // Tamang sagot: laging green (kahit mali ang pinili mo)
  if (i === question.answer) {
    return {
      btn: `${base} border-emerald-600 bg-emerald-100 font-semibold text-emerald-900 ring-2 ring-emerald-500/30`,
      badge: `${badge} bg-emerald-600 text-white`,
      icon: '✓',
      tag: `<span class="ml-auto shrink-0 self-center rounded-full bg-emerald-600 px-2 py-0.5 text-xs font-bold text-white">CORRECT</span>`,
    };
  }
  // Pinili mong mali: red
  if (i === selected) {
    return {
      btn: `${base} border-rose-600 bg-rose-100 font-semibold text-rose-900 ring-2 ring-rose-500/30`,
      badge: `${badge} bg-rose-600 text-white`,
      icon: '✗',
      tag: `<span class="ml-auto shrink-0 self-center rounded-full bg-rose-600 px-2 py-0.5 text-xs font-bold text-white">YOUR ANSWER</span>`,
    };
  }
  return { btn: `${base} border-slate-200 bg-white opacity-40`, badge: `${badge} bg-slate-100 text-slate-500` };
}

export function renderQuiz(app, quiz) {
  const question = quiz.questions[quiz.index];
  const total = quiz.questions.length;
  const answered = quiz.answers.length > quiz.index;
  const last = answered ? quiz.answers[quiz.index] : null;
  const progress = Math.round(((quiz.index + (answered ? 1 : 0)) / total) * 100);
  const isLast = quiz.index === total - 1;

  const choices = question.choices
    .map((text, i) => {
      const cls = choiceClasses(i, question, answered, last?.selected);
      return `
      <button type="button" data-action="answer" data-index="${i}" class="${cls.btn}" ${answered ? 'disabled' : ''}>
        <span class="${cls.badge}">${cls.icon ?? LETTERS[i]}</span>
        <span class="pt-0.5">${esc(text)}</span>
        ${cls.tag ?? ''}
      </button>`;
    })
    .join('');

  const feedback = answered
    ? `<div class="mt-6 flex flex-col gap-4 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
        ${
          last.correct
            ? `<p class="rounded-xl bg-emerald-100 px-4 py-3 font-semibold text-emerald-700">✓ Correct!</p>`
            : `<p class="rounded-xl bg-rose-100 px-4 py-3 text-rose-700"><span class="font-semibold">✗ Wrong.</span> The correct answer is <strong class="text-emerald-700">${esc(question.choices[question.answer])}</strong></p>`
        }
        <button type="button" data-action="next" class="${btnPrimary} shrink-0">${isLast ? 'Tingnan ang Resulta' : 'Next →'}</button>
      </div>`
    : `<p class="mt-6 hidden text-sm text-slate-400 sm:block">Tip: pindutin ang 1–4 o A–D sa keyboard para sumagot.</p>`;

  mount(
    app,
    `<section class="mx-auto max-w-3xl">
      <div class="mb-3 flex items-center justify-between gap-3">
        <button type="button" data-action="quit" class="rounded-lg px-2 py-1 text-sm font-medium text-slate-500 hover:bg-slate-200 hover:text-slate-800">← Umalis</button>
        <span class="truncate text-sm font-semibold text-slate-700">${esc(quiz.title)}</span>
        <div class="flex shrink-0 items-center gap-2 text-sm font-semibold">
          <span class="rounded-full bg-emerald-100 px-3 py-1 text-emerald-700" title="Correct">✓ ${quiz.score}</span>
          <span class="rounded-full bg-rose-100 px-3 py-1 text-rose-700" title="Wrong">✗ ${quiz.answers.length - quiz.score}</span>
        </div>
      </div>

      <div class="flex items-center gap-3">
        <div class="h-2 flex-1 overflow-hidden rounded-full bg-slate-200">
          <div class="h-full rounded-full bg-indigo-500 transition-all duration-300" style="width: ${progress}%"></div>
        </div>
        <span class="shrink-0 text-sm font-semibold tabular-nums text-slate-600">${quiz.answers.length} / ${total}</span>
      </div>
      <p class="mt-2 text-sm text-slate-500">
        Tanong ${quiz.index + 1}${question.source ? ` · <span class="font-medium">${esc(question.source)}</span>` : ''}
      </p>

      <div class="${card} mt-4 p-5 sm:p-8">
        <h2 class="text-lg font-semibold leading-snug text-slate-900 sm:text-xl">${esc(question.q)}</h2>
        <div class="mt-6 grid gap-3 sm:grid-cols-2">${choices}</div>
        ${feedback}
      </div>
    </section>`
  );

  if (answered) app.querySelector('[data-action="next"]')?.focus();
}

/* ---------- Results ---------- */

export function renderResults(app, result, isNewBest) {
  const wrongList = result.wrong.length
    ? `<ol class="mt-4 space-y-3">
        ${result.wrong
          .map(
            (w, i) => `
          <li class="rounded-xl bg-slate-50 p-4">
            <p class="font-medium text-slate-900">${i + 1}. ${esc(w.q)}</p>
            ${w.source ? `<p class="mt-1 text-xs font-medium uppercase tracking-wide text-slate-400">${esc(w.source)}</p>` : ''}
            <p class="mt-2 text-sm text-rose-600">Sagot mo: ${esc(w.yourAnswer)}</p>
            <p class="text-sm font-medium text-emerald-700">Tama: ${esc(w.correctAnswer)}</p>
          </li>`
          )
          .join('')}
      </ol>`
    : `<p class="mt-3 text-emerald-600">Perfect! Wala kang mali. 🎉</p>`;

  mount(
    app,
    `<section class="mx-auto max-w-3xl space-y-6">
      <div class="${card} p-6 text-center sm:p-10">
        <p class="text-sm font-semibold uppercase tracking-wider text-slate-500">${esc(result.title)}</p>
        <p class="mt-3 text-5xl font-extrabold sm:text-6xl ${result.passed ? 'text-emerald-600' : 'text-rose-600'}">${result.percent}%</p>
        <p class="mt-2 text-slate-600">${result.score} / ${result.total} tama</p>
        <div class="mt-4 flex flex-wrap justify-center gap-2">
          <span class="rounded-full px-3 py-1 text-sm font-semibold ${result.passed ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}">
            ${result.passed ? 'PASSED' : 'Kailangan pa ng review'}
          </span>
          ${isNewBest ? `<span class="rounded-full bg-amber-100 px-3 py-1 text-sm font-semibold text-amber-700">★ New best score!</span>` : ''}
        </div>
        <div class="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <button type="button" data-action="retry" class="${btnPrimary}">Ulitin</button>
          <button type="button" data-action="home" class="${btnSecondary}">Home</button>
        </div>
      </div>

      <div class="${card} p-5 sm:p-8">
        <h3 class="text-lg font-semibold text-slate-900">Mga namali (${result.wrong.length})</h3>
        ${wrongList}
      </div>
    </section>`
  );
}

/* ---------- History ---------- */

export function renderHistory(app, history) {
  const list = history.length
    ? `<ul class="divide-y divide-slate-100">
        ${history
          .map((h) => {
            const passed = h.percent >= PASSING_PERCENT;
            return `
          <li class="flex items-center justify-between gap-4 py-4">
            <div class="min-w-0">
              <p class="truncate font-semibold text-slate-900">${esc(h.title)}</p>
              <p class="text-sm text-slate-500">${formatDate(h.date)}</p>
            </div>
            <div class="flex shrink-0 items-center gap-3">
              <span class="hidden text-sm text-slate-500 sm:inline">${h.score}/${h.total}</span>
              <span class="rounded-full px-3 py-1 text-sm font-semibold ${passed ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}">${h.percent}%</span>
            </div>
          </li>`;
          })
          .join('')}
      </ul>`
    : `<p class="py-10 text-center text-slate-500">Wala pang natapos na quiz. Maglaro muna!</p>`;

  mount(
    app,
    `<section class="mx-auto max-w-3xl">
      <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 class="text-2xl font-bold text-slate-900 sm:text-3xl">History</h1>
          <p class="text-slate-600">${history.length} na quiz ang na-save</p>
        </div>
        ${history.length ? `<button type="button" data-action="clear-history" class="rounded-lg px-3 py-2 text-sm font-semibold text-rose-600 ring-1 ring-rose-200 hover:bg-rose-50">Burahin lahat</button>` : ''}
      </div>
      <div class="${card} px-5 sm:px-8">${list}</div>
    </section>`
  );
}

// Entry point: connects data, game logic, storage and UI.
import { loadSets } from './data.js';
import * as Quiz from './quiz.js';
import * as Storage from './storage.js';
import * as UI from './ui.js';
import * as Offline from './offline.js';

const app = document.getElementById('app');

const state = {
  sets: [],
  quiz: null,       // current quiz (null if none)
  lastConfig: null, // for "Retry": { type: 'set', id, random } or { type: 'challenge', count }
};

function quizInProgress() {
  return state.quiz && !Quiz.isFinished(state.quiz) && state.quiz.answers.length > 0;
}

async function confirmLeave() {
  if (!quizInProgress()) return true;
  return UI.confirmModal({
    title: 'Leave this quiz?',
    message: 'Your progress will not be saved.',
    confirmText: 'Leave',
    cancelText: 'Stay',
    danger: true,
  });
}

/* ---------- Screens ---------- */

function showHome() {
  state.quiz = null;
  const stats = Storage.getStats(
    state.sets.map((s) => s.id),
    Quiz.PASSING_PERCENT
  );
  UI.renderHome(app, state.sets, Storage.getBestScores(), stats);
  UI.renderOfflinePanel(Offline.getStatus());
}

function showHistory() {
  state.quiz = null;
  UI.renderHistory(app, Storage.getHistory());
}

function startQuiz(config) {
  state.lastConfig = config;
  if (config.type === 'set') {
    const set = state.sets.find((s) => s.id === config.id);
    state.quiz = Quiz.buildSetQuiz(set, { random: config.random });
  } else {
    state.quiz = Quiz.buildChallengeQuiz(state.sets, config.count);
  }
  UI.renderQuiz(app, state.quiz);
}

function finishQuiz() {
  const result = Quiz.getResult(state.quiz);
  const previousBest = Storage.getBestScores()[result.id];
  Storage.saveResult(result);
  const isNewBest = !previousBest || result.percent > previousBest.percent;
  UI.renderResults(app, result, isNewBest);
}

// Select only (not answered yet). No animation or scroll so the screen stays still.
function select(index) {
  const quiz = state.quiz;
  if (!quiz || Quiz.isFinished(quiz) || Quiz.hasAnswered(quiz)) return;
  if (index < 0 || index >= Quiz.currentQuestion(quiz).choices.length) return;
  Quiz.select(quiz, index);
  UI.renderQuiz(app, quiz, { quiet: true });
}

function submit() {
  const quiz = state.quiz;
  if (!quiz || Quiz.isFinished(quiz) || Quiz.hasAnswered(quiz) || quiz.pending === null) return;
  Quiz.submit(quiz);
  UI.renderQuiz(app, quiz, { quiet: true });
}

function next() {
  const quiz = state.quiz;
  if (!quiz || !Quiz.hasAnswered(quiz)) return;
  Quiz.next(quiz);
  if (Quiz.isFinished(quiz)) finishQuiz();
  else UI.renderQuiz(app, quiz);
}

/* ---------- Events ---------- */

const actions = {
  home: async () => (await confirmLeave()) && showHome(),
  history: async () => (await confirmLeave()) && showHistory(),
  quit: async () => (await confirmLeave()) && showHome(),
  'start-set': async (el) => {
    const set = state.sets.find((s) => s.id === el.dataset.set);
    const order = await UI.orderModal(set);
    if (order) startQuiz({ type: 'set', id: set.id, random: order === 'random' });
  },
  'start-challenge': (el) =>
    startQuiz({ type: 'challenge', count: el.dataset.count === 'all' ? null : Number(el.dataset.count) }),
  select: (el) => select(Number(el.dataset.index)),
  submit,
  next,
  retry: () => state.lastConfig && startQuiz(state.lastConfig),
  'offline-download': () => Offline.download(),
  'offline-remove': async () => {
    const ok = await UI.confirmModal({
      title: 'Remove offline copy?',
      message: 'You will need internet to open the game. Your scores will stay.',
      confirmText: 'Remove',
      danger: true,
    });
    if (ok) Offline.remove();
  },
  'clear-history': async () => {
    const ok = await UI.confirmModal({
      title: 'Clear all history?',
      message: 'All saved scores and best scores will be deleted. This cannot be undone.',
      confirmText: 'Delete all',
      danger: true,
    });
    if (ok) {
      Storage.clearHistory();
      showHistory();
    }
  },
};

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-action]');
  if (!el || el.disabled) return;
  actions[el.dataset.action]?.(el);
});

// Keyboard: 1–4 or A–D to select, Enter to submit, then Enter again for Next
document.addEventListener('keydown', (e) => {
  if (UI.isModalOpen()) return; // ignore answer keys while the modal is open
  if (!state.quiz || Quiz.isFinished(state.quiz) || e.ctrlKey || e.metaKey || e.altKey) return;
  const key = e.key.toLowerCase();
  const map = { 1: 0, 2: 1, 3: 2, 4: 3, a: 0, b: 1, c: 2, d: 3 };
  const answered = Quiz.hasAnswered(state.quiz);

  if (key in map && !answered) {
    select(map[key]);
  } else if (key === 'enter') {
    e.preventDefault();
    if (answered) next();
    else submit();
  }
});

window.addEventListener('beforeunload', (e) => {
  if (quizInProgress()) e.preventDefault();
});

/* ---------- Offline mode ---------- */

function updateOfflineBadge() {
  document.getElementById('offline-badge').hidden = navigator.onLine;
}

window.addEventListener('online', updateOfflineBadge);
window.addEventListener('offline', updateOfflineBadge);

/* ---------- Start ---------- */

async function init() {
  UI.renderLoading(app);
  try {
    state.sets = await loadSets();
    showHome();
  } catch (err) {
    UI.renderError(app, err.message);
  }
}

updateOfflineBadge();
init();
Offline.init(UI.renderOfflinePanel);

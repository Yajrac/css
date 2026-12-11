// Entry point: nag-uugnay ng data, game logic, storage at UI.
import { loadSets } from './data.js';
import * as Quiz from './quiz.js';
import * as Storage from './storage.js';
import * as UI from './ui.js';

const app = document.getElementById('app');

const state = {
  sets: [],
  quiz: null,       // kasalukuyang quiz (null kung wala)
  lastConfig: null, // para sa "Ulitin": { type: 'set', id } o { type: 'challenge', count }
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
}

function showHistory() {
  state.quiz = null;
  UI.renderHistory(app, Storage.getHistory());
}

function startQuiz(config) {
  state.lastConfig = config;
  if (config.type === 'set') {
    const set = state.sets.find((s) => s.id === config.id);
    state.quiz = Quiz.buildSetQuiz(set);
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

function answer(index) {
  const quiz = state.quiz;
  if (!quiz || Quiz.isFinished(quiz) || Quiz.hasAnswered(quiz)) return;
  if (index < 0 || index >= Quiz.currentQuestion(quiz).choices.length) return;
  Quiz.answer(quiz, index);
  UI.renderQuiz(app, quiz);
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
  'start-set': (el) => startQuiz({ type: 'set', id: el.dataset.set }),
  'start-challenge': (el) =>
    startQuiz({ type: 'challenge', count: el.dataset.count === 'all' ? null : Number(el.dataset.count) }),
  answer: (el) => answer(Number(el.dataset.index)),
  next,
  retry: () => state.lastConfig && startQuiz(state.lastConfig),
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

// Keyboard: 1–4 o A–D para sumagot, Enter para sa Next
document.addEventListener('keydown', (e) => {
  if (UI.isModalOpen()) return; // huwag sumagot habang bukas ang modal
  if (!state.quiz || Quiz.isFinished(state.quiz) || e.ctrlKey || e.metaKey || e.altKey) return;
  const key = e.key.toLowerCase();
  const map = { 1: 0, 2: 1, 3: 2, 4: 3, a: 0, b: 1, c: 2, d: 3 };

  if (key in map && !Quiz.hasAnswered(state.quiz)) {
    answer(map[key]);
  } else if (key === 'enter' && Quiz.hasAnswered(state.quiz)) {
    e.preventDefault();
    next();
  }
});

window.addEventListener('beforeunload', (e) => {
  if (quizInProgress()) e.preventDefault();
});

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

init();

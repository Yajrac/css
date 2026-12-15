// Game logic: preparing questions, shuffling, answering and scoring.

export const PASSING_PERCENT = 75;

export function shuffle(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Shuffle a question's choices and update the index of the correct answer.
function prepareQuestion(question, source) {
  const order = shuffle(question.choices.map((_, i) => i));
  return {
    q: question.q,
    choices: order.map((i) => question.choices[i]),
    answer: order.indexOf(question.answer),
    source,
  };
}

function createQuiz(id, title, questions) {
  return {
    id,
    title,
    questions,
    index: 0,
    score: 0,
    answers: [], // { selected, correct }
    pending: null, // selected choice that has not been submitted yet
  };
}

// random = false keeps the questions in the order of the JSON file (same as the source docs).
// The choices are always shuffled, because the correct one is listed first in the JSON.
export function buildSetQuiz(set, { random = true } = {}) {
  const ordered = random ? shuffle(set.questions) : set.questions;
  const questions = ordered.map((q) => prepareQuestion(q, null));
  return createQuiz(set.id, set.title, questions);
}

// Challenge mode: mixed questions from every set. count = null for all.
export function buildChallengeQuiz(sets, count) {
  const all = sets.flatMap((s) => s.questions.map((q) => prepareQuestion(q, s.title)));
  const picked = shuffle(all).slice(0, count ?? all.length);
  const title = count ? `Challenge (${picked.length})` : 'Challenge (All)';
  return createQuiz('challenge', title, picked);
}

export function currentQuestion(quiz) {
  return quiz.questions[quiz.index];
}

export function hasAnswered(quiz) {
  return quiz.answers.length > quiz.index;
}

// Select a choice (can still be changed until submitted).
export function select(quiz, index) {
  if (hasAnswered(quiz)) return;
  quiz.pending = index;
}

// Submit the selected choice.
export function submit(quiz) {
  if (hasAnswered(quiz) || quiz.pending === null) return;
  const selected = quiz.pending;
  const correct = selected === currentQuestion(quiz).answer;
  quiz.answers.push({ selected, correct });
  if (correct) quiz.score++;
  quiz.pending = null;
}

export function next(quiz) {
  if (hasAnswered(quiz)) {
    quiz.index++;
    quiz.pending = null;
  }
}

export function isFinished(quiz) {
  return quiz.index >= quiz.questions.length;
}

export function getResult(quiz) {
  const total = quiz.questions.length;
  const percent = Math.round((quiz.score / total) * 100);
  const wrong = quiz.answers
    .map((a, i) => ({ ...a, question: quiz.questions[i] }))
    .filter((a) => !a.correct)
    .map(({ selected, question }) => ({
      q: question.q,
      source: question.source,
      yourAnswer: question.choices[selected],
      correctAnswer: question.choices[question.answer],
    }));

  return {
    id: quiz.id,
    title: quiz.title,
    score: quiz.score,
    total,
    percent,
    passed: percent >= PASSING_PERCENT,
    wrong,
  };
}

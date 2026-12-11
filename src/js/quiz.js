// Game logic: paghahanda ng tanong, pag-shuffle, pagsagot, at scoring.

export const PASSING_PERCENT = 75;

export function shuffle(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// I-shuffle ang choices ng isang tanong at i-update ang index ng tamang sagot.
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
  };
}

export function buildSetQuiz(set) {
  const questions = shuffle(set.questions).map((q) => prepareQuestion(q, null));
  return createQuiz(set.id, set.title, questions);
}

// Challenge mode: halo-halo mula sa lahat ng set. count = null para sa lahat.
export function buildChallengeQuiz(sets, count) {
  const all = sets.flatMap((s) => s.questions.map((q) => prepareQuestion(q, s.title)));
  const picked = shuffle(all).slice(0, count ?? all.length);
  const title = count ? `Challenge (${picked.length})` : 'Challenge (Lahat)';
  return createQuiz('challenge', title, picked);
}

export function currentQuestion(quiz) {
  return quiz.questions[quiz.index];
}

export function hasAnswered(quiz) {
  return quiz.answers.length > quiz.index;
}

export function answer(quiz, selected) {
  if (hasAnswered(quiz)) return;
  const correct = selected === currentQuestion(quiz).answer;
  quiz.answers.push({ selected, correct });
  if (correct) quiz.score++;
}

export function next(quiz) {
  if (hasAnswered(quiz)) quiz.index++;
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

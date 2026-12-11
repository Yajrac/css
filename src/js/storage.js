// Saves the score to localStorage every time a quiz is finished.

const KEY = 'cssQuiz.history.v1';
const MAX_ENTRIES = 200;

export function getHistory() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) ?? [];
  } catch {
    return [];
  }
}

export function saveResult({ id, title, score, total, percent }) {
  const entry = { id, title, score, total, percent, date: new Date().toISOString() };
  const history = [entry, ...getHistory()].slice(0, MAX_ENTRIES);
  localStorage.setItem(KEY, JSON.stringify(history));
  return entry;
}

// Highest score per set (or 'challenge'), by percent.
export function getBestScores() {
  const best = {};
  for (const entry of getHistory()) {
    if (!best[entry.id] || entry.percent > best[entry.id].percent) best[entry.id] = entry;
  }
  return best;
}

// Summary for "Your Stats" on the Home screen.
export function getStats(setIds, passingPercent) {
  const history = getHistory();
  const best = getBestScores();
  const taken = history.length;
  return {
    taken,
    average: taken ? Math.round(history.reduce((sum, h) => sum + h.percent, 0) / taken) : 0,
    best: taken ? Math.max(...history.map((h) => h.percent)) : 0,
    setsPassed: setIds.filter((id) => best[id] && best[id].percent >= passingPercent).length,
    setCount: setIds.length,
  };
}

export function clearHistory() {
  localStorage.removeItem(KEY);
}

// Loads the questions from data/*.json
// To add a new set: create data/set-x.json and add its id here.
export const SET_IDS = ['set-a', 'set-b', 'set-c', 'set-d', 'set-e'];

export async function loadSets() {
  return Promise.all(
    SET_IDS.map(async (id) => {
      let res;
      try {
        res = await fetch(`data/${id}.json`);
      } catch {
        throw new Error(
          'Could not load the questions. Open index.html with Live Server (not by double-clicking).'
        );
      }
      if (!res.ok) throw new Error(`Could not load data/${id}.json (${res.status}).`);
      return res.json();
    })
  );
}

// Pag-load ng mga tanong mula sa data/*.json
// Para magdagdag ng bagong set: gumawa ng data/set-x.json at idagdag ang id dito.
export const SET_IDS = ['set-a', 'set-b', 'set-c', 'set-d', 'set-e'];

export async function loadSets() {
  return Promise.all(
    SET_IDS.map(async (id) => {
      let res;
      try {
        res = await fetch(`data/${id}.json`);
      } catch {
        throw new Error(
          'Hindi ma-load ang mga tanong. Buksan ang index.html gamit ang Live Server (hindi double-click).'
        );
      }
      if (!res.ok) throw new Error(`Hindi ma-load ang data/${id}.json (${res.status}).`);
      return res.json();
    })
  );
}

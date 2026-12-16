# CSS NC II Quiz Game

Quiz game para sa TESDA Computer Systems Servicing NC II reviewer.
HTML + Tailwind CSS v4 + vanilla JavaScript (ES modules).

## Paano i-run

1. `npm install` (isang beses lang)
2. `npm run dev` para i-watch ang CSS habang nag-e-edit
3. Buksan ang `index.html` gamit ang **Live Server** (VS Code extension):
   right-click sa `index.html`, tapos piliin ang **Open with Live Server**.

> Hindi gagana kapag dinoble-click lang ang `index.html`, dahil binablock ng browser
> ang pag-load ng JSON mula sa `file://`.

Para sa final na CSS (minified): `npm run build`

## File structure

```
index.html          main page (lahat ng screens)
src/css/input.css   Tailwind source + custom styles
src/js/main.js      entry point, events, screen flow
src/js/quiz.js      game logic (shuffle, sagot, score)
src/js/storage.js   localStorage (history, best scores)
src/js/ui.js        HTML templates ng bawat screen
src/js/data.js      pag-load ng JSON
data/set-*.json     mga tanong
dist/output.css     generated ng Tailwind (huwag i-edit)
_source/            orihinal na docx files
```

## Pagdagdag o pag-edit ng tanong

Sa `data/set-*.json`:

```json
{ "q": "Tanong?", "choices": ["Tama", "Mali 1", "Mali 2", "Mali 3"], "answer": 0 }
```

- Ang `answer` ay index ng tamang sagot sa `choices` (0 = una).
- Isha-shuffle ng game ang choices, kaya OK lang na laging nasa una ang tamang sagot.

**Bagong set:** gumawa ng `data/set-f.json` at idagdag ang `'set-f'` sa `SET_IDS` sa `src/js/data.js`.
Puwede ring magdagdag ng kulay para dito sa `ACCENTS` sa `src/js/ui.js`.

## Score saving

Bawat natapos na quiz ay sine-save sa `localStorage` (key: `cssQuiz.history.v1`).
Hanggang 200 entries. Ang best score bawat set ay kinukuha mula sa history na ito.

## Offline mode

- `src/js/offline.js`: nagda-download at nag-a-update ng naka-save na kopya.
- `sw.js`: nagbubukas ng naka-save na kopya kapag walang internet.
- Kapag may bagong JS, image o font, idagdag ito sa `FILES` sa `src/js/offline.js`. Awtomatiko nang kasama ang mga bagong set sa `SET_IDS`.
- Gumagana lang sa HTTPS (Vercel) o sa localhost (Live Server).

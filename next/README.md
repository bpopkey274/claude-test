# Year One

A new CEO Simulator, built from the game spec: one year, one CEO, a deck of people. The game in the repo root is untouched and shares only its drawings (`art/paper/`) and the people's faces (`js/people.js`).

```sh
python3 -m http.server 8000             # from the repo root, then http://localhost:8000/next/
node next/tests/sim.js                  # whole years without a screen: crashes, saves, same seed same year, win rates
node next/tests/browser-play.js 4       # whole years by tapping, on an iPhone 13 screen
```

Open a screen directly: `next/?test=fight&id=whale`, `?test=board`, `?test=crowd`. The list is at the bottom of `js/main.js`.

| File | What's in it |
|---|---|
| `js/engine.js` | The rules. No DOM, state is JSON, all luck through `g.rand()`. The main numbers are in `RULES` |
| `js/cards.js` | People, Actions, products and Perks |
| `js/rooms.js` | Clients, Crises, directors, ??? rooms |
| `js/art.js` | Which drawing belongs to which id |
| `js/main.js`, `style.css` | The screens |

## The idea in five lines

- A Deal is a goal and three months. Five cards and three Hours a month.
- The Curveball is shown first. Cover blocks it; reaching the goal means it never arrives.
- **Overtime doubles anybody.** Then they burn out, miss the next room and come back Unhappy. Unhappy people on Overtime quit.
- Firing people makes your deck better and their friend Unhappy.
- The Board remembers how you got there.

## Balance to keep

From `sim.js` with a bot that only thinks one card ahead: using Overtime when it matters should clearly beat using it every time, and both should beat never. When it was measured that was 42%, 27% and 13%. If "every time" wins, Overtime has stopped being a decision.

English only for now. The other languages come once the rules stop moving.

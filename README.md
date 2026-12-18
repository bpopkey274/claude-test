# 📈 CEO Simulator

A browser-based business roguelike. Pick a CEO archetype, survive 12 quarters, and beat Wall Street's ever-rising profit target. Every CEO has real strengths and real weaknesses that throw curveballs at you.

## Play

Every push to `master` deploys automatically to GitHub Pages (see `.github/workflows/deploy.yml`).
Open the Pages URL, pick a CEO, and use **🔗 Challenge a friend** to send a link with the same seed.

## How it's built

Plain HTML + CSS + JavaScript modules. No build step, no dependencies.

| File | What's in it |
|---|---|
| `js/ceos.js` | The four CEO classes: stats, passives, abilities, class-only events |
| `js/content.js` | Action cards (generic + 3 signature cards per CEO), delayed effects, curveball events, perks |
| `js/staff.js` | Employees, traits, legendary hires, departments and seats, tenure growth, personal news, intel |
| `js/board.js` | Board meeting approaches for clearing strikes |
| `js/engine.js` | Turn flow, economy, targets, scoring (no DOM; runs in Node) |
| `js/main.js` | Rendering and input |
| `js/sprites.js` | Pixel-art CEO portraits (16x16 grids you can redraw) |
| `js/audio.js` | Synthesized lo-fi chiptune loop and sound effects |
| `css/style.css` | 8-bit, mobile-only styles |
| `fonts/` | Pixelify Sans (headings), Atkinson Hyperlegible Mono (body), Press Start 2P (logo), all SIL OFL |
| `tests/evals.js` | Content checks, invariants and the balance report |
| `tests/policies.js` | The bot players the evals use (smart, random, idle) |
| `tests/baseline.json` | Last saved balance numbers, so new runs show deltas |

### Run locally

```sh
python3 -m http.server 8000   # then open http://localhost:8000
node tests/evals.js                  # content + invariants + balance report (10 runs per CEO, ~5s)
node tests/evals.js --runs 50        # less noisy balance numbers (~15s)
node tests/evals.js --quick          # what CI runs before deploying
node tests/evals.js --strict         # treat balance warnings as failures
node tests/evals.js --save-baseline  # record current numbers; later runs show +/- deltas
node tests/evals.js --trace technoking   # print one smart-bot game's full log
```

### Evals

The evals play the real engine headlessly with three bots and fixed seeds, so the same code always gives the same numbers:

- **smart**: a "reasonable player". It tries each option on a copy of the game and keeps the best one, hires for empty seats and buys seats when it has spare cash. It only looks one quarter ahead.
- **random**: legal but random choices. If this wins often, the game has no real decisions.
- **idle**: auto-staffs and never plays a card. Shows what the game does on its own.

Checks:
1. **Content**: every card, ability, curveball, staff news, board approach and perk runs for every CEO without crashing.
2. **Invariants** (hard failures): no NaN, stats in range, nobody over seat capacity, same seed means the same game, save/load mid-run doesn't change the outcome, every run ends by Q12.
3. **Balance bands** (warnings): smart-bot win rate 25–75% per CEO, at most 30 points between CEOs, at most 35% dead by Q4, random ≤15%, idle ≤10%, smart beats random by 20+ points, no runaway economy, and no single card above 12% of plays.

## Game loop

1. **Staff up**: deal with 1–2 pieces of personal news about your staff (a baby, a breakup, an inheritance...). Then fill seats in Product, Sales, Ops and Legal (stats: Creativity, Grind, Charm, Integrity), buy extra seats (up to 5 per department), hire and fire. Each CEO starts with a different org chart. Staff who stay in the same department improve over time. Two intel cards show which departments need to hit a score this quarter.
2. **Curveball**: a random event (generic or CEO-specific). Choose a response, or use an ability to make it go away.
3. **Make moves**: draw 5 action cards (including your CEO's signature cards) and play up to 2 (perks can raise this). Some cards pay off later.
4. **Results**: profit = revenue − cost of goods (35%) − recurring costs − one-off spending. Beat the target → pick a perk. Miss → board strike. 3 strikes = fired. After a quarter you beat the target, the board meets and you can pitch them to wipe a strike. On your last strike you get one final pitch to keep your job.

Score = total profit across the run (×1.5 if you reach the IPO).

<!-- deploy test: 2026-12-18 -->

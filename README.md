# 📈 CEO Simulator

A browser-based business roguelike. Pick a CEO archetype, survive 12 quarters, and beat Wall Street's ever-rising profit target. Every CEO has real strengths and real weaknesses that throw curveballs at you.

## Play

Every push to `master` deploys automatically to GitHub Pages (see `.github/workflows/deploy.yml`).
Open the Pages URL, pick a CEO, and use **🔗 Challenge a friend** to send a link with the same seed.

## How it's built

Plain HTML + CSS + JavaScript modules. No build step, no dependencies.

| File | What's in it |
|---|---|
| `js/ceos.js` | The four CEOs: stats, Strengths and Weaknesses, CEO Powers, their own Curveballs |
| `js/content.js` | Moves (generic + 3 signature Moves per CEO), delayed effects, Curveballs |
| `js/perks.js` | Perks and playstyles |
| `js/staff.js` | Employees, Quirks, legendary hires, Departments and Seats, Staff Drama, Intel |
| `js/board.js` | Pitches for the Board Meeting |
| `js/engine.js` | Quarter flow, economy, Targets, scoring (no DOM; runs in Node) |
| `js/catalog.js` | One list of everything with a name and a picture |
| `js/main.js` | Screens and input |
| `js/results.js` | The quarter playing out (office, race, tapping) and who made what |
| `js/playout.js` | When things happen while it plays |
| `js/contribution.js` | What a tap is worth, and what the CEO thinks it's worth |
| `js/ui.js` | Shared pieces, including the one card used for everything you can pick |
| `js/i18n.js`, `js/lang/` | Languages: how text is translated, and one file per language |
| `js/testlinks.js` | Links that open any screen directly |
| `js/audio.js` | Synthesized lo-fi chiptune loop and sound effects |
| `css/style.css` | Layout only, phone-sized |
| `art/<style>/` | Everything visual: colors, fonts, icons, portraits, pictures |
| `gallery.html` | Every card, button, color and employee on one page |
| `fonts/` | Anton (headlines) and Barlow (text) for the paper style. Pixelify Sans, Atkinson Hyperlegible Mono and Press Start 2P for the pixel style. All SIL OFL |
| `tests/` | The evals, the bots they use, the saved baseline, phone screenshots |

Working on the game? Start with [CLAUDE.md](CLAUDE.md). It says which of the docs to read when: [glossary](docs/glossary.md), [voice](docs/voice.md), [art](docs/art.md), [UI](docs/ui.md), [languages](docs/languages.md), [design](docs/design.md).

### Run locally

```sh
python3 -m http.server 8000   # then open http://localhost:8000
node tests/evals.js                  # content + art + invariants + balance report (10 runs per CEO, ~10s)
node tests/evals.js --runs 50        # less noisy balance numbers (~50s)
node tests/evals.js --quick          # what CI runs before deploying
node tests/evals.js --strict         # treat balance warnings as failures
node tests/evals.js --save-baseline  # record current numbers; later runs show +/- deltas
node tests/evals.js --trace technoking   # print one smart-bot run's full log
node tests/evals.js --pictures       # list what still needs a picture
node tests/screenshots.js            # phone screenshots (needs Playwright)
node tests/playthrough.js            # full runs by tapping real buttons (needs Playwright)
```

### Test links

Open any screen without playing to it: `index.html?test=perk&ceo=technoking&q=5`. Add `&id=whale` to pick a specific Curveball, Move or Perk, and `&style=pixel` or `&style=memo` for another art style. They never touch a saved run or your scores. `gallery.html` links to all of them.

Every pull request gets a comment with phone-sized screenshots.

### Evals

The evals play the real engine headlessly with three bots and fixed seeds, so the same code always gives the same numbers:

- **smart**: a "reasonable player". It tries each option on a copy of the game and keeps the best one, hires for empty seats and buys seats when it has spare cash. It only looks one quarter ahead.
- **random**: legal but random choices. If this wins often, the game has no real decisions.
- **idle**: auto-staffs and never plays a Move. Shows what the game does on its own.

Checks:
1. **Content**: every Move, CEO Power, Curveball, Staff Drama, board pitch and Perk runs for every CEO without crashing.
2. **Art**: every item has a scene, no style draws something that doesn't exist, nothing visual lives outside `art/`, every test link opens.
3. **Invariants** (hard failures): no NaN, stats in range, nobody over seat capacity, same seed means the same game, save/load mid-run doesn't change the outcome, every run ends by Q12, the results steps add up to the profit, hiring and firing isn't a money machine.
4. **Balance bands** (warnings): smart-bot win rate 25–75% per CEO, at most 30 points between CEOs, at most 35% dead by Q4, random ≤15%, idle ≤10%, smart beats random by 20+ points, no runaway economy, and no single Move above 12% of plays, no Perk far above the rest, every playstyle can win.

## How a quarter goes

You play Moves, you keep Perks, people have Quirks, and Curveballs happen to you.

Before Q1 you pick 1 of 3 Perks, each from a different playstyle: The Axe, The Closet, The Tiny Team or The Candle. Then, every quarter:

1. **Staff Up**: settle 1–2 pieces of Staff Drama (a baby, a breakup, an inheritance...). Then fill Seats in Product, Sales, Ops and Legal (stats: Creativity, Grind, Charm, Integrity), buy more Seats (up to 5 per Department), hire and fire. Each CEO starts with a different org chart. Staff who stay in the same Department improve over time. Two Intel cards show which Departments need to hit a score this quarter.
2. **Curveball**: something happens to the company. Choose a response, or use a CEO Power to make it go away.
3. **Moves**: draw 5 Moves (including your CEO's signature ones) and play up to 2. Some pay off later.
4. **Results**: the quarter plays out in your office for 8 to 15 seconds. Departments earn, bills land, Intel pays off or doesn't, and your profit races Wall Street to the Target. Tap to lead: each tap earns $1,000, up to $100,000. Profit = revenue − cost of goods (35%) − recurring costs − one-off spending. After every quarter you pick a Perk, hit or miss. Miss the Target and you also take a Strike. 3 Strikes = fired. After a quarter you beat the Target, you can pitch the board to wipe a Strike. On your last Strike you get one final pitch to keep your job.

Score = total profit across the run (×1.5 if you reach the IPO).

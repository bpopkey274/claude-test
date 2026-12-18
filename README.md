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
| `js/content.js` | Action cards, curveball events, perks |
| `js/staff.js` | Employees, traits, legendary hires, business units, intel forecasts |
| `js/engine.js` | Turn flow, economy, targets, scoring (no DOM; runs in Node) |
| `js/main.js` | Rendering and input |
| `js/sprites.js` | Pixel-art CEO portraits (16x16 grids you can redraw) |
| `js/audio.js` | Synthesized lo-fi chiptune loop and sound effects |
| `css/style.css` | 8-bit, mobile-only styles |
| `fonts/` | Press Start 2P + VT323 pixel fonts (SIL OFL) |
| `tools/sim.js` | Headless balance simulator |

### Run locally

```sh
python3 -m http.server 8000   # then open http://localhost:8000
node tools/sim.js 300         # random-bot balance check
SMART=1 node tools/sim.js 60  # lookahead-bot balance check
TRACE=pivot node tools/sim.js # print one full run's log
```

## Game loop

1. **Staff up**: assign employees (stats: Creativity, Grind, Charm, Integrity) to Product, Sales, Ops and Legal, and hire from 3 candidates. Two intel cards show which units need to hit a score this quarter.
2. **Curveball**: a random event (generic or CEO-specific). Choose a response, or use an ability to make it go away.
3. **Make moves**: draw a hand of action cards and play up to 2 (perks can raise this).
4. **Results**: profit = revenue − cost of goods (35%) − recurring costs − one-off spending. Beat the target → pick a perk. Miss → board strike. 3 strikes = fired. Two hits in a row remove a strike.

Score = total profit across the run (×1.5 if you reach the IPO).

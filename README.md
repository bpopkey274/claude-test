# 📈 CEO Simulator

A browser-based business roguelike. Pick a CEO, launch questionable products, learn a few names, and beat Wall Street's ever-rising Target for 8 quarters. Played on a phone, held sideways. Every CEO has real strengths and real weaknesses.

## Play

Every push to `master` deploys automatically to GitHub Pages (see `.github/workflows/deploy.yml`).
Open the Pages URL, pick a CEO, and use **🔗 Challenge a friend** to send a link with the same seed.

## How it's built

Plain HTML + CSS + JavaScript modules. No build step, no dependencies.

| File | What's in it |
|---|---|
| `js/engine.js` | The rules: how a quarter goes, what a product earns, Targets, scoring (no DOM; runs in Node) |
| `js/products.js` | Products: their line, what they need, and their Demand |
| `js/people.js` | Your people: skills, specialties, levels, Quirks, promotions, and who steps up from the headcount |
| `js/actions.js` | Actions, and which ones you're offered |
| `js/plays.js` | Plays: what Actions add up to |
| `js/perks.js` | Perks and playstyles |
| `js/expenses.js` | Expenses: what the shop sells once |
| `js/agendas.js` | Agendas: what the next quarter is about |
| `js/ceos.js` | The four CEOs: Strengths and Weaknesses, CEO Powers, their own Curveballs |
| `js/content.js` | Curveballs |
| `js/dramas.js` | Staff Drama |
| `js/board.js` | The Board Meeting: directors and pitches |
| `js/catalog.js` | One list of everything with a name and a picture |
| `js/main.js` | Input, saving, and which screen is open |
| `js/screens.js` | Every screen and sheet except the quarter itself |
| `js/results.js` | The quarter running: the count, the stops, tapping, and the results |
| `js/playout.js` | When things happen while it runs |
| `js/contribution.js` | What a tap is worth, and what the CEO thinks it's worth |
| `js/ui.js` | Shared pieces: cards, choices, faces, badges |
| `js/i18n.js`, `js/lang/` | Languages: how text is translated, and one file per language |
| `js/testlinks.js` | Links that open any screen directly |
| `js/audio.js` | Synthesized lo-fi chiptune loop and sound effects |
| `css/style.css` | Layout only, for a phone held sideways |
| `art/<style>/` | Everything visual: colors, fonts, icons, portraits, pictures |
| `gallery.html` | Every product, Action, Perk, button, color and face on one page |
| `fonts/` | Anton (headlines) and Barlow (text) for the paper style. Pixelify Sans, Atkinson Hyperlegible Mono and Press Start 2P for the pixel style. All SIL OFL |
| `tests/` | The evals, the bots they use, the saved baseline, phone screenshots |

Working on the game? Start with [CLAUDE.md](CLAUDE.md). It says which of the docs to read when: [glossary](docs/glossary.md), [voice](docs/voice.md), [art](docs/art.md), [UI](docs/ui.md), [languages](docs/languages.md), [design](docs/design.md).

### Run locally

```sh
python3 -m http.server 8000   # then open http://localhost:8000
node tests/evals.js                  # content + art + invariants + balance report (10 runs per CEO, ~20s)
node tests/evals.js --runs 50        # less noisy balance numbers (~1 min)
node tests/evals.js --quick          # what CI runs before deploying
node tests/evals.js --strict         # treat balance warnings as failures
node tests/evals.js --save-baseline  # record current numbers; later runs show +/- deltas
node tests/evals.js --trace technoking   # print one smart-bot run's full log
node tests/evals.js --pictures       # list what still needs a picture
node tests/screenshots.js            # phone screenshots (needs Playwright)
node tests/playthrough.js            # full runs by tapping real buttons (needs Playwright)
```

### Test links

Open any screen without playing to it: `index.html?test=perk&ceo=technoking&q=5`. Add `&id=whale` to pick a specific Curveball, Action, Perk, person or product, and `&style=pixel` or `&style=memo` for another art style. They never touch a saved run or your scores. `gallery.html` links to all of them.

Every pull request gets a comment with phone-sized screenshots.

### Evals

The evals play the real engine headlessly with three bots and fixed seeds, so the same code always gives the same numbers:

- **smart**: a "reasonable player". It tries each option on a copy of the game and keeps the best one. It mostly looks one quarter ahead.
- **random**: legal but random choices. If this wins often, the game has no real decisions.
- **idle**: never takes an Action. Shows what the game does on its own.

Checks:
1. **Content**: every Action, CEO Power, Curveball, Staff Drama, pitch, Perk, Agenda and Combo runs for every CEO without crashing, also for a company with no products left.
2. **Art**: every item has a scene, no style draws something that doesn't exist, nothing visual lives outside `art/`, every test link opens.
3. **Languages**: everything a player can read is translated, and nothing in a language file is out of date.
4. **Invariants** (hard failures): no NaN, stats in range, no product with too many people, same seed means the same game, save/load mid-run doesn't change the outcome, every run ends by Q8, Revenue × Hype adds up to the profit, the order of Perks counts, laying people off isn't a money machine.
5. **Balance bands** (warnings): how often each bot should win, how far apart the CEOs may be, how often the Board says yes, and no single Action, Perk or playstyle far above the rest. The numbers are in `BANDS` in `tests/evals.js`.

## How a quarter goes

Profit is **Revenue × Hype**. Products and the people on them make Revenue, and Plays, Quirks and Perks make Hype.

Before Q1 you pick 1 of 3 Perks, each from a different playstyle: The Axe, The Closet, The Tiny Team, The Candle, The Relaunch or The Graveyard. Then, every quarter:

1. **Plan**: you have up to 4 products and up to 8 people you know by name. Every product needs its own mix of Tech, Sales and Ops, and up to 3 people cover it. Cover the needs and its Demand goes up, fall short and it drops, and the needs keep growing. You get one release: launch a product or relaunch one. Then draw 5 Actions (out of 60) and play up to 3. What they have in common is a Play, and it adds Hype. Swap the ones you don't want, twice, or play one on the Curveball you see coming. Sure of yourself? Raise your own Target for a bigger budget.
2. **Run**: 13 weeks go by. The quarter stops for the Curveball, unless you handled it, and sometimes for a Staff Drama. Then the count: every product, person, Play and Perk goes off, one at a time, until you smash the Target or fall short. Tap to lead: each tap earns $1,000, up to $100,000.
3. **After**: miss the Target and you take a Strike. 3 Strikes = fired. Then someone gets promoted, and the shop opens: Perks, people and one-off Expenses. You have 5 Perk slots, and they go off from left to right, so the order counts. Sell one to make room. What you don't spend earns interest. Last, you set the Agenda: a safe quarter, or a risk with a reward.

After Q4 and Q8 the Board meets. Three directors, each with something they hate and a skill they listen to. Talk two of them out of all their patience in three rounds. One of them also bends a rule in the quarter before. Win in Q4 and a Strike is gone and you get an extra release, lose and they sell your best product. Win in Q8 and you take the company public.

People who reach level 5 become Vice President, and can turn up again in a later run.

Score = total profit across the run (×1.5 if you go public).

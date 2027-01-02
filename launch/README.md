# The launch game

A first version of a simpler CEO Simulator, on its own page: `launch/`. It shares the paper pictures (`art/paper/`), the fonts and `js/audio.js` with the main game and nothing else. The main game and `next/` don't know about it.

## The rules

- One product, eight quarters, forty people: one for each level from 1 to 10 in Tech, Sales, Ops and Legal.
- Eight people are in front of you. **Launch** with up to five: their levels add up to Revenue, what they have in common decides the Hype, and Revenue × Hype counts toward the Target. Four launches a quarter. Everybody works once a quarter.
- **Fire** anyone to get somebody else in. It's for good, and saves $0.5M in wages each.
- The most senior person on a launch **takes the credit** and goes up a level. Past level 10 they get one of three executive titles if there's a free chair, or a golden parachute.
- Five **executive chairs**, going off from left to right. Firing an executive costs severance.
- About one executive in five in the shop is special: Gold Watch (+$25M Revenue), Magazine Cover (+8 Hype), Cult Following (×1.5 Hype) or Fully Remote (needs no chair).
- Every second quarter a **director** watches, with a rule of their own; two of them in Q8. Beat that Target and the product's name gets a word that does something for the rest of the run.
- Miss one Target and you're out.

Only the Interim CEO can be played, and has no special rule. The other four are waiting for theirs.

## Where things are

| File | What |
|---|---|
| `js/sets.js` | What you can launch, and what it's worth |
| `js/executives.js` | The 30 executives and the four editions |
| `js/people.js` | The forty people, newcomers, last words |
| `js/content.js` | CEOs, directors, products, words, shop items |
| `js/engine.js` | The rules, Targets and cash. No DOM |
| `js/screens.js`, `js/main.js`, `style.css` | Screens, taps, the count, looks |
| `js/art.js`, `js/pictures.js` | Which picture belongs to which id, and the drawings only this game has |
| `theme.css` | Fonts, text sizes, colors |
| `js/i18n.js` | Languages. English only for now: add a file and list it there |

## Checks

```sh
node launch/tests/rules.js                    # a second: every executive, director and item, whole runs
node launch/tests/sim.js --runs 24 --bot careful,casual   # how often each kind of player wins
node launch/tests/play.js                     # whole runs by tapping, in a phone browser
node launch/tests/shots.js <folder>           # a picture of every screen
```

Open any screen with `launch/?test=shop&q=5`. The list is in `js/testlinks.js`. Test links never touch a saved run.

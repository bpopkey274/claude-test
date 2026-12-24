# Design

Goal: every run feels different, the end of a quarter is exciting, and the game is properly funny.

## What makes a good Perk

- It changes what you **do**, not just what you have. "+2% growth" is a coupon. "Firing earns money" is a plan.
- You can say what it wants in one sentence.
- It gets better next to at least one other Perk, and awkward next to another.
- It has a cost, a limit or a condition, so it isn't right for every run.
- You notice when it triggers.

## Playstyles

A run should lean toward one of these by the middle:

| Playstyle | The idea |
|---|---|
| The Axe | Hire, fire, repeat. People are a renewable resource. |
| The Closet | Scandals are a business model. |
| The Tiny Team | Fewer people, bigger titles. |
| The Candle | Rest is a competitor's strategy. |

## Balance targets

The bands are in `BANDS` in `tests/evals.js`, and that's the only place they're written down. In words:

- A reasonable player wins with every CEO sometimes, and with none of them always.
- No CEO is far easier than the others.
- Random tapping and doing nothing rarely win.
- Few runs die in the first four quarters.
- No single Move is a must-pick, and the economy doesn't run away.

Judge a change with `--runs 50`. Ten runs is only good for spotting crashes. Save a new baseline when a change is meant to move the numbers.

## Decisions

| Decision | Why |
|---|---|
| Wall Street raises the bar 40% of the way toward a big quarter | One lucky quarter shouldn't carry the run, but should still feel good. |
| Growth drifts back and counts half above 6% | Without it, compounding decided every run by Q6. |
| Departments count half above 40 points | Makes spreading people out a real choice. |
| Strikes go to a Board Meeting before you're fired | Losing should come with one last bad idea. |
| Codes stay, words change | Renaming ids breaks saves and seeds and helps nobody playing. |
| Content and art are separate | Text, rules and pictures change at different speeds, and by different hands. |

## Known issues

- The Legacy Emperor wins too often on autopilot: 18% for random tapping and 12% for doing nothing, at 50 runs.

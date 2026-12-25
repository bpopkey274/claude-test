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

Each has three Perks, marked with a `style` in `js/perks.js`. You pick one of three before Q1, always from three different playstyles. After that, Perks from a playstyle you already have are offered 1.8 times as often. The other 11 Perks belong to no playstyle.

The evals print a win rate per Perk and per playstyle, and force every pair inside a playstyle as an opening. They warn if one Perk is far above the rest, a playstyle almost never wins, or a pair nearly always does. Win rates for "owned" are flattered (long runs collect more Perks), so compare Perks with each other, not with the overall rate.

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
| You pick a Perk after every quarter, hit or miss | A run that starts badly still gets to build a playstyle, and doesn't fall further behind for it. |
| You pick a Perk before Q1 | The run has a plan from the first tap, instead of from the first good quarter. |
| Burned out is its own state | The Candle needs to tell burnout from a sabbatical. Both miss the quarter. |
| The Axe pays for 3 firings a quarter | Hiring and firing everyone in sight earns under $1M a quarter. The evals check it. |
| Shuffles use `g.shuffle()` | Sorting with a random comparator gave different games in different browsers, and favored some stats. |
| Heat gives the Technoking growth, and legal fees only start above 40 Heat | Every other CEO's meter builds something. Heat only cost money, so the chaos never paid off. |
| First Principles works better with a strong Product team | It was a coin flip you couldn't influence. Now skill helps. |
| Technoking Targets are 30% higher | Pays for the two changes above. |
| Patriarch Targets climb an extra 5 points a quarter (`targetClimb`) | 40% higher from Q1 meant losing early and coasting late. This fits the long game. |
| Emperor Targets are 50% higher | They won too often on autopilot. It's in their Weaknesses, so you know before you pick. |
| Tapping while the quarter plays out earns $1,000 a tap, 100 taps at most | You should feel busy and matter very little. That's the joke. It can still tip a very close quarter, and the CEO will never let it go. |
| The forecast stays exact | Tension comes from watching it happen, not from hiding numbers. |
| Results are a list of steps that add up to the profit | The animation, the evals and the player all see the same sum. |
| Content and art are separate | Text, rules and pictures change at different speeds, and by different hands. |

## Known issues

- Random tapping wins 14% of runs with the Emperor on the evals' seeds, but about 20% over 300 other seeds. That's over the 15% band.

# Glossary

You play **Moves**, you keep **Perks**, people have **Quirks**, and **Curveballs** happen to you.

| Term | Means | In code |
|---|---|---|
| Run | one full game, up to 12 quarters | `Game` |
| Quarter | Staff Up, Curveball, Moves, Results | `s.quarter`, `s.phase` |
| Target | the profit you must make this quarter | `g.target()` |
| Contribution | what you add by tapping while the quarter plays out: $1,000 a tap | `contribution.js`, `results.earned` |
| Strike | one missed Target | `s.strikes` |
| Board Meeting | your pitch to wipe a Strike | `board.js` |
| Move | what you play in step 3 | `ACTIONS` |
| CEO Power | a CEO's special ability | `abilities` |
| Perk | a permanent bonus for the run | `PERKS` |
| Playstyle | a group of Perks that work together: The Axe, The Closet, The Tiny Team, The Candle | `STYLES` in `perks.js` |
| Burned out | misses the next quarter, unless a Perk says otherwise | `e.burntUntil` |
| Curveball | company-wide surprise, one per quarter | `EVENTS` |
| Staff Drama | a personal curveball about one employee | `STAFF_NEWS` |
| Quirk | an employee's special trait, always shown as a labelled badge | `TRAITS` |
| Department | Product, Sales, Ops, Legal | `UNITS` |
| Seat | one place to work in a Department | `s.slots` |
| Bench | staff without a Seat | `e.unit === null` |
| Intel | an Opportunity or a Threat this quarter | `INTEL` |
| Strengths / Weaknesses | a CEO's pros and cons | `pros`, `cons` |
| CEO Meter | Hype, Brand Loyalty, Regulatory Heat or Influence | `s.c.meter` |
| Skeleton risk | the chance of a scandal each quarter | `s.skeletons` |

Ids in code can stay as they are. Words on screen can't.

## Words to avoid

| Don't say | Say |
|---|---|
| action card, action, card | Move |
| ability, skill, superpower | CEO Power |
| trait | Quirk |
| personal news, staff news | Staff Drama |
| event | Curveball |
| unit, team (for a place to work) | Department |
| slot | Seat |
| relic, upgrade, buff | Perk |
| level, turn, round | Quarter |
| game (for one playthrough) | Run |

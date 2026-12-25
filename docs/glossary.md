# Glossary

You take **Actions**, you keep **Perks**, people have **Quirks**, and **Curveballs** happen to you.

| Term | Means | In code |
|---|---|---|
| Run | one full game, 8 quarters | `Game` |
| Quarter | Plan, Run, After | `s.quarter`, `s.phase` |
| Target | the profit you must make this quarter | `g.target()` |
| Forecast | what the quarter makes if nothing happens | `g.forecast()` |
| Strike | one missed Target | `s.strikes` |
| Cash | what you can spend. You get half of every profit, and shareholders get the rest | `s.cash`, `KEEP` |
| Product | what makes the money. Up to 4, each with one odd rule | `PRODUCTS` |
| Launch, Boom, Fading | the three stages of a product's life | `STAGES`, `stageOf()` |
| Relaunch | the same product, bigger and back in Launch | `g.doRelaunch()` |
| Graveyard | products you killed | `s.graveyard` |
| Your people | up to 8 you know by name. Up to 3 on a product | `s.people` |
| Headcount | everybody else, as one number | `s.headcount` |
| Job | Maker, Seller, Keeper or Talker. Each is best at one stage, Talkers at the Board | `JOBS` |
| Level | how good a person is, 1 to 5 | `e.level` |
| Quirk | a person's special trait, always shown as a labelled badge | `QUIRKS` |
| Promotion | a second trait, picked at level 3 and level 5 | `PROMOTIONS` |
| Vice President | someone who reached level 5. Can turn up in a later run | `s.vpMade` |
| Stepping up | someone from the headcount becomes one of your people | `stepUp()` |
| Burned out | misses the next quarter, unless a Perk says otherwise | `e.out` |
| Action | what you do in the Plan, 3 a quarter | `ACTIONS` |
| CEO Power | a CEO's special ability | `abilities` |
| Perk | a permanent bonus for the run | `PERKS` |
| Playstyle | a group of Perks that work together, like The Axe | `STYLES` in `perks.js` |
| Curveball | company-wide surprise, one per quarter | `EVENTS` |
| Staff Drama | a personal curveball about one of your people | `STAFF_NEWS` |
| Board Meeting | after Q4 and Q8: convince 2 of 3 directors | `board.js` |
| Patience | what a director has left. At 0 they're convinced | `d.left` |
| Pitch | what you do yourself at the Board, once | `PITCHES` |
| Contribution | what you add by tapping while the quarter runs: $1,000 a tap | `contribution.js` |
| Strengths / Weaknesses | a CEO's pros and cons | `pros`, `cons` |
| CEO Meter | Hype, Brand Loyalty, Regulatory Heat or Influence | `s.c.meter` |
| Skeleton risk | the chance that the Curveball is a scandal | `s.skeletons` |

Ids in code can stay as they are. Words on screen can't.

## Words to avoid

| Don't say | Say |
|---|---|
| move, action card, card | Action |
| ability, skill, superpower | CEO Power |
| trait | Quirk, or Promotion |
| personal news, staff news | Staff Drama |
| event | Curveball |
| department, team, seat, slot (for a place to work) | the product |
| staff, employees (for the ones with a name) | your people |
| relic, upgrade, buff | Perk |
| turn (for a quarter) | Quarter |
| game (for one playthrough) | Run |

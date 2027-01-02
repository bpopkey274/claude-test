# Glossary

You take **Actions**, you keep **Perks**, people have **Quirks**, and **Curveballs** happen to you.

| Term | Means | In code |
|---|---|---|
| Run | one full game, 8 quarters | `Game` |
| Quarter | Plan, Run, After | `s.quarter`, `s.phase` |
| Target | the profit you must make this quarter. All 8 are known from day one | `g.target()` |
| Forecast | what the quarter makes if nothing happens | `g.forecast()` |
| Strike | what a missed Target costs. Two if you Bet the Company | `s.strikes` |
| Cash | what you can spend. You get half of every profit, and shareholders get the rest | `s.cash`, `KEEP` |
| Product | what makes the money. Up to 4, each with one odd rule | `PRODUCTS` |
| Product line | what kind of product it is: Gadgets, Office, Home or Novelty | `LINES`, `line` |
| Demand | how much people want a product, 0 to 100. It earns with it, and moves every quarter | `p.demand`, `g.step()` |
| Needs | how much Tech, Sales and Ops a product takes. The main one grows | `needsOf()`, `g.cover()` |
| Launch, Fading, Steady, Boom | what a product's Demand looks like. Launch is its first quarter, whatever its Demand | `STAGES`, `stageOf()` |
| Relaunch | the same product, bigger, with Demand and needs back at the start | `g.doRelaunch()` |
| Graveyard | products you killed | `s.graveyard` |
| Your people | up to 8 you know by name. Up to 3 on a product | `s.people` |
| Headcount | everybody else, as one number | `s.headcount` |
| Skill | Tech, Sales or Ops, 1 to 5 each. What a person covers of a product's needs, and what a director listens to | `SKILLS`, `e.skills` |
| Specialty | the one product line where a person has +1 in every skill | `e.specialty` |
| Level | how good a person is, 1 to 5. Every level is one more skill point | `e.level` |
| Quirk | a person's special trait, always shown as a labelled badge | `QUIRKS` |
| Promotion | a second trait, picked at level 3 and level 5 | `PROMOTIONS` |
| Vice President | someone who reached level 5. Can turn up in a later run | `s.vpMade` |
| Candidate | somebody you can hire after a quarter: two from outside, one from the headcount. One a quarter | `s.recruits`, `rollRecruits()` |
| Payroll limit | how many levels your people may have together when you hire. Goes up by 2 a quarter | `g.levels`, `g.payrollMax` |
| Burned out | misses the next quarter, unless a Perk says otherwise | `e.out` |
| Action | what you play in the Plan, for what it says or on the Curveball | `ACTIONS` |
| Hand | the Actions you drew this quarter: one for products, one for people, one for the company | `s.offers` |
| Hold | keep one Action for the next quarter, on top of the new hand | `g.hold()` |
| Release | one launch or relaunch. You get one a quarter, and one more after winning over the Board | `s.releases` |
| Veto | shows you another Action, other candidates or other Perks. You get one for every Target you beat | `s.vetoes` |
| Banish | use a Veto to never see a Perk again this run | `g.banish()` |
| Combo | an Action that does more because something else happened first this quarter | `combo`, `g.isCombo()` |
| Agenda | what the next quarter is about: the safe one, or a risk with a reward. Picked after the Perk | `AGENDAS`, `s.agenda` |
| Matching set | two or more products from the same line. They help each other | `g.matching()` |
| Multiplier | a bonus with an ×. It multiplies everything, where a % only adds up | `g.multipliers()` |
| CEO Power | a CEO's special ability | `abilities` |
| Perk | a permanent bonus for the run | `PERKS` |
| Common, Rare, Epic | a Perk you pick again goes up one of these | `tiers`, `g.tier()` |
| Duo Perk | a Perk that needs two playstyles before it turns up | `duo` |
| Playstyle | a group of Perks that work together, like The Axe | `STYLES` in `perks.js` |
| Curveball | something that is about to happen to the whole company, one per quarter. You see it coming, and the next one too | `EVENTS`, `s.curveballs`, `s.ahead` |
| Weak against | the kind of Action that also pays when you play it on a Curveball | `weak` |
| Handled | a Curveball you played an Action on. It doesn't come | `g.counter()` |
| Staff Drama | a personal curveball about one of your people | `STAFF_NEWS` |
| Board Meeting | after Q4 and Q8: convince 2 of 3 directors | `board.js` |
| Patience | what a director has left. At 0 they're convinced | `d.left` |
| Pitch | what you do yourself at the Board, once | `PITCHES` |
| Contribution | what you add by tapping while the quarter runs: $1,000 a tap | `contribution.js` |
| Strengths / Weaknesses | a CEO's pros and cons | `pros`, `cons` |
| CEO Meter | Hype, Brand Loyalty, Regulatory Heat or Influence | `s.c.meter` |
| Collection | the tab on the start screen with everything that can turn up in a run | `SHELVES` in `screens.js` |
| Skeleton risk | the chance that the Curveball is a scandal | `s.skeletons` |

Ids in code can stay as they are. Words on screen can't.

## Words to avoid

| Don't say | Say |
|---|---|
| move, action card, card | Action |
| counter, block | play it on the Curveball |
| reroll | Veto |
| ability, superpower | CEO Power |
| job, role (for what somebody is good at) | Skill, or Specialty |
| age, life, popularity (of a product) | Demand |
| trait | Quirk, or Promotion |
| personal news, staff news | Staff Drama |
| event | Curveball |
| contract, quest, mission, bet (for the choice between quarters) | Agenda |
| synergy, chain (for Actions) | Combo |
| department, team, seat, slot (for a place to work) | the product |
| staff, employees (for the ones with a name) | your people |
| relic, upgrade, buff | Perk |
| turn (for a quarter) | Quarter |
| game (for one playthrough) | Run |

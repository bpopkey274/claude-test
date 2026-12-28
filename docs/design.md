# Design

Goal: every run feels different, you remember who worked for you, the end of a quarter is exciting, and the game is properly funny.

## How a quarter works

1. **Plan.** See this quarter's Curveball coming, and the one after it. Put your people on your products, launch or relaunch one, and play your hand of 3 Actions: for what they say, or on the Curveball. The forecast moves with every tap.
2. **Run.** 13 weeks in 8 to 15 seconds. It stops for the Curveball, if you let it come, and for a Staff Drama, and your answer counts from that week on.
3. **After.** The results, then one screen at a time: a promotion, the Board Meeting (Q4 and Q8), somebody to hire, a Perk, and the Agenda for the next quarter.

The Plan is where you react, After is where you build. That's why hiring isn't an Action, and why launching and relaunching have their own allowance (a release): an Action is about this quarter, a person or a product is about the run.

What a product earns is a multiplication: its size, its Demand, how well its people cover its needs, headcount, morale and rep, its odd rule, its matching set, bonuses, multipliers. The product's sheet shows every factor. Profit is what the products earn minus pay, plus one-offs. Actions are paid in cash and never touch the profit.

## Demand, needs and skills

- A product needs a mix of Tech, Sales and Ops. The people on it, plus or minus what the CEO is like, cover it. A point over a need does nothing for Demand, but earns 3% more money (`SPARE`), so every level and every hire counts right away.
- How much is covered counts a bit for this quarter's money, and more for its **Demand**: 80% holds it, everything raises it, half drops it fast. The numbers are `HOLD`, `PULL` and `FIT` in `js/engine.js`.
- The main need grows by 1 every quarter (1.5 for Pivot King, half for the Emperor). A great team can keep a product in Boom for a whole run, but it ties up your best people while the others go without.
- A relaunch resets the needs, and Demand with them. It saves a product that's Fading and wastes one that's booming.
- A specialty is +1 in every skill on one product line. Four lines, so it's common enough to plan around.
- A level is one skill point, in whatever the product is most short of. Where you put somebody is who they become.

## How a build takes off

- **% adds up, × multiplies.** Most bonuses are a % and go into one sum. Every playstyle has one Perk with an ×, like "×1.06 for every relaunch". Those multiply each other and everything else, and have no cap. A build is one × and the things that feed it.
- **A big win is yours to keep.** The Targets are known from day one, and beating one by a lot raises nothing. They climb steeply instead: a company that doesn't build something falls behind around Q5. The curve is `BASE_TARGET` and `CLIMB` in `js/engine.js`.
- **Products help each other.** Products from the same line are a matching set (`MATCH`), and some send Demand to the others (`feeds`, `PIPELINE`). The other choice is to spread out over four lines, so that everybody has a home.

## What makes a good Combo

About a third of the Actions have one: `combo: { after, desc }`. It's what the Action does if something with that tag happened earlier in the quarter. The order you do things in is the puzzle.

- The first Action has to be worth it by itself. The Combo is the reason to do it first.
- It makes sense as a story: marketing works better after a launch, an offsite after layoffs.
- It does more of what the Action does, or takes the sting out. Not a third effect to remember.
- An Action that fits one you already have in your hand is dealt 2.5 times as often, otherwise there'd be nothing to plan.

## What makes a good Agenda

After the Perk you pick what the next quarter is about: Business as Usual, which is always there, or one of two risks. A risk has a catch that counts for the whole quarter and a reward that only counts if you beat the Target.

- The catch changes how you play the quarter. The reward changes the run.
- It's right for a strong company and wrong for a weak one, or the other way around. Never both.
- Q8 has no Agenda. It has the Board.

## The Curveball and your hand

- Every Curveball is weak against one kind of Action (`weak`, a topic people love or hate). Any Action makes it go away. The right kind also pays a fifth of a quarter (`HANDLED`).
- So every Action has two uses, and the question is always which one is worth more now. Some Curveballs are worth letting in: their choices are in the sheet before you decide.
- The next one is known too. Holding an Action for it is the plan.
- A scandal can still push in front. That's what Skeleton risk is.
- A bad hand is never the end: a Veto swaps one Action, and the wrong one still handles the Curveball.

## Who you can afford

Hiring costs cash, and levels. The payroll limit (`PAYROLL` in `js/engine.js`) lets everybody you started with grow, or a full house of juniors, but not both. Over it, somebody has to leave before somebody joins. People who learn past the limit stay: you only pay for it when you want someone new.

## What makes a good Action

There are 60, and you draw 3 a quarter: 1 for products, 1 for people, 1 for the company. You may play all of them.

- It's a trade or a bet. If you'd always take it, it's not an Action, it's a bonus.
- It has one or two effects, and you can see them on the card.
- Somebody loves it and somebody hates it (`tags`). That's how a company-wide decision becomes personal.
- It can be right in Q2 and wrong in Q7.

## What makes a good product

One odd rule that changes who you put on it or what you do to it. "Earns more" is not a rule. "Earns double while morale is under 40" is.

## What makes a good Perk

- It changes what you **do**, not just what you have. "+2% growth" is a coupon. "Layoffs earn money" is a plan.
- You can say what it wants in one sentence.
- It gets better next to at least one other Perk, and awkward next to another.
- It has a cost, a limit or a condition, so it isn't right for every run.
- You notice when it triggers.

## Playstyles

A run should lean toward one of these by the middle:

| Playstyle | The idea |
|---|---|
| The Axe | Headcount is a number. It can go down. |
| The Closet | Scandals are a business model. |
| The Tiny Team | Fewer people, bigger titles. |
| The Candle | Rest is a competitor's strategy. |
| The Relaunch | It isn't old. It's back. |
| The Graveyard | We're best known for what we stopped. |

Each has three Perks, marked with a `style` in `js/perks.js`. You pick one of three before Q1, always from three different playstyles, and one after every quarter but the last. Perks from a playstyle you already have are offered 2.2 times as often. Seven Perks belong to no playstyle, and every CEO has one of their own.

- **Pick one again and it goes up:** Common, Rare, Epic. Only Perks with a number that can grow have `tiers`.
- **Duo Perks** need a Perk from two playstyles. They're where a run gets silly: two things you were doing anyway start feeding each other.
- **Vetoes** keep it from being luck. You start with 2 and get one for every Target you beat. One shows you other Perks, or banishes one for the run.

The evals print a win rate per Perk and per playstyle, and force every pair inside a playstyle as an opening. They warn if one Perk is far above the rest, a playstyle almost never wins, or a pair nearly always does. Win rates for "owned" are flattered (long runs collect more Perks), so compare Perks with each other, not with the overall rate.

## Balance targets

The bands are in `BANDS` in `tests/evals.js`, and that's the only place they're written down. In words:

- A casual player, who doesn't work anything out, wins about 1 run in 3 with every CEO. A player who tries everything first wins most of them, by a lot: builds have no cap, so they end at several times the Target. Tune for the casual player first.
- No CEO is far easier than the others.
- Random tapping and doing nothing rarely win.
- Few runs die in the first four quarters.
- The Board says no often enough to be worth preparing for.
- No single Action is a must-pick, and the economy doesn't run away.

The casual player in `tests/policies.js` stands for a person, so don't make it cleverer to make a number pass. At 50 runs a win rate is only good to about 14 points either way, so the check allows for the noise. To tune a CEO, use `--runs 400`. Ten runs is only good for spotting crashes. Save a new baseline when a change is meant to move the numbers.

## Decisions

| Decision | Why |
|---|---|
| 8 quarters, not 12 | 12 was too long, and the last ones felt the same. |
| Products instead of Departments | You can like a toaster. Nobody ever liked Ops. What it needs keeps growing, so the plan has to change. |
| Demand instead of an age | Products used to boom and fade on a timer, whatever you did, and relaunching was always the answer. Now a product can boom late, hold, flop or come back, and who works on it decides which. |
| Three skills and a specialty instead of four jobs | The right job was a yes or no that changed with the stage, so moving people was a chore on a schedule. A mix has better and worse answers, and people have a home. |
| No market trends | People should be the reason a product does well. Luck would have hidden that. |
| 8 people with names, and headcount as one number | You can't get attached to forty people, and you can't lay off forty people you're attached to. The Axe needs a crowd, the drama needs a face. |
| Up to 3 people on a product, and points over its needs earn a little extra | One per product left a hole whenever somebody was poached or burned out. |
| People learn by doing, and on their specialty they learn faster | The person you kept since Q1 should be the best you have. |
| A hand of 3 Actions, and you may play all of them | With 6 on offer and 3 to pick, the good ones were always the same. Now the question is what to do with what you drew. |
| Hiring isn't an Action | It competed with things that help now, and lost, or won every time. It's a choice about the run, so it sits with the Perk. |
| One release a quarter | Launching and relaunching are about the run as well. Pivot King gets two, because relaunching is the character. |
| You see Curveballs coming, and can play an Action on them | Bad luck you couldn't do anything about isn't tension. Now losing to one is a decision. |
| A payroll limit in levels | With only cash in the way, everybody ended with the same 8 people. |
| Subscriptions are an Action like any other | Always there, they were a chore every quarter. |
| Curveballs and Staff Drama interrupt the quarter | The quarter used to be a film about decisions you'd already made. Now some are made while it plays. |
| Shareholders take half of every profit | With all of it, cash piled up by Q5 and prices stopped mattering. Losses are all yours, because they would be. |
| Actions never come out of profit | Otherwise the best way to beat a Target is to do nothing. |
| Two big Board Meetings instead of a small one after every Strike | It was a coin flip you could repeat. Now you know for four quarters who is coming and what they hate. |
| Q8 ends at the Board, whatever the numbers say | The last quarter needs a last boss. |
| You can't lose your only product | A company with nothing to sell has nothing to do either. |
| A Vice President can turn up in a later run | A small thread between runs, without an upgrade tree. Never with a shared seed, so a challenge stays fair. |
| Targets are known from day one and climb steeply. A big quarter doesn't raise the next one | They used to follow you up, so a build that took off was punished for it. Now the fun part of a run is outgrowing them. |
| An × on one Perk per playstyle, without a cap | With only % a tenth bonus felt like nothing. Severance Package keeps its cap: it's money, not growth, and you could lay people off in a loop. |
| An Agenda between quarters | Every quarter asked the same thing of you. Now a strong company can choose a harder one, and a weak one can catch its breath. |
| Combos show what they wait for, and what sets them up | Finding out by accident is luck. Seeing it on the list is a plan. |
| The Collection shows everything as unlocked | It's a preview of unlocking things. Nothing is locked, so it can't be in the way of a first run. |
| You pick a Perk after every quarter, hit or miss | A run that starts badly still gets to build a playstyle. |
| You pick a Perk before Q1 | The run has a plan from the first tap. |
| Severance Package may earn 35% of a quarter's product money at most | Laying everybody off is a style, not an exploit. The evals check it. |
| CEOs are balanced with `targetMult` first, then at the Board | Targets don't move by themselves anymore, so a few % on them is a small, honest step. Patience is a big one: a point for every director is worth up to 25 points of win rate, so change it in small steps. |
| Pivot King may relaunch more than the others | Their products' needs grow 50% faster. |
| Tapping while the quarter runs earns $1,000 a tap, 100 taps at most | You should feel busy and matter very little. That's the joke. It can still tip a very close quarter, and the CEO will never let it go. |
| The forecast is exact when there is no luck in it, and absent when there is | Tension comes from watching it happen, not from hiding numbers. |
| Shuffles use `g.shuffle()` | Sorting with a random comparator gave different games in different browsers. |
| Codes stay, words change | Renaming ids breaks saves and seeds and helps nobody playing. |
| Content and art are separate | Text, rules and pictures change at different speeds, and by different hands. |

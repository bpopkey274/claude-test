# Design

Goal: every run feels different, you remember who worked for you, the end of a quarter is exciting, and the game is properly funny.

## How a quarter works

1. **Plan.** You see this quarter's Curveball coming, and the one after it. Put your people on your products, launch or relaunch one, draw 5 Actions and play up to 3. Swap the ones you don't want, twice. If you feel good about it, raise your own Target.
2. **Run.** 13 weeks in a few seconds. It stops for the Curveball, if you let it come, and sometimes for a Staff Drama. Then the count.
3. **After.** The results, then one screen at a time: a promotion, the Board Meeting (Q4 and Q8), the shop, and the Agenda for the next quarter.

The Plan is where you react, the shop is where you build. That's why hiring isn't an Action, and why launching and relaunching have their own allowance (a release).

## Revenue × Hype

Profit is **Revenue × Hype**, and that's the whole sum. Revenue is what products and people do. Hype is what everybody says about it.

- **Every source goes off by itself, in order:** products from left to right with the people on them, matching sets, the Play, the CEO, then Perks from left to right, pay last. `g.triggers()` is the list, `g.tally()` adds it up, the count on screen plays it back. If you can't see it go off, it isn't in the game.
- **+ adds, × multiplies what's there at that moment.** So a × Perk belongs to the right of a + Perk. The order is the player's to work out, and free to change.
- **Neither half wins alone.** A build that only grows Revenue falls behind, and Hype times nothing is nothing.
- **Plan shows the sum before Perks.** All the facts are there, and the last bit of arithmetic is left for the count. That's the moment you hold your breath.
- **Actions are paid in cash and never touch the profit.** Otherwise the best way to beat a Target is to do nothing.
- Hype starts at `HYPE` every quarter. What you gain for one quarter goes, what says "all run" stays.

## Demand, needs and skills

- A product needs a mix of Tech, Sales and Ops. The people on it, plus or minus what the CEO is like, cover it. A point over a need does nothing for Demand, but brings in 3% more Revenue (`SPARE`), so every level and every hire counts right away.
- How much is covered counts a bit for this quarter's Revenue, and more for its **Demand**: 80% holds it, everything raises it, half drops it fast. The numbers are `HOLD`, `PULL` and `FIT` in `js/engine.js`.
- The main need grows by 1 every quarter (1.5 for Pivot King, half for the Emperor). A great team can keep a product in Boom for a whole run, but it ties up your best people while the others go without.
- A relaunch resets the needs, and Demand with them. It saves a product that's Fading and wastes one that's booming.
- A specialty is +1 in every skill on one product line. Four lines, so it's common enough to plan around.
- A level is one skill point, in whatever the product is most short of. Where you put somebody is who they become.

## How a build takes off

- **Every playstyle has one Perk with an ×**, like "×1.06 for every relaunch", and no cap. A build is one × and the things that feed it.
- **A big win is yours to keep.** The Targets are known from day one, and beating one by a lot raises nothing. They climb steeply instead: a company that doesn't build something falls behind around Q5. The curve is `BASE_TARGET` and `CLIMB` in `js/engine.js`.
- **Five slots.** From the sixth Perk on, buying one means selling one. What you let go is half of a build.
- **Products help each other.** Products from the same line are a matching set (`MATCH`), and some send Demand to the others (`feeds`, `PIPELINE`). The other choice is to spread out over four lines, so that everybody has a home.

## The hand

You draw 5 Actions and play up to 3. What they have in common is a **Play**, and it adds Hype (`js/plays.js`). Only the best one counts.

- An Action counts for the kind it is and for every topic it's about, also when you play it on the Curveball.
- So a hand asks three things at once: what does it do, what does it make together, and who hates it. Those should disagree most of the time.
- Every topic needs at least six Actions, or its Campaign never happens.
- Two swaps of any size. Actions you don't play pay a little into the budget, so a small Play can be the right one.
- A Playbook from the shop raises one Play for the run. That's a build too.

## The shop

After every quarter but the last: 3 Perks, 3 candidates, 2 Expenses, and everything costs cash.

- **The budget doesn't grow with your profit** (`BUDGET`). A big quarter is its own reward. If it also bought more, the first good quarter would decide the run.
- **Interest makes waiting a choice.** Every $5M you keep earns $1M, up to $4M.
- New stock costs more every time, until the next shop.
- There should always be one thing more that you want than you can pay for.

## Raising the Target

In the Plan, before you Run, you can raise this quarter's Target by a fifth, up to three times (`RAISE`). Beat it and the budget is bigger. It's the strong player's way to spend a strong quarter, and nobody has to.

## What makes a good Combo

About a third of the Actions have one: `combo: { after, desc }`. It's what the Action does if something with that tag happened earlier in the quarter. The order you do things in is the puzzle.

- The first Action has to be worth it by itself. The Combo is the reason to do it first.
- It makes sense as a story: marketing works better after a launch, an offsite after layoffs.
- It does more of what the Action does, or takes the sting out. Not a third effect to remember.
- An Action that fits one you already have in your hand is dealt 2.5 times as often, otherwise there'd be nothing to plan.

## What makes a good Agenda

After the shop you pick what the next quarter is about: Business as Usual, which is always there, or one of two risks. A risk has a catch that counts for the whole quarter and a reward that only counts if you beat the Target.

- The catch changes how you play the quarter. The reward changes the run.
- It's right for a strong company and wrong for a weak one, or the other way around. Never both.
- Q8 has no Agenda. It has the Board.

## The Curveball and your hand

- Every Curveball is weak against one kind of Action (`weak`, a topic people love or hate). Any Action makes it go away. The right kind also adds a fifth of a quarter's Revenue (`HANDLED`).
- So every Action has two uses, and the question is always which one is worth more now. Some Curveballs are worth letting in: their choices are in the sheet before you decide.
- The next one is known too. Holding an Action for it is the plan.
- A scandal can still push in front. That's what Skeleton risk is.
- A bad hand is never the end: you can swap it, and the wrong Action still handles the Curveball.
- In Q4 and Q8 one of the directors adds a **Board Rule**. You know it from the day you know who is coming, so there's time to build around it. It bends one rule and never takes away what you built.

## Who you can afford

Hiring costs cash, and levels. The payroll limit (`PAYROLL` in `js/engine.js`) lets everybody you started with grow, or a full house of juniors, but not both. Over it, somebody has to leave before somebody joins. People who learn past the limit stay: you only pay for it when you want someone new.

## What makes a good Action

There are 60. You draw 5 a quarter, at least one of each kind, and play up to 3.

- It's a trade or a bet. If you'd always take it, it's not an Action, it's a bonus.
- It has one or two effects, and you can see them on the card.
- Somebody loves it and somebody hates it (`tags`). That's how a company-wide decision becomes personal.
- It can be right in Q2 and wrong in Q7.

## What makes a good product

One odd rule that changes who you put on it or what you do to it. "Earns more" is not a rule. "Earns double while morale is under 40" is.

## What makes a good Perk

- It adds Hype, multiplies Hype or changes a rule, and you can see it go off in the count.
- It changes what you **do**, not just what you have. "+2 Hype" is a coupon. "Layoffs earn money" is a plan.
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

Each has three Perks, marked with a `style` in `js/perks.js`. You pick one of three before Q1, always from three different playstyles, and buy the others. Perks from a playstyle you already have are offered 2.2 times as often. Seven Perks belong to no playstyle, and every CEO has one of their own.

- **Buy one again and it goes up:** Common, Rare, Epic. Only Perks with a number that can grow have `tiers`.
- **Duo Perks** need a Perk from two playstyles. They're where a run gets silly: two things you were doing anyway start feeding each other.
- **New stock and Never again** keep it from being luck. One shows you other things, the other takes a Perk out of the run.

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
| Draw 5 Actions, play up to 3, and what they have in common counts | With 3 drawn and 3 played there was nothing to choose. Now the best Action and the best Play are often not the same. |
| Hiring isn't an Action | It competed with things that help now, and lost, or won every time. It's a choice about the run, so it's in the shop with the Perks. |
| One release a quarter | Launching and relaunching are about the run as well. Pivot King gets two, because relaunching is the character. |
| You see Curveballs coming, and can play an Action on them | Bad luck you couldn't do anything about isn't tension. Now losing to one is a decision. |
| A payroll limit in levels | With only cash in the way, everybody ended with the same 8 people. |
| Subscriptions are an Action like any other | Always there, they were a chore every quarter. |
| Curveballs and Staff Drama interrupt the quarter | The quarter used to be a film about decisions you'd already made. Now some are made while it plays. |
| A fixed budget, and profit isn't cash | When half the profit was yours, cash piled up by Q5 and prices stopped mattering. |
| Actions never come out of profit | Otherwise the best way to beat a Target is to do nothing. |
| Two big Board Meetings instead of a small one after every Strike | It was a coin flip you could repeat. Now you know for four quarters who is coming and what they hate. |
| Q8 ends at the Board, whatever the numbers say | The last quarter needs a last boss. |
| You can't lose your only product | A company with nothing to sell has nothing to do either. |
| A Vice President can turn up in a later run | A small thread between runs, without an upgrade tree. Never with a shared seed, so a challenge stays fair. |
| Targets are known from day one and climb steeply. A big quarter doesn't raise the next one | They used to follow you up, so a build that took off was punished for it. Now the fun part of a run is outgrowing them. |
| Revenue × Hype instead of one long list of percentages | Nobody could say why a quarter went well. Two numbers and everything that touches them going off in turn, and everybody can. |
| Five Perk slots, and their order counts | With a free Perk every quarter and room for all of them, there was nothing to give up. |
| No × has a cap | With only % a tenth bonus felt like nothing. Severance Package keeps its limit: it's money, and you could lay people off in a loop. |
| An Agenda between quarters | Every quarter asked the same thing of you. Now a strong company can choose a harder one, and a weak one can catch its breath. |
| Combos show what they wait for, and what sets them up | Finding out by accident is luck. Seeing it on the list is a plan. |
| The Collection shows everything as unlocked | It's a preview of unlocking things. Nothing is locked, so it can't be in the way of a first run. |
| A shop after every quarter, hit or miss | A run that starts badly still gets to build, only with less. |
| You pick a Perk before Q1 | The run has a plan from the first tap. |
| Severance Package may bring in 30% of a quarter's Revenue at most | Laying everybody off is a style, not an exploit. The evals check it. |
| CEOs are balanced with `targetMult` first, then at the Board | Targets don't move by themselves anymore, so a few % on them is a small, honest step. Patience is a big one: a point for every director is worth up to 25 points of win rate, so change it in small steps. |
| Pivot King may relaunch more than the others | Their products' needs grow 50% faster. |
| Tapping while the quarter runs earns $1,000 a tap, 100 taps at most | You should feel busy and matter very little. That's the joke. It can still tip a very close quarter, and the CEO will never let it go. |
| The Plan shows the sum before Perks | It used to forecast the quarter exactly, and then the quarter was a formality. |
| Staff Drama in a third of the quarters | Every quarter it was a habit. Now it's news. |
| You can raise your own Target | The strong player used to coast. Now there's always a harder version of this quarter, and they asked for it. |
| The phone is held sideways | Products, Perks, hand and the sum have to be on one screen, because you weigh them against each other. Held upright, that was a lot of scrolling. |
| Shuffles use `g.shuffle()` | Sorting with a random comparator gave different games in different browsers. |
| Codes stay, words change | Renaming ids breaks saves and seeds and helps nobody playing. |
| Content and art are separate | Text, rules and pictures change at different speeds, and by different hands. |

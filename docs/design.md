# Design

Goal: as simple to play as Balatro, with as much depth, and properly funny. People are the cards, what you launch is the poker hand, executives are the jokers, editions are the foil cards, directors are the boss blinds.

## What makes it work

- **One sum.** Revenue × Hype against a Target. Anything new should show up in that sum, or in which people you have.
- **Two verbs.** Launch and Fire. Think hard before adding a third.
- **Jokes sit in the details.** Rules are short and plain; the joke is in the sheet you open, so nothing has to be read twice.

## What makes a good executive

- One rule, in one sentence. The card on the shelf shows all of it.
- It changes what you **do** (whom you fire, whom you keep, what order), not just how big the number is.
- It's better next to some executives and awkward next to others. Order matters: + before ×.
- You notice when it goes off.

## Directors, words and items

- A director makes you play one quarter differently. Never a rule that can make a launch impossible.
- A word is a reward: a small permanent bonus you can see in the product's name.
- A shop item changes the company (levels, departments, who's in it) or your cash, once.

## Balance

The numbers live in `js/engine.js` (`TARGETS`, `MONEY`), `js/sets.js` and `js/executives.js`. Check with `tests/sim.js`.

- The aim: a casual player wins 20–40% of runs, a careful one 60–90%.
- On 2027-01-02: casual 19% of 120, careful 96% of 24. Too easy once you know it well.
- In the same runs the strongest executives were Copy, Exit, Minimalism and Yes; the weakest Memory, Seniority, Legal and Synergy. Samples are small, so check again before changing one.
- Tune for the casual player first, and don't make the casual bot cleverer to make a number pass.
- A few dozen runs only show big differences. Use a few hundred before acting on a small one.

## Not settled

- **Fire only, no discard.** Being tried. Firing saves $0.5M in wages each, because without that it wasn't worth it.
- **The other four CEOs.** Design them once the plain game is right. Each should change how a run is played, not just how it starts. Ideas so far:
  - Pivot King: no firing, only reorganizing. People come back next quarter in another department.
  - Legacy Emperor: four relatives who can't be fired and always take the credit.
  - Technoking: firing takes everybody in front of you at once, but people can work twice.
  - Contrarian Patriarch: low levels score the most, and taking the credit costs a level.

## Habits that keep the code honest

- Ids don't change when words do: renaming an id breaks saves and seeds.
- Targets are known from the start, and beating one by a lot doesn't raise the next.

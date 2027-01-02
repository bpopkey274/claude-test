# UI

Phone only, **held sideways**: two hands, two thumbs. Design at 750×342, which is what Safari leaves of an iPhone 13, and check it at 844×390 too. Bigger screens just show a phone in the middle. Held upright, the game turns itself, so a locked screen works as well.

## Sizes

- **Tap targets:** 44 px high or more for anything that changes the run. Everything else is at least 34 px, with space around it.
- **Text:** nothing below `--t1` (12 px). Anything you need to read to decide is `--t2` (13 px) or bigger, in `--body`.
- **Headline lettering** (`--head`) is for headings, labels and numbers. Never for a sentence.
- Text sizes, colors, fonts and borders come from `art/<style>/theme.css`. Only layout goes in `css/style.css`.

## What to use when

| You want to... | Use |
|---|---|
| offer a Perk, or anything else with a picture, a joke and an effect | `card()` in `js/ui.js` |
| offer an Action | a tile in the hand: picture, name, cost, its topics, and one mark (Handles it, Combo, Held). The effect, the joke and the faces are in its sheet |
| sell something | a tile in the shop (`.ware`): picture, name, price. Its sheet has the effect and the button |
| answer a Curveball or Staff Drama | `choiceButton()`: full width, stacked, label then effect |
| show a person | `face()`, with `skillTags()` for the three skills and `lineTag()` for the specialty |
| show a fact about a person | a badge (`.tag`), and what it does right next to it |
| show details or act on one thing without leaving the screen | a sheet over the table. The sidebar stays visible, so the sum does too |
| move the run forward | one `.btn.primary` per screen. Nothing else gets its color |
| do something you can't undo | a second tap to confirm |

## Less at once

The game knows a lot. A screen shows what the next decision needs, and the rest is one tap away.

- **The sidebar is the sum.** On the left, on every screen of a run: the Target, Revenue × Hype, what that makes, cash. Revenue is always one color and Hype always the other, everywhere.
- **The Plan is a table.** Perks and what's coming on top, your products in the middle, your hand at the bottom, next to Swap and Run. All of it fits without scrolling. Tap anything for more.
- **The count happens on the same table.** What goes off jumps and says what it added, and the sidebar moves. Nothing opens over it.
- **One thing at a time after the quarter.** The results, a promotion, the Board, the shop, the Agenda. Never two on one screen.
- **Numbers big, stories small.** Morale, rep, Skeletons and the CEO Meter are small, the rest is in Stats.
- An effect gets two lines in a list. If it needs three, the sheet has the rest.

## Habits

- Show the number and the consequence before the tap, not after. An Action's sheet shows the sum before and after, the Play it makes, and who gets happy or unhappy. If there's luck in it, it says that instead.
- If something is locked, say why on the thing itself.
- The most important thing is visible without scrolling. The button that moves the run forward sticks to the bottom.
- An Action's sheet has two buttons next to each other: do it, or play it on the Curveball. The second one is gold when that also pays.
- Your Perks are always in the Plan. A gold edge means there's a button to press.
- Respect `prefers-reduced-motion`. Any animation can be skipped.
- The quarter plays on one screen without scrolling. Tapping is leading there, so skipping to the next stop has its own button. With reduced motion it runs just as long, so taps are worth the same, but nothing flies around.
- `js/results.js` plays back money the rules have already worked out, and counts taps. It never decides anything: `g.answer()` and `g.endQuarter(taps)` do.
- After a screen where people tap fast, ignore taps for half a second, or they'll pick something by accident.

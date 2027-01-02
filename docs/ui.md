# UI

Phone only: 390 px wide, one hand, one thumb. Bigger screens just show a phone in the middle.

## Sizes

- **Tap targets:** 44 px high or more for anything that changes the run. Small glyph buttons in the top bar: 34 px, with space around them.
- **Text:** nothing below `--t1` (12 px). Anything you need to read to decide is `--t2` (13 px) or bigger, in `--body`.
- **Headline lettering** (`--head`) is for headings, labels and numbers. Never for a sentence.
- Text sizes, colors, fonts and borders come from `art/<style>/theme.css`. Only layout goes in `css/style.css`.

## What to use when

| You want to... | Use |
|---|---|
| offer a Perk, or anything else with a picture, a joke and an effect | `card()` in `js/ui.js` |
| offer an Action | a tile in the hand: picture, name, cost, and one mark (Handles it, Combo, Held). The effect, the joke and the faces are in its sheet |
| offer a person | a row: face, skills, specialty, Quirk with its effect, cost. The sheet has the rest, and who leaves if there's no room |
| answer a Curveball or Staff Drama | `choiceButton()`: full width, stacked, label then effect |
| show a person | `face()`, with `skillTags()` for the three skills and `lineTag()` for the specialty |
| show a fact about a person | a badge (`.tag`), and what it does right next to it |
| show details or act on one thing without leaving the screen | a bottom sheet |
| move the run forward | one `.btn.primary` per screen. Nothing else gets its color |
| do something you can't undo | a second tap to confirm |

## Less at once

The game knows a lot. A screen shows what the next decision needs, and the rest is one tap away.

- **Three steps, always on top:** Plan, Run, After. That's the whole quarter.
- **The Plan is a list of products.** Each row has its picture, the people on it, what it earns, what it needs, and its Demand with an arrow for where that's going. Tap the product, a face or the plus for more.
- **Your hand is always at the bottom of the Plan**, next to Run. What's coming is at the top, what you have is in the middle, what you can do about it is under your thumb.
- **One thing at a time after the quarter.** The results, then a promotion, then the Board, then somebody to hire, then a Perk, then the Agenda. Never two on one screen.
- **Numbers on top, stories below.** Cash, Target and forecast are big. Morale, rep, Skeletons and the CEO Meter are small, the rest is in Stats.
- An effect gets two lines in a list. If it needs three, the sheet has the rest.

## Habits

- Show the number and the consequence before the tap, not after. An Action's sheet shows the forecast before and after, and who gets happy or unhappy. If there's luck in it, it says that instead.
- If something is locked, say why on the thing itself.
- The most important thing is visible without scrolling. The button that moves the run forward sticks to the bottom.
- An Action's sheet has two buttons next to each other: do it, or play it on the Curveball. The second one is gold when that also pays.
- Your Perks are always in the Plan. A gold edge means there's a button to press.
- Respect `prefers-reduced-motion`. Any animation can be skipped.
- The quarter plays in 8 to 15 seconds, on one screen without scrolling. Tapping is leading there, so skipping to the next stop has its own button. With reduced motion it runs just as long, so taps are worth the same, but nothing flies around.
- `js/results.js` plays back money the rules have already worked out, and counts taps. It never decides anything: `g.answer()` and `g.endQuarter(taps)` do.
- After a screen where people tap fast, ignore taps for half a second, or they'll pick something by accident.

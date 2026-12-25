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
| offer a Move, Perk, Curveball, CEO Power or board pitch | `card()` in `js/ui.js`, always |
| show a Staff Drama | its picture with the person's face in the corner, or just the face if the style has no picture |
| answer a Curveball or Staff Drama | `choiceButton()`: full width, stacked, label then effect |
| show a fact about a person | a badge (`.tag`). Quirks say "QUIRK:" |
| show details or act on one thing without leaving the screen | a bottom sheet |
| move the run forward | one `.btn.primary` per screen. Nothing else gets its color |
| do something you can't undo | `.btn.danger`, and a second tap to confirm |

## Habits

- Show the number and the consequence before the tap, not after.
- If something is locked, say why on the card itself.
- The most important thing is visible without scrolling.
- Money in, money out and profit stay pinned under the top bar (not on a Curveball, which needs the room). A change slides the bars and shows the difference. It's a forecast, so it says so.
- A department leads with what it's worth in dollars.
- While staffing up, the news sits above the step. A Curveball and the results come before the news.
- Your Perks are always on the Play screen. A gold edge means there's a button to press.
- Every step says where you are: "STEP 2/4 · CURVEBALL".
- Respect `prefers-reduced-motion`. Any animation can be skipped.
- The quarter plays out in 8 to 15 seconds, on one screen without scrolling. Tapping is leading there, so skipping has its own button. With reduced motion it runs just as long, so taps are worth the same, but nothing flies around.
- When you tap, the CEO rises over the office for about a second, then sinks for at least three. The Departments' money stays readable the whole time.
- `js/results.js` plays back a rehearsal of the quarter (`g.rehearse()`) and counts taps. It never decides anything: `g.endQuarter(taps)` does.
- After a screen where people tap fast, ignore taps for half a second, or they'll pick a Perk by accident.

# The Climb

CEO Simulator, reimagined as a small deck-builder in the spirit of Slay the Spire. It doesn't use the rules or the words of the game in the repo root, only its drawings (`art/paper/`) and people's faces (`js/people.js`).

**The whole idea:** you're a CEO going up nine floors to see the Board. Every room is a meeting, and a meeting is a fight: your Confidence against their Patience.

- **Who you meet** is always a business phrase taken literally: the Elephant in the Room, the Cash Cow, the Chair of the Board, who is a chair. If a new one needs explaining, it doesn't belong.
- **Cards** are things a CEO says or does in a meeting. A card has one or two effects, and makes some other card better. No plain "the same, but bigger" cards.
- **What kind of CEO you are** comes first: the Visionary (Ego), the Stonewaller (block), the Interrogator (Rattled), the Fast Talker (many small cards) or the Delegator (people and blame). It gives you three cards, and at least one of your kind in every choice.
- **The one twist:** your people each help a little. Blame one and what's coming never lands, but they're gone, and the Chair knows.
- Five words to learn: coffee, block, Rattled, Ego, blame. Adding a sixth needs a very good reason.

```sh
python3 -m http.server 8000          # from the repo root, then http://localhost:8000/next/
node next/tests/sim.js               # whole climbs without a screen: crashes, saves, same seed same climb, win rates
node next/tests/browser-play.js      # whole climbs by tapping, on an iPhone 13 screen
node next/tests/hands.js             # every card in every size of hand, on three phones
```

Open any screen directly: `next/?test=fight&who=whale`. The list is at the bottom of `js/main.js`.

| File | What's in it |
|---|---|
| `js/cards.js` | Cards and people |
| `js/meetings.js` | Who you meet, and the ??? rooms |
| `js/engine.js` | The rules. No DOM, state is JSON, all luck through `g.rand()` |
| `js/art.js` | Which drawing belongs to which id |
| `js/main.js`, `style.css` | The screens |

**Balance to keep** (`sim.js`): the casual bot wins a little over half, no kind of CEO is far ahead of the others, and never blaming anyone should be hard but possible.

English only for now.

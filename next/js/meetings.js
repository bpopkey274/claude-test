// Who you meet: business phrases, taken literally. And what happens in the rooms where nobody wants a meeting. Data only.
//   patience  their health
//   grudge    extra damage on every hit, for everybody you have blamed
//   moves     what they do, in order, over and over: hit / times, block, ego (every hit does that much more), rattle (you), todo (Action Items in your deck)
export const THEM = {
  // ---------- first floors
  copycat: { name: 'The Copycat', patience: 51, joke: 'He is an actual cat. He is on slide nine of your deck.', moves: [{ says: 'Says what you just said', hit: 10 }, { says: 'Says it louder', hit: 14 }, { says: 'Hides behind your slide', block: 7, hit: 6 }] },
  ducks: { name: 'Your Ducks in a Row', patience: 45, joke: 'It took eleven months. They are looking at you.', moves: [{ says: 'Three of them quack', hit: 2, times: 3 }, { says: 'Four of them quack', hit: 2, times: 4 }, { says: 'They get back in the row', block: 6, ego: 1 }] },
  // ---------- further up
  bear: { name: 'The Bear Market', patience: 78, late: true, joke: 'He is sitting at your desk. He has moved your family photos.', moves: [{ says: 'Sighs at a chart', hit: 8, rattle: 1 }, { says: 'Sighs at a bigger chart', hit: 19 }, { says: 'Hibernates', block: 12 }] },
  wolf: { name: 'The Lone Wolf', patience: 69, late: true, joke: 'He is not a team player. HR has stopped asking.', moves: [{ says: 'Works from the moon', ego: 3 }, { says: 'Skips the agenda', hit: 12 }, { says: 'Bites the agenda', hit: 8, times: 2 }] },
  whale: { name: 'The Whale', patience: 93, late: true, joke: 'Your biggest client. He would like a bigger door.', moves: [{ says: 'Wants it in writing', hit: 10, todo: 1 }, { says: 'Gets wedged in the door', block: 10 }, { says: 'Leans on you', hit: 23 }] },
  cow: { name: 'The Cash Cow', patience: 88, late: true, joke: 'She pays for everything. She has started to mention it.', moves: [{ says: 'Mentions it', hit: 13 }, { says: 'Sends an invoice', hit: 7, todo: 2 }, { says: 'Mentions it again', hit: 20 }] },
  // ---------- the big meetings
  shark: { name: 'The Shark', patience: 118, big: true, joke: 'An investor. He is dripping on the carpet. He owns 6% of it.', moves: [{ says: 'Circles the table', hit: 13, ego: 2 }, { says: 'Smells weakness', hit: 8, times: 2, rattle: 1 }, { says: 'Shows you his teeth', hit: 20 }] },
  elephant: { name: 'The Elephant in the Room', patience: 126, big: true, joke: 'He has been in every meeting since March. He has the notes.', moves: [{ says: 'Is not mentioned', hit: 6 }, { says: 'Is still not mentioned', block: 10 }, { says: 'Sits on the agenda', hit: 12, todo: 1 }, { says: 'Is mentioned', hit: 46 }] },
  // ---------- the top floor
  chair: { name: 'The Chair', patience: 195, boss: true, joke: 'The Chair of the Board. People have asked. It is a chair.', grudge: 3, rule: 'Knows who you blamed. Every hit does 3 more for each of them.', moves: [{ says: 'Reads out the agenda', hit: 8, todo: 1 }, { says: 'Asks you to sit', hit: 14 }, { says: 'Creaks', block: 14, ego: 1 }, { says: 'Snaps', hit: 6, times: 3 }, { says: 'Leans back', rattle: 2, hit: 5 }] },
};

export const ROOMS = {
  meeting: { name: 'Meeting' }, big: { name: 'Big Meeting' }, hire: { name: 'Hire' }, rest: { name: 'Break Room' }, event: { name: '???' },
};
export const REST = 20;

// ---------- ??? rooms. Every choice says exactly what it does.  pick: which card, asked afterwards
export const EVENTS = {
  goat: { title: 'There Is a Goat', text: 'He is in reception with a box of his things. He would like a job with no responsibilities and all of the blame.', choices: [
    { label: 'Hire the goat', text: 'Greg joins your people. He does nothing.', needsChair: true, run: (g) => g.join('goat') }, { label: 'Eat lunch with the goat', text: '+8 Confidence.', run: (g) => g.heal(8) }] },
  post: { title: 'A LinkedIn Post', text: 'You have started a post called "What I learned from letting go." It needs a second sentence.', choices: [
    { label: 'Let something go', text: 'Remove a card from your deck.', pick: 'remove' }, { label: 'Like your own post', text: '+8 Confidence.', run: (g) => g.heal(8) }] },
  mba: { title: 'A Night MBA', text: 'It is two evenings, four thousand slides and a hat. The hat is not returnable.', choices: [
    { label: 'Take the class', text: '−6 Confidence. Improve a card.', run: (g) => g.hurt(6), pick: 'improve' }, { label: 'Just take the hat', text: '+6 Confidence.', run: (g) => g.heal(6) }] },
  box: { title: 'An Unlabelled Box', text: 'It hums. The delivery note says "as discussed."', choices: [
    { label: 'Open it', text: 'Add Moonshot to your deck, and an Action Item.', run: (g) => { g.add('moonshot'); g.add('todo'); } }, { label: 'Discuss it', text: 'Nothing happens, for an hour.', run: () => {} }] },
  fall: { title: 'A Trust Fall', text: 'Everyone is standing in a circle with their arms out. Several are on the phone.', choices: [
    { label: 'Fall', text: '−9 Confidence. Somebody new joins your people.', needsChair: true, run: (g) => { g.hurt(9); if (g.s.phase !== 'over') g.join(g.pick(g.strangers)); } }, { label: 'Hold the clipboard', text: '+5 Confidence.', run: (g) => g.heal(5) }] },
};

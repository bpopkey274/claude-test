// The forty people you start with: one of every level in every department, the same forty every run, so that you get to know them.
// Each is [name, skin, hair, haircut, shirt, expression]. The words are the ones art/paper/paper.js knows.
const P = {
  tech: [
    ['Milo', 'light', 'red', 'spiky', 'coral', 'keen'], ['Priya', 'brown', 'black', 'long', 'teal', 'focused'], ['Gus', 'pale', 'grey', 'short', 'navy', 'grumpy'], ['Juno', 'light', 'pink', 'short', 'black', 'smug'], ['Marcus', 'dark', 'black', 'short', 'blue', 'calm'],
    ['Yuki', 'pale', 'black', 'long', 'purple', 'skeptical'], ['Tyler', 'tan', 'brown', 'spiky', 'green', 'happy'], ['Anneke', 'light', 'blond', 'long', 'slate', 'content'], ['Obi', 'dark', 'black', 'bald', 'amber', 'wink'], ['Professor Lund', 'pale', 'grey', 'spiky', 'brown', 'surprised'],
  ],
  sales: [
    ['Kevin', 'light', 'brown', 'short', 'white', 'nervous'], ['Zara', 'tan', 'black', 'long', 'pink', 'keen'], ['Chad', 'tan', 'blond', 'spiky', 'blue', 'wink'], ['Cleo', 'dark', 'black', 'long', 'coral', 'happy'], ['Big Ray', 'light', 'grey', 'bald', 'maroon', 'smug'],
    ['Skyler', 'pale', 'pink', 'spiky', 'violet', 'content'], ['Nadia', 'brown', 'brown', 'long', 'pine', 'skeptical'], ['Lars', 'pale', 'blond', 'short', 'navy', 'calm'], ['Ingrid', 'light', 'blond', 'long', 'amber', 'focused'], ['Mr. Vance', 'tan', 'grey', 'short', 'black', 'grumpy'],
  ],
  ops: [
    ['Pip', 'light', 'blond', 'spiky', 'green', 'surprised'], ['Dolores', 'brown', 'pink', 'long', 'olive', 'content'], ['Walt', 'pale', 'grey', 'bald', 'steel', 'calm'], ['Rhonda', 'tan', 'red', 'long', 'brown', 'grumpy'], ['Otis', 'dark', 'grey', 'short', 'pine', 'happy'],
    ['Imani', 'dark', 'black', 'long', 'amber', 'focused'], ['Stan', 'light', 'brown', 'bald', 'slate', 'nervous'], ['Mei', 'light', 'black', 'short', 'coral', 'smug'], ['Hector', 'brown', 'black', 'spiky', 'maroon', 'wink'], ['Bev', 'pale', 'grey', 'long', 'brown', 'keen'],
  ],
  legal: [
    ['Tim', 'pale', 'red', 'short', 'grey', 'nervous'], ['Ade', 'dark', 'black', 'spiky', 'white', 'calm'], ['Sloane', 'light', 'brown', 'long', 'black', 'smug'], ['Greg', 'tan', 'brown', 'short', 'purple', 'skeptical'], ['Fatima', 'brown', 'black', 'long', 'navy', 'happy'],
    ['Bruno', 'tan', 'black', 'bald', 'steel', 'grumpy'], ['Wren', 'pale', 'blond', 'short', 'violet', 'focused'], ['Desmond', 'dark', 'grey', 'short', 'maroon', 'content'], ['Carla', 'light', 'red', 'long', 'slate', 'keen'], ['Ms. Abernathy', 'pale', 'grey', 'long', 'black', 'wink'],
  ],
};
export const STAFF = Object.entries(P).flatMap(([dept, list]) => list.map(([name, skin, hair, style, shirt, face], i) => ({ name, dept, level: i + 1, look: { skin, hair, style, shirt }, face })));

/** People who join later. Their looks are put together from these. */
export const NEWCOMERS = ['Alma', 'Basil', 'Coco', 'Dag', 'Edith', 'Fritz', 'Gita', 'Hugo', 'Ines', 'Jasper', 'Kit', 'Lola', 'Moss', 'Nell', 'Olga', 'Pablo', 'Quinn', 'Rosa', 'Sven', 'Thea', 'Umar', 'Vera', 'Wim', 'Xena', 'Yara', 'Zeke', 'Barb', 'Curt', 'Dot', 'Ernie', 'Flo', 'Gil'];
export const LOOKS = {
  skin: ['pale', 'light', 'tan', 'brown', 'dark'], hair: ['black', 'brown', 'blond', 'red', 'grey', 'pink'], style: ['short', 'spiky', 'long', 'bald'],
  shirt: ['blue', 'purple', 'grey', 'pine', 'pink', 'black', 'amber', 'navy', 'white', 'brown', 'coral', 'slate', 'green', 'maroon', 'violet', 'olive', 'teal'],
  face: ['happy', 'content', 'keen', 'calm', 'skeptical', 'focused', 'surprised', 'nervous', 'smug', 'wink', 'grumpy'],
};

/** What they say on the way out. */
export const GOODBYES = [
  'I had a dentist appointment anyway.', 'Is this about the fridge.', 'I was on slide two.', 'Who gets my plant.', 'I have a boat now.', 'You are holding the list upside down.', 'I know where the stapler is.', 'I thought this was a promotion.',
  'My badge already stopped working.', 'I trained you.', 'Can I finish my sandwich.', 'I was the only one with the password.', 'I just bought a house.', 'This is my third time.', 'Tell the printer I said goodbye.', 'I was going to quit at four.',
  'Was it the reply-all.', 'I only started on Monday.', 'I am keeping the chair.', 'You are on mute.', 'I know what you did in Lisbon.', 'So no cake.', 'I will be your landlord soon.', 'Good luck with the spreadsheet.',
];

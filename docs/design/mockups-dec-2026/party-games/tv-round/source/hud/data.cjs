// Who, what and how much: every word and number on the TV and the phones. The gallery reads this too.
const SUIT = { captain: "ffc21a", switch: "ff4030", relay: "19e07c", surge: "4a96ff", luna: "f4f8ff", veil: "b069ff", bank: "ff8426" };
const SEATS = { Sam: "captain", Priya: "switch", Jo: "relay", Kit: "surge", Nkechi: "luna", Rowan: "veil", Dev: "bank", Hana: "luna", Bilal: "switch", Freya: "veil", Lu: "relay", Oskar: "captain", Ali: "surge", Tamsin: "bank", Marcus: "switch", Bart: "relay" };
const NAMES = Object.keys(SEATS), col = n => SUIT[SEATS[n]], shape = n => NAMES.indexOf(n) < 7 ? "circle" : NAMES.indexOf(n) < 14 ? "diamond" : "triangle";
const GAMES = { decoys: ["Decoys", "Rowan"], storm: ["Join the Storm", "Sam"], jump: ["Jump Start", "Sam"], up: ["Going Up", "Jo"], brink: ["Brink", "Priya"], gold: ["Gold Grab", "Dev"], potato: ["Hot Potato", "Priya"], bluff: ["Bluff", "Freya"], still: ["Dead Still", "Sam"], sky: ["Spitfire", "Rowan"], floor: ["Last Floor", "Priya"], maze: ["Blast Maze", "Kit"], ring: ["Ring Out", "Nkechi"], deflect: ["Deflect", "Hana"] };
// between rounds: name, points so far, points from the game just played. Best first.
const SCORE = { 4: { after: 2, rows: [["Sam", 27, 10], ["Jo", 18, 7], ["Priya", 16, 4], ["Kit", 8, 2]], was: ["Sam", "Priya", "Jo", "Kit"] },
  16: { after: 4, rows: [["Rowan", 41, 12], ["Kit", 39, 10], ["Bart", 35, 15], ["Oskar", 35, 2], ["Ali", 34, 6], ["Nkechi", 31, 4], ["Marcus", 30, 11], ["Sam", 27, 9], ["Tamsin", 23, 8], ["Jo", 19, 3], ["Priya", 18, 5], ["Hana", 17, 3], ["Dev", 15, 1], ["Bilal", 12, 7], ["Freya", 11, 1], ["Lu", 9, 2]] } };
// the phones. mine: your own standing, as lamps (up, of) or a few words. room: the colour of the place you are in.
const PHONES = {
  decoys: { who: "Jo", room: "8d9298", kind: "duo", stick: "Jo", btn: "ruby", a: "Walk", b: "Expose", big: "Which one is you?", sub: "Two lamps still to touch", mine: [3, 5] },
  storm: { who: "Sam", room: "4c5e6c", kind: "solo", stick: "Sam", a: "Move", big: "Get off the red", mine: "On the roof" },
  storm2: { who: "Rowan", room: "4c5e6c", kind: "duo", stick: "Rowan", btn: "blue", a: "Aim", b: "Strike", big: "You are the storm", sub: "Hit someone and you swap", mine: "In the cloud" },
  jump: { who: "Sam", room: "2b3644", kind: "pad", art: "pad-jump", big: "Tap to jump", sub: "Hold to duck", mine: [3, 3] },
  up: { who: "Jo", room: "8a6a34", kind: "lifts", big: "Pick a lift", a: "Change your mind until the doors shut", mine: "Floor 6" },
  brink: { who: "Priya", room: "5d7f94", kind: "sling", big: "Pull back", a: "Let go to slide", mine: "Best 0.9 m" },
  gold: { who: "Dev", room: "78818c", kind: "duo", stick: "Dev", btn: "gold", a: "Move", b: "Barge", big: "7 bars", sub: "Very slow, and worth the most", bar: 88, mine: "On your back" },
  potato: { who: "Dev", room: "ff5a10", kind: "duo", stick: "Dev", btn: "ruby", a: "Aim", b: "Throw", big: "You have it", sub: "Get rid of it", mine: [1, 3], fire: 1 },
  bluff: { who: "Freya", room: "15503b", kind: "dice", dice: [4, 1, 4, 6], big: "Your bid", a: "7", v: 4, b: "Raise", c: "Lie!", sub: "The table says six 4s", mine: "11 chips" },
  bluff2: { who: "Hana", room: "15503b", kind: "side", dice: [5], big: "Bart called it", sub: "Seven 4s on this table?", b: "True", c: "Lie!", mine: "6 chips" },
  still: { who: "Nkechi", room: "41464c", kind: "pad", art: "pad-run", big: "Hold to run", sub: "Let go to freeze", mine: "Halfway" },
  still2: { who: "Rowan", room: "7a1a12", kind: "dial", a: "Turn the light", big: "You have the light", sub: "Catch them moving", mine: "3 caught" },
  sky: { who: "Rowan", room: "6b7c92", kind: "solo", stick: "Rowan", a: "Lift your thumb to fire", big: "Dev is in your beam", bar: 84, mine: "2 hits" },
  sky2: { who: "Priya", room: "6b7c92", kind: "duo", stick: "Priya", btn: "ruby", a: "Swing the guns", b: "Fire", big: "Sam is flying", sub: "You are on the guns. You swap halfway", bar: 60, mine: "1 hit" },
  floor: { who: "Kit", room: "6f7a7a", kind: "duo", stick: "Kit", btn: "cyan", a: "Run", b: "Jump", big: "Do not stop", sub: "Every stone sinks behind you", mine: "Top stones" },
  maze: { who: "Kit", room: "8f8370", kind: "duo", stick: "Kit", btn: "amber", a: "Walk", b: "Drop a bomb", big: "One bomb ready", sub: "It reaches two squares", mine: [5, 5] },
  ring: { who: "Nkechi", room: "57534c", kind: "duo", stick: "Nkechi", btn: "violet", a: "Aim", b: "Hold, let go", big: "Shove", bar: 72, mine: "4 out" },
  deflect: { who: "Hana", room: "16284a", kind: "slide", art: "slider-Hana", a: "Slide your shield", big: "Two coming at you", mine: [3, 3] },
};
if (typeof module !== "undefined") module.exports = { SUIT, SEATS, NAMES, GAMES, SCORE, PHONES, col, shape };

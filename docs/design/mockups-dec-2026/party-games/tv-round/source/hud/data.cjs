// Who, what and how much: every word and number that the TV and the phones show. The gallery reads this too.
const SEATS = { Sam: ["captain", "ffc23d"], Priya: ["switch", "ff4d4d"], Jo: ["relay", "2ee6a0"], Kit: ["surge", "3d9bff"], Nkechi: ["luna", "e8f4ff"], Rowan: ["veil", "b46bff"], Dev: ["bank", "ff9a1f"], Hana: ["luna", "8fe9ff"], Bilal: ["switch", "ff8f7a"], Freya: ["veil", "f07bff"], Lu: ["relay", "b6f23a"], Oskar: ["captain", "fff0a8"], Ali: ["surge", "6f7dff"], Tamsin: ["bank", "d9a441"], Marcus: ["switch", "ff5fa8"], Bart: ["relay", "1fc4b4"] };
const NAMES = Object.keys(SEATS);
const CAST = { captain: "Captain Joulz", switch: "Switch", relay: "Relay", surge: "Surge", luna: "Luna", veil: "Veil", bank: "Bank" };
// order: how this game finishes with four players. s4 / s16: what each player has done so far in this game. x4 / x16: a number carried beside the name tag.
const GAMES = {
  jump: { name: "Jump Start", no: 3, c4: "0:41", c16: "0:33", order: ["Sam", "Kit", "Priya", "Jo"], note4: "Faster every lap", note16: "Second arm is live", unit: "clear", s4: { Sam: 12, Priya: 11, Jo: 9, Kit: 12 }, s16: [15, 12, 14, 15, 11, 13, 9, 14, 12, 10, 15, 13, 8, 14, 12, 11] },
  up: { name: "Going Up", no: 2, c4: "0:38", c16: "0:44", order: ["Jo", "Kit", "Priya", "Dev"], note4: "B was the quiet one", note16: "Seven in B", unit: "floors", s4: { Priya: 9, Dev: 8, Jo: 13, Kit: 11 }, s16: [8, 5, 9, 6, 7, 8, 4, 9, 7, 5, 12, 8, 9, 6, 5, 6] },
  maze: { name: "Blast Maze", no: 3, c4: "0:29", c16: "0:35", order: ["Kit", "Rowan", "Priya", "Sam"], note4: "Kit caught Priya", note16: "Walls close at 0:15", unit: "hits", s4: { Sam: 1, Kit: 3, Rowan: 2, Priya: 2 }, s16: [2, 1, 3, 2, 0, 1, 2, 3, 1, 2, 4, 1, 0, 1, 2, 1] },
  ring: { name: "Ring Out", no: 4, c4: "0:26", c16: "0:31", order: ["Nkechi", "Rowan", "Sam", "Dev"], note4: "Red plates drop next", note16: "Red plates drop next", unit: "pushes", s4: { Nkechi: 4, Rowan: 3, Sam: 2, Dev: 2 }, s16: [3, 1, 2, 2, 4, 3, 1, 2, 2, 0, 1, 3, 1, 2, 0, 1] },
  power: { name: "Power Grab", no: 2, c4: "0:34", c16: "0:22", order: ["Jo", "Priya", "Rowan", "Dev"], note4: "Docks move at 0:30", note16: "Docks move at 0:15", unit: "banked", s4: { Jo: 9, Priya: 8, Dev: 6, Rowan: 7 }, s16: [11, 8, 9, 12, 7, 6, 5, 9, 8, 10, 6, 7, 4, 9, 8, 7], x4: { Jo: 6, Priya: 3 }, x16: { Sam: 7, Priya: 4, Jo: 2, Kit: 5, Hana: 3, Freya: 5, Ali: 1, Nkechi: 2 } },
  gold: { name: "Gold Grab", no: 5, c4: "0:07", c16: "0:06", order: ["Dev", "Sam", "Kit", "Rowan"], note4: "Doors closing", note16: "Doors closing", unit: "banked", s4: { Sam: 7, Dev: 5, Kit: 5, Rowan: 8 }, s16: [6, 4, 8, 5, 7, 3, 2, 6, 5, 7, 4, 3, 8, 6, 2, 5], x4: { Sam: 3, Dev: 6, Kit: 4 }, x16: { Sam: 4, Priya: 2, Jo: 5, Kit: 3, Nkechi: 4, Rowan: 7, Dev: 8, Hana: 5, Bilal: 3, Freya: 4, Lu: 6, Ali: 1, Tamsin: 6 } },
  potato: { name: "Hot Potato", no: 3, c4: "0:36", c16: "0:42", order: ["Priya", "Sam", "Jo", "Dev"], note4: "It could be any second", note16: "Three cores live", unit: "burnt", s4: { Dev: 1, Sam: 1, Jo: 1, Priya: 0 }, s16: [0, 1, 0, 1, 2, 0, 1, 0, 1, 0, 0, 1, 0, 1, 2, 0] },
  floor: { name: "Last Floor", no: 4, c4: "0:28", c16: "0:39", order: ["Priya", "Kit", "Jo", "Nkechi"], note4: "Every tile drops behind you", note16: "Every tile drops behind you", unit: "falls", s4: { Jo: 1, Kit: 0, Priya: 0, Nkechi: 2 }, s16: [0, 1, 0, 1, 0, 2, 0, 1, 1, 0, 1, 0, 2, 1, 0, 1] },
  storm: { name: "Join the Storm", no: 5, c4: "0:31", c16: "0:40", order: ["Sam", "Kit", "Rowan", "Priya"], note4: "Rowan is the storm", note16: "Four in the storm", unit: "sec", s4: { Sam: 44, Priya: 38, Kit: 44, Rowan: 31 }, s16: [35, 35, 29, 35, 32, 21, 35, 33, 18, 35, 24, 30, 35, 16, 28, 35] },
  decoys: { name: "Decoys", no: 2, c4: "0:47", c16: "0:39", order: ["Rowan", "Kit", "Jo", "Dev"], note4: "Kit has been found out", note16: "Three found out", unit: "of 5", s4: { Kit: 2, Rowan: 2, Jo: 1, Dev: 0 }, s16: [2, 3, 1, 2, 2, 1, 2, 3, 0, 1, 2, 2, 1, 3, 2, 1] },
  still: { name: "Dead Still", no: 3, c4: "0:33", c16: "0:27", order: ["Nkechi", "Rowan", "Sam", "Priya"], note4: "Rowan has the Eye", note16: "Rowan has the Eye", unit: "gems", s4: { Sam: 1, Nkechi: 0, Priya: 1, Rowan: 2 }, s16: [0, 1, 0, 1, 0, 2, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1] },
  deflect: { name: "Deflect", no: 4, c4: "0:19", c16: "0:24", order: ["Hana", "Dev", "Kit", "Lu"], note4: "Lu is down to one", note16: "Seven balls in play", unit: "shields", s4: { Kit: 3, Dev: 2, Lu: 1, Hana: 3 }, s16: [3, 1, 3, 3, 3, 2, 3, 2, 1, 2, 1, 3, 2, 2, 2, 2] },
};
// how a game ranks what s4 counts: most first, or fewest first
// the phones: who holds it, what it says, what is under the thumbs
const PHONES = {
  jump: { who: "Sam", say: "12 clear", kind: "pad", art: "pad-jump", a: "Tap to jump", b: "Hold to duck" },
  up: { who: "Jo", say: "Pick a lift", kind: "keys", a: "Change your mind until the doors shut", b: "4" },
  maze: { who: "Kit", say: "3 hits", kind: "duo", stick: "Kit", btn: "cyan", a: "Move", b: "Lay bomb", big: "Ready", sub: "One bomb at a time" },
  ring: { who: "Nkechi", say: "4 pushes", kind: "duo", stick: "Nkechi", btn: "violet", a: "Aim", b: "Hold, let go", big: "72%", sub: "Shove building", bar: 72 },
  power: { who: "Priya", say: "8 banked", kind: "duo", stick: "Priya", btn: "amber", a: "Move", b: "Barge", big: "3 cells", sub: "Bank them at a gold dock", pips: [3, 8] },
  gold: { who: "Dev", say: "5 banked", kind: "duo", stick: "Dev", btn: "gold", a: "Move", b: "Drop a bar", big: "6 bars", sub: "Very slow", bar: 78, hot: 1 },
  potato: { who: "Dev", say: "1 burnt", kind: "duo", stick: "Dev", btn: "ruby", a: "Aim", b: "Throw", big: "You have it", sub: "Get rid of it", fire: 1 },
  floor: { who: "Kit", say: "0 falls", kind: "duo", stick: "Kit", btn: "emerald", a: "Run", b: "Jump", big: "Top floor", sub: "Two floors under you", levels: [1, 0, 0] },
  storm: { who: "Sam", say: "44 sec", kind: "solo", stick: "Sam", a: "Move", big: "Stay off the red", sub: "Gems are worth 3 seconds" },
  storm2: { of: "storm", who: "Rowan", say: "31 sec", kind: "duo", stick: "Rowan", btn: "blue", a: "Aim", b: "Strike", big: "You are the storm", sub: "Hit someone to get back in" },
  decoys: { who: "Jo", say: "1 of 5", kind: "duo", stick: "Jo", btn: "rose", a: "Walk", b: "Expose", big: "One of them is you", sub: "One shot left", pips: [1, 5] },
  still: { who: "Nkechi", say: "0 gems", kind: "pad", art: "pad-run", a: "Hold to run", b: "Let go to freeze" },
  still2: { of: "still", who: "Rowan", say: "2 gems", kind: "dial", a: "Turn the Eye", big: "You are the Eye", sub: "Send them back to the start" },
  deflect: { who: "Hana", say: "3 shields", kind: "slide", art: "slider-Hana", a: "Slide your shield", big: "Two balls", sub: "Coming at your side", pips: [3, 3] },
};
const ONE = { hits: "hit", gems: "gem", shields: "shield", falls: "fall", pushes: "push", floors: "floor" }, count = (n, u) => `${n} ${n === 1 && ONE[u] || u}`;
const PTS = n => Array.from({ length: n }, (_, i) => Math.round(100 - 90 * i / (n - 1)));
function rng(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
// points already won tonight, from the games before this one
function before(game, folk) { const g = GAMES[game], r = rng(game.length * 97 + g.no * 13 + folk.length + game.charCodeAt(0)), p = PTS(folk.length), t = Object.fromEntries(folk.map(n => [n, 0])); for (let k = 1; k < g.no; k++) { const o = folk.map(n => [r(), n]).sort((a, b) => a[0] - b[0]); o.forEach(([, n], i) => t[n] += p[i]); } return t; }
if (typeof module !== "undefined") module.exports = { SEATS, NAMES, CAST, GAMES, PHONES, PTS, before, count };

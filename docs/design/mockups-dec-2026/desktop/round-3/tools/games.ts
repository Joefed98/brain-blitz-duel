/**
 * Round 3's games: the two shown in each family, the board shapes of all 108 and the keys each side board lists.
 * The keys are the app's own (src/lib/desktopKeys.ts), cut into key caps and a few words.
 */
import { existsSync, readFileSync } from "node:fs";
import { DESKTOP_KEYS } from "../../../../../../src/lib/desktopKeys";
import { G, type Game } from "../../tools/frames";

/** Key caps and words for a game, from the app's own list. */
export function keysOf(t: string): Game["keys"] {
  const list = (DESKTOP_KEYS as Record<string, readonly (readonly [string, string])[] | undefined>)[
    t
  ];
  if (!list?.length) return [[["Click"], "Play with the mouse"]];
  // Four rows at most, in the app's own order; the rest stay in the game menu's Controls.
  return list.slice(0, 4).map(([k, words]) => {
    const held = /\bhold\b/i.test(k);
    const pair = /^(\S) \/ (\S)$/.exec(k); // "I / O" is two things, "S / ↓" the same thing twice
    const caps = (pair && !/[←→↑↓]/.test(k) ? `${pair[1]} ${pair[2]}` : k)
      .replace(/\((hold|moving)\)/i, "")
      .replace(/^Hold (?=\S)/, "")
      .split(/ or | \/ |, /)[0]!
      .replace(/^Arrows$/, "← ↑ ↓ →")
      .trim();
    const one = /^[A-Z][a-z]+(?: [a-z]+)?$/.test(caps);
    const w = words.charAt(0).toUpperCase() + words.slice(1);
    return [
      one ? [caps] : caps.split(" "),
      held && !/^Hold$/.test(caps) ? `Hold: ${words}` : w,
    ] as const;
  });
}
const PUZZLE = 760 / 1040;
const slow = { Maya: 0.31, Kit: 0.36, Jo: 0.28, Sol: 0.22, Bea: 0.25, Finn: 0.14 };
type Part = Omit<Game, "ratio" | "board" | "cab" | "world" | "whole" | "keys" | "timer"> &
  Partial<Game>;
const mk = (t: string, g: Part): Game => ({
  ratio: PUZZLE,
  board: t,
  cab: t,
  world: t,
  whole: !g.ground,
  timer: ["#F28C38", "#F2D04B", "#8BD86A", "#2FBF71"][Math.min(3, Math.floor(g.time * 4))]!, // DESIGN.md's four quarters
  keys: keysOf(t),
  ...g,
});
const dark = (a: string, b: string, c: string) =>
  `radial-gradient(90% 60% at 50% 42%,${a} 0%,${b} 55%,${c} 100%)`;

export const R3: Record<string, Game> = {
  ...G,
  tubes: { ...G.tubes!, cab: "tubes" },
  // prettier-ignore
  ...Object.fromEntries(Object.entries({
    tilegrid: { group: "Word", tint: "#4D8CFF", time: 0.62, ratio: 560 / 1040, ground: dark("#4a3324", "#2e1f16", "#1c120c"), stats: [["Words", "1"], ["Tiles left", "10"]], done: [] },
    balance: { group: "Number", tint: "#F5A742", time: 0.71, stats: [["Hung", "0 / 13"], ["Par", "5"]], done: ["Jo"] },
    kakuro: { group: "Number", tint: "#F5A742", time: 0.55, ground: dark("#1c4a3b", "#12332a", "#0a1f19"), stats: [["Filled", "9 / 18"]], done: [] },
    bridges: { group: "Logic", tint: "#2FD3B5", time: 0.66, ground: dark("#17606a", "#0f4149", "#0a2a31"), stats: [["Bridges", "4"], ["Moves", "0"]], done: [] },
    iceslide: { group: "Pattern", tint: "#B07CFF", time: 0.48, ground: dark("#3a5f84", "#26425f", "#182b40"), stats: [["Slides", "6"], ["Par", "12"]], done: ["Kit"] },
    rings: { group: "Pattern", tint: "#B07CFF", time: 0.8, stats: [["Turns", "1"], ["Par", "4"]], done: [] },
    sprint: { group: "Speed", keys: [[["←", "→"], "Left, right"], [["Space"], "Jump"], [["↓"], "Dip"]], tint: "#FF9A3D", time: 0.93, score: "0", stats: [["Run", "0 m"], ["Best", "0.00 s"]], race: { Maya: 0, Kit: 0.01, Jo: 0, Sol: 0, Bea: 0.02, Finn: 0 } },
    clayshoot: { group: "Speed", tint: "#FF9A3D", time: 0.84, score: "2", stats: [["Hits", "2"], ["Shells", "2"]], race: { Maya: 0.08, Kit: 0.12, Jo: 0.08, Sol: 0.04, Bea: 0.04, Finn: 0 } },
    landing: { group: "Attention", tint: "#FF6B8B", time: 0.9, score: "0", stats: [["Landed", "0"]], race: { Maya: 0, Kit: 0.05, Jo: 0, Sol: 0, Bea: 0, Finn: 0 } },
    spotdiff: { group: "Attention", tint: "#FF6B8B", time: 0.77, stats: [["Found", "0 / 6"], ["Picture", "1 / 5"]], done: [] },
    breaker: { group: "Retro", tint: "#36E2F5", time: 0.88, score: "18", stats: [["Level", "1"], ["Lives", "4"]], race: { Maya: 0.12, Kit: 0.17, Jo: 0.1, Sol: 0.08, Bea: 0.14, Finn: 0.06 } },
    swing: { group: "Action", tint: "#FF4D4D", time: 0.86, score: "0", stats: [["Run", "0 m"], ["Rings", "0"]], race: { Maya: 0, Kit: 0.05, Jo: 0.02, Sol: 0, Bea: 0, Finn: 0 } },
    reactor: { group: "Action", tint: "#FF4D4D", time: 0.74, score: "12", stats: [["Output", "7%"], ["Demand", "55%"]], race: slow },
    curling: { group: "Sports", tint: "#4CC24A", time: 0.9, score: "0", stats: [["Stone", "1 / 8"]], race: { Maya: 0, Kit: 0, Jo: 0, Sol: 0, Bea: 0.06, Finn: 0 } },
    mahjong: { group: "Cards & Board", tint: "#FF5C93", time: 0.64, score: "24", stats: [["Pairs", "9"], ["Free now", "6"]], race: slow },
    tripeaks: { group: "Cards & Board", tint: "#FF5C93", time: 0.7, score: "30", stats: [["Cleared", "0 / 8"], ["Run", "0"]], race: slow },
    outpost: { group: "Strategy", tint: "#8E80FF", time: 0.83, score: "16", stats: [["Wave", "1"], ["Coins", "16"]], race: { Maya: 0.1, Kit: 0.14, Jo: 0.1, Sol: 0.1, Bea: 0.05, Finn: 0.1 } },
    bubble: { group: "Strategy", tint: "#8E80FF", time: 0.95, score: "0", stats: [["Shots", "0"], ["Popped", "0"]], race: { Maya: 0, Kit: 0.03, Jo: 0, Sol: 0, Bea: 0, Finn: 0 } },
    // A game with no art of its own yet: the undressed frame, the family picture in the app's slate, the board on slate.
    fillomino: { group: "Logic", tint: "#2FD3B5", time: 0.6, cab: "family-logic", world: "plain-logic", ground: "linear-gradient(180deg,#263350,#1a2338)", stats: [["Moves", "0"]], done: [] },
    divide: { group: "Action", tint: "#FF4D4D", time: 0.8, cab: "family-action", world: "plain-action", score: "0", stats: [["Land", "0%"]], race: { Maya: 0, Kit: 0.05, Jo: 0, Sol: 0, Bea: 0, Finn: 0 } },
  } as Record<string, Part>).map(([t, g]) => [t, mk(t, g)])),
};
/** A real board picture's own shape wins over the default (the arcade boards are photographed whole). */
export function shaped(assets: string): Record<string, Game> {
  for (const [t, g] of Object.entries(R3)) {
    const f = `${assets}/boards/${g.board}.png`;
    if (!g.whole || !existsSync(f)) continue;
    const b = readFileSync(f);
    R3[t] = { ...g, ratio: b.readUInt32BE(16) / b.readUInt32BE(20) };
  }
  return R3;
}
/** The families in the catalogue's order, each with its two games. */
export const PAIRS: readonly (readonly [string, string, string])[] = [
  ["Word", "wordsmith", "tilegrid"],
  ["Number", "balance", "kakuro"],
  ["Logic", "tubes", "bridges"],
  ["Pattern", "iceslide", "rings"],
  ["Speed", "sprint", "clayshoot"],
  ["Attention", "landing", "spotdiff"],
  ["Retro", "snake", "breaker"],
  ["Action", "swing", "reactor"],
  ["Sports", "pool", "curling"],
  ["Cards & Board", "mahjong", "tripeaks"],
  ["Strategy", "outpost", "bubble"],
];

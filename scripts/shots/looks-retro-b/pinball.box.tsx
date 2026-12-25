export { PinballBox as Box } from "../../../src/components/roundEnd/retro/PinballBox";
const parts = (a: number, b: number, c: number, d: number): [string, number, number][] => [["Table + skill", a, 55], ["Letters + drops", b, 45], ["Ramps + combos", c, 60], ["Multi + jackpots", d, 40]];
export const examples = [
  { bg: "win", outcome: { result: "win" }, score: 200, parts: parts(55, 45, 60, 40), line: "Every objective made" },
  { bg: "loss-drain", outcome: { result: "loss", cause: "drain" }, score: 76, parts: parts(26, 40, 10, 0), line: "Every ball drained" },
  { bg: "loss-time", outcome: { result: "loss", cause: "clock" }, score: 76, parts: parts(26, 40, 10, 0), line: "2 of 3 balls left" },
];

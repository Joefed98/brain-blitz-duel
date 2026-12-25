export { PinballBox as Box } from "../../../src/components/roundEnd/retro/PinballBox";
const parts = (a: number, b: number, c: number, d: number): [string, number, number][] => [["General table", a, 40], ["Letters", b, 25], ["Called ramps", c, 30], ["Jackpots", d, 25]];
export const examples = [
  { bg: "win", outcome: { result: "win" }, score: 200, parts: parts(40, 25, 30, 25), line: "Every objective made" },
  { bg: "loss-drain", outcome: { result: "loss", cause: "drain" }, score: 76, parts: parts(21, 25, 10, 0), line: "Every ball drained" },
  { bg: "loss-time", outcome: { result: "loss", cause: "clock" }, score: 76, parts: parts(21, 25, 10, 0), line: "2 of 3 balls left" },
];

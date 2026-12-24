export { RallyBox as Box } from "../../../src/components/roundEnd/retro/RallyBox";
const parts = (a: number, b: number, c: number, d: number): [string, number, number][] => [["Blue returns", a, 30], ["Gold returns", b, 50], ["Setups", c, 40], ["Finishes", d, 80]];
export const examples = [
  { bg: "win", outcome: { result: "win" }, score: 200, parts: parts(30, 50, 40, 80), line: "4 finishes" },
  { bg: "loss-drain", outcome: { result: "loss", cause: "drain" }, score: 86, parts: parts(26, 30, 10, 20), line: "1 finish" },
  { bg: "loss-time", outcome: { result: "loss", cause: "clock" }, score: 86, parts: parts(26, 30, 10, 20), line: "1 finish" },
];

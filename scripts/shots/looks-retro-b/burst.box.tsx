export { BurstBox as Box } from "../../../src/components/roundEnd/retro/BurstBox";
const parts = (a: number, b: number, c: number): [string, number, number][] => [["Waves", a, 150], ["Clear speed", b, 30], ["Accuracy", c, 20]];
export const examples = [
  { bg: "win", outcome: { result: "win" }, score: 189, parts: parts(150, 23, 16), line: "5 of 5 waves cleared" },
  { bg: "loss-impact", outcome: { result: "loss", cause: "impact" }, score: 80, parts: parts(68, 9, 3), line: "3 of 5 waves cleared" },
  { bg: "loss-time", outcome: { result: "loss", cause: "clock" }, score: 80, parts: parts(68, 9, 3), line: "3 of 5 waves cleared" },
];

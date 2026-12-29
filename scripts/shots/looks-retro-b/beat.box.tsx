export { BeatBox as Box } from "../../../src/components/roundEnd/retro/BeatBox";
const parts = (a: number, b: number): [string, number, number][] => [["Shared notes", a, 150], ["Choices", b, 50]];
export const examples = [
  { bg: "win", outcome: { result: "win" }, score: 200, parts: parts(150, 50), line: "200 of 200 notes" },
  { bg: "loss-notes", outcome: { result: "loss", cause: "notes" }, score: 93, parts: parts(75, 18), line: "120 of 200 notes" },
  { bg: "loss-hold", outcome: { result: "loss", cause: "hold" }, score: 93, parts: parts(75, 18), line: "120 of 200 notes" },
];

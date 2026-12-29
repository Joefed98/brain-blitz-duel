export { WavefrontBox as Box } from "../../../src/components/roundEnd/retro/WavefrontBox";
const parts = (a: number, b: number, c: number, d: number): [string, number, number][] => [["Waves", a, 150], ["Gunship", b, 20], ["Mothership", c, 20], ["Completion speed", d, 10]];
export const examples = [
  { bg: "win", outcome: { result: "win" }, score: 196, parts: parts(150, 20, 20, 6), line: "Mothership destroyed" },
  { bg: "loss-line", outcome: { result: "loss", cause: "line" }, score: 106, parts: parts(86, 20, 0, 0), line: "Wave 4" },
  { bg: "loss-ship", outcome: { result: "loss", cause: "ship" }, score: 106, parts: parts(86, 20, 0, 0), line: "Wave 4" },
  { bg: "loss-time", outcome: { result: "loss", cause: "clock" }, score: 106, parts: parts(86, 20, 0, 0), line: "Wave 4" },
];

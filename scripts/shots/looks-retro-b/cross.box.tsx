export { CrossBox as Box } from "../../../src/components/roundEnd/retro/CrossBox";
const parts = (a: number, b: number, c: number, d: number): [string, number, number][] => [["Second deck with cargo", a, 25], ["Deliveries", b, 100], ["Damage-free deliveries", c, 20], ["Completion speed", d, 30]];
export const examples = [
  { bg: "win", outcome: { result: "win" }, score: 190, parts: parts(25, 100, 20, 20), line: "5 of 5 deliveries" },
  { bg: "loss-gap", outcome: { result: "loss", cause: "gap" }, score: 146, parts: parts(25, 80, 16, 0), line: "4 of 5 deliveries" },
  { bg: "loss-traffic", outcome: { result: "loss", cause: "traffic" }, score: 146, parts: parts(25, 80, 16, 0), line: "4 of 5 deliveries" },
  { bg: "loss-time", outcome: { result: "loss", cause: "clock" }, score: 146, parts: parts(25, 80, 16, 0), line: "4 of 5 deliveries" },
];

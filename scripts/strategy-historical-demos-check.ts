// Keep the fixture immutable. The recorded example, the historical room deal
// and the live deal are generated independently on their own stamps.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DEMOS_FIXTURE, exampleDeal, type DemoEntry } from "./strategy-demos-record";
import { generatePuzzle, gradeAnswer } from "../src/lib/duel/generate.server";
import { withDealOptions } from "../src/lib/duel/dealEra";
import { stampSignature, dealtSignature } from "../src/lib/duel/dealSignature";

const demos: DemoEntry[] = JSON.parse(readFileSync(DEMOS_FIXTURE, "utf8"));
for (const type of ["bubble", "inkbridge"] as const) {
  const demo = demos.find((d) => d.type === type)!;
  const pin = type === "bubble" ? "bubblePreOvercharge" : "strategyPreRedesign";
  const { full, pub } = withDealOptions({ pins: [pin] }, () => exampleDeal(type));
  const history = generatePuzzle(type, {}, { pins: [pin] });
  const current = generatePuzzle(type);
  assert.deepEqual(demo.puzzle, pub);
  assert.equal(stampSignature(history), stampSignature(demo.puzzle));
  assert.equal(stampSignature(current), dealtSignature(type));
  assert.equal(stampSignature(exampleDeal(type).pub), dealtSignature(type));
  assert.notEqual(stampSignature(history), stampSignature(current));
  const graded = gradeAnswer(full, demo.run, 0);
  assert.equal(graded.score, demo.score);
  assert(!(graded.extra as Record<string, unknown> | undefined)?.flagged);
  console.log(type, pin, stampSignature(history), graded.score, "live", stampSignature(current));
}

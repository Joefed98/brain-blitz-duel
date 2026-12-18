// Standalone counterfactual. No simulation, replay or stored score imports.
import assert from "node:assert/strict";

function protectedScore(score: number, passed: number, survived: boolean) {
  if (!score) return 0;
  const skill = Math.min(score, 100) + Math.floor((7 * Math.max(0, score - 100)) / 10);
  return skill + Math.max(0, passed - 22) + (survived ? 10 : 0);
}

// Include unreachable states, such as a survivor with fewer than 42 passes.
// Only the actual server simulation may supply the survived flag.
let count = 0;
for (let score = 0; score <= 200; score++) {
  for (let gates = 0; gates <= 42; gates++) {
    for (const alive of [false, true]) {
      const v = protectedScore(score, gates, alive);
      assert(v >= 0 && v <= 200);
      assert.equal(v === 200, score === 200 && gates === 42 && alive);
      if (score <= 100) assert(v >= score);
      if (score === 0) assert.equal(v, 0);
      if (score) assert(v >= protectedScore(score - 1, gates, alive));
      if (gates) assert(v >= protectedScore(score, gates - 1, alive));
      if (alive) assert.equal(v - protectedScore(score, gates, false), score ? 10 : 0);
      count++;
    }
  }
}
console.log(count, "score, gate and completion combinations verified");

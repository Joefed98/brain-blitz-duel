// Offline only. Never register these seeds as a room bank or import the witnesses into the app.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { visualDeals } from "../src/lib/duel/strategyDeals.server";
import { roomSeed } from "./arcade-skill-bands/games";

type Game = "bubble" | "inkbridge";
export type Witness = {
  type: Game;
  level: "expert";
  seed: number;
  index?: number;
  events: ArcadeInputEvent[];
};
function read(name: string): Witness[] {
  return JSON.parse(
    gunzipSync(
      readFileSync(new URL("./fixtures/" + name + ".json.gz", import.meta.url)),
    ).toString(),
  );
}
const additions = read("strategy-expert-additions");
const current = read("strategy-visual-proofs").filter((r) => r.level === "expert");
assert.equal(additions.length, 9);
function bank(type: Game, indices: number[], size: number) {
  const old = visualDeals[type].expert.map((seed) => {
    const r = current.find((w) => w.type === type && w.seed === seed);
    assert(r && r.index === undefined);
    return r;
  });
  const extra = additions.filter((r) => r.type === type);
  assert.deepEqual(
    extra.map((r) => r.index),
    indices,
  );
  for (const r of extra) {
    assert.equal(r.level, "expert");
    assert.equal(r.seed, roomSeed(r.index!));
  }
  const all = old.concat(extra);
  assert.equal(all.length, size);
  assert.equal(new Set(all.map((r) => r.seed)).size, size);
  assert(all.every((r) => ![roomSeed(10008), roomSeed(10158)].includes(r.seed)));
  return all;
}
export const expertBank = {
  inkbridge: bank("inkbridge", [10001, 10003, 10006, 10011], 12),
  bubble: bank("bubble", [10028, 10044, 10121, 10150, 10172], 22),
};

// Paired trials use the same perturbations for every deal, independent of traversal order.
export function noise(trial: number, step: number) {
  let x = Math.imul(trial + 1, 0x9e3779b1) ^ Math.imul(step + 1, 0x85ebca6b);
  return (limit: number) => {
    x = (Math.imul(x, 1664525) + 1013904223) >>> 0;
    return Math.floor((x / 4294967296) * (2 * limit + 1)) - limit;
  };
}

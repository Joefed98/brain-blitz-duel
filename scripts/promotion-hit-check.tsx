/**
 * The promotion's burst is on its sound's hit (27 Dec 2026, components/moments/stage/promotion.ts):
 *   1. each tier's sound starts on the moment, builds, and its hit is the frame the old emblem gives way;
 *   2. the shake only grows until then, and the new emblem lands and settles;
 *   3. the shared promotion sound waits for the burst and says which sound it stands in for;
 *   4. Reduce Motion and Battery saver show held pictures, with nothing shaken in them;
 *   5. the hits were measured on these very files: a new file needs its hit measured again.
 * Usage: bun scripts/promotion-hit-check.tsx
 */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

import { forgeCues } from "../src/components/moments/stage/cues";
import { warp } from "../src/components/moments/stage/engine";
import { PROMOTE_SOUNDS, promotionTimes } from "../src/components/moments/stage/promotion";
import { forgeSceneFor, landing, pressure } from "../src/components/moments/stage/scenes/rank";
import type { TierId } from "../src/lib/data/ratings";
import { SOUND_MANIFEST } from "../src/lib/fx/manifest";

const failures: string[] = [];
let passes = 0;
const check = (ok: boolean, what: string) => void (ok ? passes++ : failures.push(what));

/** sha256 of each file as its hit was measured. */
const MEASURED: Record<string, string> = {
  charge: "295b1f923c5b5075fb0c1500ee8d5bc50aa5639504385cc77b73478f3a9f6965",
  volt: "d60cbfdadf90abec86b0c1d574ae4e54fae23f9eab7b63e41dfb62c2cebd8320",
  surge: "9fc27ca7c88a02685edc5cf6edd0c47f4a77d38a0d6b694a06c6c647406f6508",
  storm: "eecc962d6e6fcaf0a8063c282a5d267d275a5f96e8c60d8ba466f87c578c8f17",
  lightning: "a3a3c0a647a2720168952d786fe641a72e8a1ef2e618e8efa3cd12f07e23b3c7",
  top500: "16f737141c7f136d664645395d393f45f21a81467fdb093d177d18ec6eb81ee4",
};
const FX = new Proxy({}, { get: () => () => undefined }) as never;
const DATA = { oldC: "#E2C07A", newC: "#5FE6F5" } as never;
/** Where the scene puts its pieces at a time of its full form. */
function pieces(tier: TierId | undefined, t: number) {
  const at: Record<string, { x?: number; y?: number; s?: number; r?: number; o?: number }> = {};
  forgeSceneFor(tier).tick({ W: 390, H: 844, top: 0 }, DATA, { t, put: (k, p) => void (at[k] = p), fx: FX, cover: () => undefined, hole: () => undefined, fade: () => undefined, held: 0 });
  return at;
}

const tiers = Object.keys(PROMOTE_SOUNDS) as TierId[];
check(tiers.length === 6, `six tiers to climb into (${tiers.join()})`);
for (const tier of [undefined, ...tiers]) {
  const scene = forgeSceneFor(tier), name = tier ?? "no tier sound";
  check(forgeSceneFor(tier) === scene, `${name}: the scene keeps its identity, so a redraw never starts it again`);
  const own = tier && PROMOTE_SOUNDS[tier]!;
  const slot = own ? (SOUND_MANIFEST as Record<string, { url: string | null; ms: number }>)[own.cue]! : null;
  if (own && slot) {
    check(own.hit < slot.ms, `${name}: the hit is inside the sound (${own.hit} of ${slot.ms} ms)`);
    const sha = createHash("sha256").update(readFileSync(`public${slot.url}`)).digest("hex");
    check(sha === MEASURED[tier], `${name}: ${slot.url} isn't the file its hit was measured on; measure it and set both`);
  }
  for (const again of [false, true]) {
    const form = `${name}, ${again ? "short" : "full"}`, times = promotionTimes(tier, again), cues = forgeCues(again, tier);
    const full = (t: number) => (again ? warp(scene.short, t) : t);
    const shared = cues.find((c) => c.cue === "rated.promote")!;
    if (own) {
      const start = cues.find((c) => c.cue === own.cue)!;
      check(start.at >= 0, `${form}: its sound starts on the moment (${start.at})`);
      const burst = start.at + own.hit;
      check(pieces(tier, full(burst - 1)).old!.o! > 0.9 && pieces(tier, full(burst - 1)).new!.o === 0, `${form}: 1 ms before the hit the old emblem still stands`);
      check(pieces(tier, full(burst + 17)).new!.o! > 0, `${form}: one frame after it the new one is there`);
      check(shared.unlessHeard === own.cue, `${form}: the shared sound stands in for ${own.cue} only`);
    } else check(shared.unlessHeard === undefined, `${form}: the shared sound plays`);
    check(shared.at === times.burst, `${form}: the shared sound is on the burst`);
    check(cues.filter((c) => c.cue === "rated.forge.crack").every((c) => c.at < times.burst), `${form}: every crack is before the burst`);
    const end = again ? scene.short!.at(-1)! : [scene.ms, scene.ms];
    check(end[0] === times.end && end[1] === scene.ms, `${form}: the picture and the clock end together`);
    const holds = again ? scene.shortHolds! : scene.holds;
    check(holds.length === 2 && holds[1]![0] === times.burst, `${form}: the held picture changes on the hit`);
    for (const [, t] of holds) {
      const p = pieces(tier, t);
      check(p.old!.x === 195 && !p.old!.r && Math.abs(p.new!.s! - 1) < 0.002, `${form}: the held picture at ${t} is straight and settled`);
    }
  }
  const { burst, sound } = promotionTimes(tier, false);
  let last = 0, grows = true;
  for (let t = 0; t < burst; t += 5) {
    const p = pressure(t, sound, burst);
    if (p < last) grows = false;
    last = p;
  }
  check(grows && last > 0.95, `${name}: the shake only grows, to its hardest at the burst (${last.toFixed(2)})`);
  check(pressure(burst, sound, burst) === 0, `${name}: and it stops with it`);
  check(scene.stillOnSaver === true, `${name}: held pictures under Battery saver`);
}
check(landing(0) === 1.5 && Math.abs(landing(130) - 1) < 1e-9, "the new emblem comes down and lands");
check(Math.min(...Array.from({ length: 300 }, (_, i) => landing(130 + i))) < 0.97, "it sinks a little on landing");
check(Array.from({ length: 400 }, (_, i) => landing(800 + i)).every((s) => Math.abs(s - 1) < 0.003), "and is settled by 0.8 s");
const stage = readFileSync("src/components/moments/stage/MomentStage.tsx", "utf8");
check(/const reduced = still \|\| \(saver && scene\.stillOnSaver === true\)/.test(stage) && /if \(reduced\) drawReduced\(t\)/.test(stage), "Battery saver draws this scene's held pictures only, as Reduce Motion does");

if (failures.length) {
  for (const f of failures) console.log(`FAIL ${f}`);
  console.log(`FAIL promotion-hit-check: ${failures.length} of ${passes + failures.length} checks failed`);
  process.exit(1);
}
console.log(`PASS promotion-hit-check: ${passes} checks, the burst on the hit for every tier`);

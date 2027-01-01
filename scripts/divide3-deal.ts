/**
 * Builds The Divide's deal for divideRev 3 (1 Jan 2027; docs/arcade-standard/divide.md): 1,000 boards a level, every one
 * proved to reach 200. The boards are a fixed hash of 0, 1, 2, … (salted per level); one the proving player
 * (divide3-oracle.ts) cannot take to 200 is skipped. Two files:
 *
 *  - src/lib/duel/divide3Deal.server.ts: what rooms deal from (the numbers skipped, if any);
 *  - scripts/fixtures/divide3-deal-witness.json.gz: each board's run of 200, which divide3-check sends through the server's
 *    own replay, every board every time.
 *
 *   bun scripts/divide3-deal.ts          # rebuild both (four processes, several minutes)
 *   bun scripts/divide3-deal.ts --check  # prove the deal file is what the witness says, without writing
 */
import { readFileSync, writeFileSync } from "node:fs";
import { gunzipSync, gzipSync } from "node:zlib";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { divide3Score } from "../src/lib/arcade/divide3";
import { divideCheckpoint, divideGameFor, DIVIDE_CHECKPOINT_INTERVAL, DIVIDE_REV_CAGE, type DivideCheckpoint } from "../src/lib/arcade/divide";
import { encodeDivideRun, replayDivideRun, type DivideResult } from "../src/lib/duel/divide";
import { DIVIDE3_DEAL_SIZE, divide3DealAt, divide3HashSeed } from "../src/lib/duel/divide3Deal.server";
import { LEVELS, type Level } from "../src/lib/levels/levels";
import { divide3Prove } from "./divide3-oracle";

const FILE = new URL("../src/lib/duel/divide3Deal.server.ts", import.meta.url);
const WITNESS = new URL("./fixtures/divide3-deal-witness.json.gz", import.meta.url);

/** A run as the phone encodes it: its score, its checkpoints and where it ended. */
export function divide3Raw(seed: number, level: Level, events: readonly ArcadeInputEvent[]): string {
  const game = divideGameFor(level, DIVIDE_REV_CAGE);
  const by = new Map(events.map((e) => [e.t, e]));
  const checkpoints: DivideCheckpoint[] = [];
  let s = game.init(seed);
  while (!game.isOver(s)) {
    s = game.step(s, by.get(s.tick + 1) ?? null);
    if (s.tick % DIVIDE_CHECKPOINT_INTERVAL === 0) checkpoints.push(divideCheckpoint(s));
  }
  return encodeDivideRun({ seed, claimedScore: game.score(s), events: [...events], endTick: s.tick, checkpoints });
}

/** A run through the phone's encoding and the server's replay. */
export function divide3Served(seed: number, level: Level, events: readonly ArcadeInputEvent[]): DivideResult & { raw: string } {
  const raw = divide3Raw(seed, level, events);
  return { ...replayDivideRun(seed, raw, level, undefined, DIVIDE_REV_CAGE), raw };
}

/** A level's witness: the hash numbers skipped, and per board its run as tick gaps and turns (gap × 8 + turn). */
export interface Divide3Witness { skipped: number[]; runs: number[][] }
export const packRun = (events: readonly ArcadeInputEvent[]) => events.map((e, i) => (e.t - (events[i - 1]?.t ?? 0)) * 8 + e.a);
export function unpackRun(run: readonly number[]): ArcadeInputEvent[] {
  let t = 0;
  return run.map((v) => ({ t: (t += v >> 3), k: 11, a: v & 7, b: 0, c: 0, d: 0 }));
}
export const divide3Witness = (): Record<Level, Divide3Witness> => JSON.parse(gunzipSync(readFileSync(WITNESS)).toString("utf8"));

let proofs: Map<string, number[]> | null = null;
/** A dealt board's stored run of 200, through the server's replay (any other seed: proved afresh). */
export function divide3Proof(seed: number, level: Level): ReturnType<typeof divide3Served> & { events: ArcadeInputEvent[] } {
  if (!proofs) {
    const w = divide3Witness();
    proofs = new Map(LEVELS.flatMap((l) => w[l].runs.map((run, i) => [`${l}${divide3DealAt(i, l)}`, run] as const)));
  }
  const kept = proofs.get(`${level}${seed}`);
  const events = kept ? unpackRun(kept) : divide3Prove(seed, level, 120).events;
  return { ...divide3Served(seed, level, events), events };
}

function prove(level: Level, from: number, step: number, count: number): [number, number[] | null][] {
  const out: [number, number[] | null][] = [];
  for (let n = from; n < count; n += step) {
    const seed = divide3HashSeed(n, level);
    const r = divide3Prove(seed, level, 120);
    const served = divide3Score(r.state) === 200 ? divide3Served(seed, level, r.events) : null;
    out.push([n, served && served.score === 200 && !served.flagged ? packRun(r.events) : null]);
  }
  return out;
}
/** The deal file with its skipped numbers set to the witness's. */
function dealText(w: Record<Level, Divide3Witness>): string {
  const text = readFileSync(FILE, "utf8");
  const rows = LEVELS.map((l) => `  ${l}: [${w[l].skipped.join(", ")}],`).join("\n");
  return text.replace(/(const SKIPPED[^{]*\{\n)[\s\S]*?(\n\};)/, `$1${rows}$2`);
}

if (import.meta.main) {
  const job = process.argv.find((a) => a.startsWith("--job="))?.slice(6).split(",");
  if (job) console.log(JSON.stringify(prove(job[0] as Level, Number(job[1]), Number(job[2]), Number(job[3]))));
  else if (process.argv.includes("--check")) {
    const same = readFileSync(FILE, "utf8") === dealText(divide3Witness());
    console.log(same ? "PASS divide3-deal: the deal skips what the witness skips" : "FAIL divide3-deal: the deal file differs from the witness");
    process.exit(same ? 0 : 1);
  } else {
    const witness = {} as Record<Level, Divide3Witness>;
    for (const level of LEVELS) {
      const t0 = Date.now();
      const spare = Math.ceil(DIVIDE3_DEAL_SIZE * 1.04);
      const found = (await Promise.all([0, 1, 2, 3].map(async (k) => {
        const p = Bun.spawn(["bun", import.meta.path, `--job=${level},${k},4,${spare}`], { stdout: "pipe", stderr: "ignore" });
        return JSON.parse(await new Response(p.stdout).text()) as [number, number[] | null][];
      }))).flat().sort((a, b) => a[0] - b[0]);
      const good = found.filter((f) => f[1]).slice(0, DIVIDE3_DEAL_SIZE);
      if (good.length < DIVIDE3_DEAL_SIZE) throw new Error(`${level}: only ${good.length} boards proved`);
      const last = good[good.length - 1]![0];
      witness[level] = { skipped: found.filter((f) => !f[1] && f[0] < last).map((f) => f[0]), runs: good.map((f) => f[1]!) };
      console.log(`${level}: ${good.length} boards, ${witness[level].skipped.length} skipped, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
    }
    writeFileSync(FILE, dealText(witness));
    writeFileSync(WITNESS, gzipSync(JSON.stringify(witness), { level: 9 }));
  }
}

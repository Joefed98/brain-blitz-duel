/**
 * cast-check (27 Dec 2026; docs/cast/README.md): a character is a look and nothing else.
 *
 *  1. Every game that draws the hero is known here. It either draws the cast (CAST_GAMES) or draws the Captain for everyone.
 *  2. The same outline, to the pixel, and the same brightness: every drawing of the Captain at 40 px, at play size and large,
 *     plain and lit; his 3D model in every signed pose from three sides at 40 px and large; and Downhill's own 3D view. A
 *     character covers exactly the pixels the Captain does (the rule allows 2 px; this holds none) at his brightness, so none is
 *     easier or harder to see, and he hides nothing the Captain doesn't.
 *     The polish on the 3D armour (its strips of light) is measured apart: the same outline, no brighter as a whole or along his edge.
 *  3. Real stored runs, frame by frame: nothing else in the picture changes, in any hero game, flat or 3D.
 *  4. The run itself: every stored run of every hero game gives the same state and the same stored score with a character
 *     named, and no sim, deal, grade or server replay can reach the cast's code.
 *  5. A ghost wears its own player's character, never the one of the player whose screen it is.
 *
 *   bun scripts/cast-check.ts [@k/n through run-checks, or --part=k/n]
 */
import { PASS_REWARDS } from "../src/lib/pass/rewards";
import { CHARACTER_ROUTES } from "../src/lib/squad/squad";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { chromium } from "playwright";

import { CAST, CAST_3D, CAST_GAMES, CHARACTER_IDS, characterIn, characterOf, lumaOf, suited, toneOf, withCharacter } from "../src/lib/arcade/cast/cast";
import { CAST_MODEL_URL, CAST_PAINT, CAST_SUITS } from "../src/lib/arcade/cast/castSuits.data";
import { CAST_SHEETS } from "../src/lib/arcade/cast/castSheets.data";
import { lookFromStored } from "../src/lib/arcade/skins/look";
import { analyseRound } from "../src/lib/replay/analyse";
import type { PuzzleData } from "../src/lib/duel/types";
import type { Seen } from "./cast/page";
import { serverReplay } from "./replay-server-table";
import { startHarnessServer } from "./shots/downhill-harness-server";

const [PART, PARTS] = (process.argv.find((a) => a.startsWith("--part="))?.slice(7) ?? "1/1").split("/").map(Number) as [number, number];
let checks = 0;
const failures: string[] = [];
const ok = (v: boolean, what: string): void => {
  checks++;
  if (!v) failures.push(what);
};
/** Rounding alone: one level in each of three channels, twice (the picture, then the frame). */
const LEVEL = 3;
const MEAN = 0.5;
/** The 3D Captain's visor and bolt carry a soft glow, added to what is under it, and the edge where it passes behind him is worked out, so the two can't always
 *  match to the level: at most this share of him, and this far (of 255). */
const GLOW = { off: 0.01, level: 12 };
/** Roofbound's lava throws its light over him: added light that fills one channel sooner in one suit than in another. At most this share of what he wears, this far. */
const LAVA = { off: 0.08, level: 16, ofWorn: true };

/** The games whose player is Captain Joulz, and the files that draw him in each. A new one must be added here to pass. */
const HERO_GAMES: Record<string, string[]> = {
  // grapplerRace, grapplerRaceEnd: the race through the forest (swingRev 24, 2 Jan 2027).
  swing: ["src/lib/arcade/swing21Look.renderer.ts", "src/lib/arcade/swing21End.renderer.ts", "src/lib/arcade/grapplerRace.renderer.ts", "src/lib/arcade/grapplerRaceEnd.renderer.ts"],
  ricochet: ["src/lib/arcade/ricochet9Look.renderer.ts", "src/lib/arcade/ricochet9End.renderer.ts"],
  inkbridge: ["src/lib/arcade/inkRainbow.renderer.ts"],
  nightshift: ["src/lib/arcade/nightshift2Captain.renderer.ts"],
  flip: ["src/lib/three/games/flipCave3d.ts", "src/lib/arcade/flipCaveArt.renderer.ts"], // and flipRace.renderer.ts (flipRev 19), which dresses its own sheet of him
  downhill: ["src/lib/three/games/downhillCaptain.ts", "src/lib/arcade/downhillFlat.data.ts", "src/lib/arcade/downhillRaceFlat.renderer.ts"],
  slipstream: ["src/lib/three/games/slipstreamRiders.ts", "src/lib/arcade/slipstreamFlat.data.ts"],
  minigolf: ["src/lib/three/games/minigolf3dCaptain.ts"],
  sprint: ["src/puzzles/sprintLook.renderer.ts"],
  // Past Lives (27 Dec 2026; follows from adding the game): the gold Captain for everyone, so a player finds himself among his cyan ghosts.
  pastlives: ["src/lib/arcade/pastlives.renderer.ts"],
  // All-Rounder (2 Jan 2027; follows from adding the game): the gold Captain for everyone.
  allrounder: ["src/lib/three/games/allrounder3d.ts"],
};
const walk = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : /\.tsx?$/.test(e.name) ? [join(dir, e.name)] : []));
type Run = { type: string; label: string; puzzle: PuzzleData & Record<string, unknown>; answer: string; score?: number };
const runs = (JSON.parse(readFileSync("scripts/fixtures/replay-runs.json", "utf8")) as { runs: Run[] }).runs.filter((r) => r.type in HERO_GAMES);

if (PART === 1) {
  /* 1. who draws him */
  const known = new Set(Object.values(HERO_GAMES).flat());
  for (const f of walk("src")) {
    if (/captain2d(\/|\.renderer)|three\/captain3d\.ts$|actionCaptain/.test(f)) continue;
    const text = readFileSync(f, "utf8");
    if (/from "[^"]*(captain2d\/|\/captain3d")|speed-art\/sprint-captain\.webp|3d\/(downhill|slipstream)\/flat[-a-z]*\.webp|"captain"[^;]*"day"/.test(text)) ok(known.has(f), `${f} draws the Captain, and this check doesn't know which game it is`);
  }
  for (const f of known) ok(existsSync(f), `${f} is gone`);
  for (const g of Object.keys(CAST_GAMES)) ok(g in HERO_GAMES, `${g} has the cast and isn't a hero game`);
  for (const g of Object.keys(HERO_GAMES)) for (const who of CHARACTER_IDS) ok(characterIn(g, who) === (g in CAST_GAMES ? who : null), `${g}: ${who} drawn where he should not be`);

  /* the cast's own data: every file named is there, and the catalogue knows everyone by the same name and finish */
  const items = (JSON.parse(readFileSync("docs/art/wave-6/catalogue.json", "utf8")) as { items: { id: string; name: string; kind: string; finish_or_note: string; source: string; pass_level: number | null; shop_price_coins: number | null; animated: boolean; rarity: string | null }[] }).items;
  ok(items.map((i) => i.id).join() === CHARACTER_IDS.map((id) => CAST[id].item).join(), "the catalogue and the cast name the same characters");
  const flat = readdirSync("src/lib/arcade/captain2d").filter((f) => f.endsWith(".data.ts") && !f.endsWith("Large.data.ts")).map((f) => f.slice(0, -8)).sort();
  // Counted from the Captain's own model, so a change to it can't leave the cast's colours on the wrong plates.
  const glb = readFileSync("public/3d/captain/captain.glb");
  const model = JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)).toString()) as { meshes: { primitives: { attributes: { POSITION: number } }[] }[]; accessors: { count: number }[] };
  const corners = model.meshes.flatMap((m) => m.primitives).reduce((n, p) => n + model.accessors[p.attributes.POSITION]!.count, 0);
  for (const who of CHARACTER_IDS) {
    const c = CAST[who];
    const row = items.find((i) => i.id === c.item);
    ok(row?.name === c.name && row.finish_or_note === c.finish && row.kind === "character", `${who}: the catalogue says otherwise`);
    // The one way to own each, as the Squad page says it: the catalogue's own source, price and level, and the pass's own reward there.
    const way = CHARACTER_ROUTES[who];
    ok(row?.source === { ranked: "earned-placement", shop: "shop", pass: "pass-free" }[way.from] && row.shop_price_coins === (way.from === "shop" ? way.coins : null) && row.pass_level === (way.from === "pass" ? way.level : null), `${who}: the Squad page says another way to get him`);
    const onPass = PASS_REWARDS.filter((r) => r.reward.kind === "item" && r.reward.item === c.item).map((r) => `${r.track} ${r.level}`).join();
    ok(onPass === (way.from === "pass" ? `free ${way.level}` : ""), `${who}: on the pass at "${onPass}"`);
    ok((row?.rarity === "Legendary") === !!c.flows && row?.animated === !!c.flows, `${who}: a Legendary's armour moves, and only a Legendary's`);
    ok(Object.keys(CAST_SUITS[who]).sort().join() === flat.join(), `${who}: a suit for every drawing of the Captain`);
    for (const view of flat) ok(existsSync(`public/captain/cast/${who}/${view}.webp`), `${who}: no ${view} picture`);
    ok(readFileSync(`public${CAST_MODEL_URL[who].split("?")[0]}`).length === corners * 3, `${who}: a colour for every corner of today's model (rebuild with scripts/three-art/cast/suit3d.py)`);
    ok(existsSync(`public${CAST_SHEETS.downhill[who].split("?")[0]}`), `${who}: no Downhill sheet`);
    // Downhill's race (downhillRev 5, 31 Dec 2026) has its own flat sheet: pushes, tucks and falls.
    ok(existsSync(`public${CAST_SHEETS.downhillRace[who].split("?")[0]}`), `${who}: no sheet for Downhill's race`);
    ok(CAST_PAINT[who].armour.length === 3 && CAST_PAINT[who].cloth.length === 3, `${who}: no plain colours`);
    for (const v of ["full", "head"]) ok(existsSync(`public/captain/cast/${who}/${v}.webp`), `${who}: no ${v} picture for the Squad page`);
  }
  for (const views of Object.values(CAST_GAMES)) for (const v of views) ok(flat.includes(v), `no drawing called ${v}`);
  ok(characterOf("character.nobody") === null && characterOf(undefined) === null && characterOf({}) === null, "an unknown character is the Captain");
  ok(lookFromStored("swing", { character: "character.switch" }).character === "character.switch" && !("character" in lookFromStored("swing", { character: "x" })) && !("character" in lookFromStored("divide", { character: "character.switch" })), "a stored look keeps only a character the game draws");

  const golf = lookFromStored("minigolf", { character: "character.switch", skin: "game-skin.crazy-golf.disco" });
  ok(golf.character === "character.switch" && golf.skin === "game-skin.crazy-golf.disco", "a stored look keeps the ball's skin beside the character");

  /* the one sum, over every colour it can be asked for */
  let worst = 0;
  let inside = true;
  for (let l = 0; l <= 255; l += 5)
    for (const light of CHARACTER_IDS.flatMap((id) => [CAST[id].light, toneOf(id)]))
      for (let r = 0; r <= 255; r += 51) for (let g = 0; g <= 255; g += 51) for (let b = 0; b <= 255; b += 51) {
        const c = suited(l, [r, g, b], light);
        worst = Math.max(worst, Math.abs(lumaOf(...c) - l));
        inside &&= c.every((v) => v >= -1e-9 && v <= 255 + 1e-9);
      }
  ok(worst < 1e-9 && inside, `the suit's sum keeps the brightness (${worst})`);

  // The stored runs of old revisions note where a phone once drifted from the server; that is their record, not a fault here.
  console.error = () => {};
  /* 4. the runs, and what the sims can reach */
  for (const r of runs) {
    const go = () => {
      const { timeline } = analyseRound(r.puzzle, r.answer)!;
      timeline.scanAll();
      return { score: timeline.finalScore, state: JSON.stringify(timeline.stateAt(timeline.endTick)) };
    };
    const [plain, worn] = [go(), withCharacter("switch", go)];
    ok(plain.state === worn.state && plain.score === worn.score, `${r.type} (${r.label}): the run changed with a character`);
    const server = withCharacter("switch", () => serverReplay(r.puzzle, r.answer)) as { score?: number } | null;
    ok(server?.score === plain.score, `${r.type} (${r.label}): the server's score is ${server?.score}, the run's ${plain.score}`);
  }
  for (const g of Object.keys(HERO_GAMES)) if (g !== "sprint") ok(runs.some((r) => r.type === g), `no stored run of ${g}`);
  // From the sims themselves and the files that replay and grade a hero game's round on the server. The registry reaches the
  // stages (the phone's own bundle), and so the look, by design; it grades nothing.
  const HERO_FILE = /^(swing|moon|rico|ricochet|ink|rainbow|night|shift|flip|roof|downhill|slip|slipstream|golf|minigolf|sprint|pastlives|arcadeRun|engine|physics|fixed)/i;
  const PLAIN = (f: string): boolean => /\.ts$/.test(f) && !/renderer|View|Look|Art|Flat|captain/i.test(f);
  const queue = [...walk("src/lib/arcade"), ...walk("src/lib/duel")].filter((f) => HERO_FILE.test(basename(f)) && PLAIN(f));
  const seen = new Map<string, string | null>(queue.map((f) => [f, null]));
  for (const g of ["swingRace", "moonRace", "ink", "nightshift", "flip", "downhill", "slipstream", "minigolf"]) ok(queue.some((f) => basename(f).startsWith(g)), `no sim found for ${g}`);
  ok(queue.length > 60, `${queue.length} sims and server files`);
  while (queue.length) {
    const f = queue.pop()!;
    if (/^src\/lib\/duel\/(registry|puzzles)\.ts$/.test(f)) continue;
    for (const m of readFileSync(f, "utf8").matchAll(/(?:^|\n)\s*(?:import|export)\s+(?!type\b)[^;"']*?from\s+["']([^"']+)["']|import\(\s*["']([^"']+)["']\s*\)/g)) {
      const spec = (m[1] ?? m[2])!;
      const base = spec.startsWith("@/") ? join("src", spec.slice(2)) : spec.startsWith(".") ? join(dirname(f), spec) : null;
      const at = base && [base, `${base}.ts`, `${base}.tsx`, join(base, "index.ts")].find((p) => /\.tsx?$/.test(p) && existsSync(p));
      if (!at || seen.has(at)) continue;
      seen.set(at, f);
      queue.push(at);
    }
  }
  // The look a stored result keeps is read by name (lookFromStored), so the list of names is reached; nothing that draws is.
  const reached = [...seen.keys()].filter((f) => f.startsWith("src/lib/arcade/cast/") && f !== "src/lib/arcade/cast/cast.ts");
  const trail = (f: string): string => (seen.get(f) ? `${trail(seen.get(f)!)} > ${f}` : f);
  ok(reached.length === 0, `a sim or the server reaches the cast's drawing: ${reached.map(trail).join("; ")}`);
}

/* 2, 3 and 5: drawn */
// Its own ports, clear of the few a browser won't open (6666 and its neighbours).
const { server, origin } = await startHarnessServer({ name: "cast-check", entry: "scripts/cast/page.ts", port: 7100 + (process.pid % 800) });
const worst: Record<string, { alpha: number; luma: number; mean: number; n: number; off: number }> = {};
/** `dressed`: he must wear it, at his outline and brightness; else not a pixel may differ. */
function judge(group: string, list: Seen[], dressed: boolean, glow: { off: number; level: number; ofWorn?: boolean } = { off: 0, level: LEVEL }): void {
  const w = (worst[group] ??= { alpha: 0, luma: 0, mean: 0, n: 0, off: 0 });
  for (const s of list) {
    w.n++;
    w.off = Math.max(w.off, s.off / Math.max(1, glow.ofWorn ? s.changed : s.size));
    w.alpha = Math.max(w.alpha, s.alpha);
    w.luma = Math.max(w.luma, s.luma);
    w.mean = Math.max(w.mean, s.mean);
    ok(s.size > 0, `${s.what}: nothing drawn`);
    ok(s.alpha === 0, `${s.what}: the outline differs (${s.alpha} of 255 at worst)`);
    if (dressed) ok(s.luma <= glow.level && s.off <= (glow.ofWorn ? s.changed : s.size) * glow.off && s.mean <= MEAN, `${s.what}: the brightness differs (${s.off} of ${s.size} pixels, ${s.changed} worn, ${s.luma.toFixed(2)} at worst, ${s.mean.toFixed(2)} on average; ${s.worst})`);
    else ok(s.changed === 0, `${s.what}: ${s.changed} pixels differ in a game without the cast`);
  }
}
/** The polish on the 3D armour moves light about on him: over him as a whole, and along his edge, he stays as bright as the Captain (of 255). */
const SHINE = { whole: 1.5, rim: 1 };
const SHINE_PART: Partial<Record<string, number>> = { relay: 1, luna: 2, bank: 1, veil: 2 };
const shone: Record<string, { whole: number; rim: number; lift: number }> = {};
type Job = { name: string; go: (call: <T>(fn: string, ...args: unknown[]) => Promise<T>) => Promise<void> };
const latest = Object.keys(HERO_GAMES).filter((g) => g !== "sprint").map((g) => runs.filter((r) => r.type === g).at(-1)!);
/** The run each game's own 3D view is read on. Roofbound's is the cave before the lava sprint (flipRev 19, 1 Jan 2027: flat, read in its run below). */
const latest3d = (g: string): Run => (g === "flip" ? runs.filter((r) => r.type === g && ((r.puzzle as { flipRev?: number }).flipRev ?? 0) < 19).at(-1)! : latest.find((l) => l.type === g)!);
const ONLY = process.argv.find((a) => a.startsWith("--only="))?.slice(7);
const WHO = process.argv.find((a) => a.startsWith("--who="))?.slice(6).split(",");
const jobs: Job[] = CHARACTER_IDS.filter((id) => !WHO || WHO.includes(id)).flatMap((who): Job[] => [
  {
    name: "drawings",
    go: async (call) => {
      const list = await call<Seen[]>("drawings", who);
      judge(`${who}, every drawing`, list, true);
      for (const s of list) ok(s.changed > s.size * 0.12, `${s.what}: ${who} is not wearing his suit (${s.changed} of ${s.size} pixels)`);
    },
  },
  ...[0, 1, 2].map((part): Job => ({
    name: `model ${part + 1}`,
    go: async (call) => {
      const list = await call<Seen[]>("model", who, part, 3);
      judge(`${who}, the 3D model`, list, true, GLOW);
      for (const s of list) ok(s.changed > s.size * 0.12, `${s.what}: ${who} is not wearing his suit (${s.changed} of ${s.size} pixels)`);
    },
  })),
  {
    name: "shine",
    go: async (call) => {
      const list = await call<Seen[]>("model", who, SHINE_PART[who] ?? 0, 3, true);
      for (const s of list) {
        const w = (shone[who] ??= { whole: 0, rim: 0, lift: 0 });
        w.whole = Math.max(w.whole, Math.abs(s.whole));
        w.rim = Math.max(w.rim, Math.abs(s.rim));
        w.lift = Math.max(w.lift, s.luma);
        ok(s.alpha === 0, `${s.what}, polished: the outline differs (${s.alpha} of 255 at worst)`);
        ok(Math.abs(s.whole) <= SHINE.whole, `${s.what}, polished: he is ${s.whole.toFixed(2)} brighter as a whole`);
        ok(Math.abs(s.rim) <= SHINE.rim, `${s.what}, polished: his edge is ${s.rim.toFixed(2)} brighter`);
      }
      ok(list.some((s) => s.luma > 20), `${who}: no shine on him`);
    },
  },
  {
    name: "sprinter",
    go: async (call) => {
      const list = await call<Seen[]>("sprinter", who);
      judge(`${who}, Hundred Metres`, list, true);
      for (const s of list) ok(s.changed > s.size * 0.12, `${s.what}: ${who} is not wearing his suit (${s.changed} of ${s.size} pixels)`);
    },
  },
  ...CAST_3D.filter((g) => g !== "downhill").map((g): Job => ({
    name: `${g} 3D`,
    go: async (call) => {
      const r = latest3d(g);
      const list = await call<Seen[]>("view3d", who, r.puzzle, r.answer, g === "minigolf" ? [0.1, 0.45, 0.8] : [0, 0.3, 0.6, 1]);
      judge(`${who}, ${g} 3D`, list, true, g === "flip" ? LAVA : undefined);
      ok(list.some((s) => s.changed > 100), `${g} 3D: ${who} is not in it`);
    },
  })),
  {
    name: "downhill 3D",
    go: async (call) => {
      const r = latest.find((l) => l.type === "downhill")!;
      const list = await call<Seen[]>("downhill3d", who, r.puzzle, r.answer);
      judge(`${who}, Downhill 3D`, list, true);
      ok(list.some((s) => s.changed > 300), `Downhill 3D: ${who} is not on the mountain`);
    },
  },
  // Both of Roofbound's: the sprint, and the cave before it.
  ...[...latest, latest3d("flip")].map((r): Job => ({
    name: `run ${r.type}`,
    go: async (call) => {
      const out = await call<{ seen: Seen[]; score: number | null; state: boolean }>("run", who, r.puzzle, r.answer, 12);
      judge(`${who}, ${r.type} run`, out.seen, r.type in CAST_GAMES, r.type === "flip" ? LAVA : undefined);
      ok(out.state, `${r.type}: drawing the run wrote to its state`);
      const { timeline } = analyseRound(r.puzzle, r.answer)!;
      timeline.scanAll();
      ok(out.score === timeline.finalScore, `${r.type}: ${out.score} in the browser, ${timeline.finalScore} here`);
      // Crazy Golf's flat view has a club and no golfer: he is only in the 3D sweep.
      if (r.type in CAST_GAMES && r.type !== "minigolf") ok(out.seen.filter((s) => s.changed > 60).length >= out.seen.length * 0.7, `${r.type}: ${who} is missing from the run`);
    },
  })),
  ...latest.filter((r) => ["swing", "ricochet"].includes(r.type)).map((r): Job => ({
    name: `ghost ${r.type}`,
    go: async (call) => {
      const { theirs, mine } = await call<{ theirs: Seen; mine: Seen }>("ghost", who, r.puzzle, r.answer);
      judge(`${who}, a ghost`, [theirs, mine], true);
      ok(theirs.changed > 20, `${r.type}: their ghost isn't their character`);
      ok(mine.changed > 20 && JSON.stringify(theirs.box) !== JSON.stringify(mine.box), `${r.type}: my character is on their ghost`);
    },
  })),
])
  .filter((_, i) => i % PARTS === PART - 1)
  .filter((j) => !ONLY || j.name.includes(ONLY));
ok(jobs.length > 0, `no part of the check is called "${ONLY}"`);
// A browser each: one alone draws everything on a single thread.
const work = async (): Promise<void> => {
  const browser = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium", args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  for (let job = jobs.shift(); job; job = jobs.shift()) {
    const page = await browser.newPage();
    const broken: string[] = [];
    page.on("pageerror", (e) => broken.push(e.message));
    try {
      await page.addInitScript(() => Object.assign(window, { __DUELZ_3D_FULL__: true }));
      await page.goto(`${origin}/cast-check.html`);
      await page.waitForFunction(() => "castCheck" in window, null, { timeout: 90_000 });
      // Held still from here: nothing that breathes, blinks or drifts by the clock may tell two draws apart.
      await page.evaluate(() => {
        const [at, day] = [performance.now(), Date.now()];
        performance.now = () => at;
        Date.now = () => day;
      });
      await job.go((fn, ...args) => page.evaluate(([f, a]) => (window as unknown as { castCheck: Record<string, (...x: unknown[]) => Promise<never>> }).castCheck[f as string]!(...(a as unknown[])), [fn, args] as const));
      ok(broken.length === 0, `${job.name}: ${broken[0]}`);
    } catch (e) {
      ok(false, `${job.name}: ${(e as Error).message.split("\n")[0]}`);
    }
    await page.close();
  }
  await browser.close();
};
await Promise.all([work(), work(), work()]);
await server.close();
for (const [group, w] of Object.entries(worst)) console.log(`  ${group}: ${w.n} pictures, outline ${w.alpha}, brightness ${w.luma.toFixed(2)} of 255 at worst, ${w.mean.toFixed(2)} on average, ${(w.off * 100).toFixed(1)}% of him over ${LEVEL}`);
for (const [who, w] of Object.entries(shone)) console.log(`  ${who}, polished: outline 0, ${w.whole.toFixed(2)} brighter as a whole at worst, ${w.rim.toFixed(2)} along his edge, a strip up to ${w.lift.toFixed(0)}`);
console.log(failures.length ? `cast-check: FAIL (${failures.length} of ${checks})\n${[...new Set(failures)].slice(0, 80).map((f) => `  FAIL ${f}`).join("\n")}` : `cast-check: PASS (${checks} checks; ${CHARACTER_IDS.length} character${CHARACTER_IDS.length === 1 ? "" : "s"}, ${Object.keys(HERO_GAMES).length} hero games)`);
process.exit(failures.length ? 1 : 0);

/**
 * Films a computer player's run on the real view (swingRev 24): what the camera, the Captain and the thumb really do.
 *   bun scripts/grappler/rig.ts <out dir> [--level=normal] [--seed=7] [--who=master|best|good|beginner] [--at=300,420] [--from=600 --to=900 --every=3] [--end=0.5,1,3] [--size=390x740] [--foot=0] [--scale=1]
 * `--at` takes stills at those ticks; `--from/--to/--every` a strip of frames (every 3 = 20 a second); `--end` the finish, seconds in.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "playwright";
import type { GrLevel } from "../../src/lib/arcade/grapplerLevels";
import type { ArcadeInputEvent } from "../../src/lib/arcade/engine";
import { play, thinker, type Who } from "./players";

const arg = (k: string): string | undefined => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const out = process.argv[2]!, level = (arg("level") ?? "normal") as GrLevel, seed = Number(arg("seed") ?? 7), who = (arg("who") ?? "master") as Who;
const [W, H] = (arg("size") ?? "390x740").split("x").map(Number) as [number, number];
const events: ArcadeInputEvent[] = [], marks: string[] = [];
let was = { overs: 0, kicks: 0, leaps: 0, falls: 0, birds: 0, flings: 0, pulls: 0, knocks: 0 };
const ran = play(seed, level, thinker(who, seed), {
  log: events,
  each: (s) => {
    for (const k of Object.keys(was) as (keyof typeof was)[]) if (s[k] > was[k] && k !== "pulls") marks.push(`${k}@${s.tick}`);
    was = { overs: s.overs, kicks: s.kicks, leaps: s.leaps, falls: s.falls, birds: s.birds, flings: s.flings, pulls: s.pulls, knocks: s.knocks };
  },
});
console.log(who, level, seed, "done", ran.done, marks.join(" "));
const built = await Bun.build({ entrypoints: [new URL("rig-page.ts", import.meta.url).pathname], target: "browser", define: { "import.meta.env.DEV": "true", "import.meta.env": "({DEV:true})" } });
if (!built.success) throw new Error(built.logs.map(String).join("\n"));
const js = await built.outputs[0]!.text();
const browser = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" });
try {
  const page = await (await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: Number(arg("scale") ?? 1), reducedMotion: process.argv.includes("--calm") ? "reduce" : "no-preference" })).newPage();
  page.on("pageerror", (e) => console.log("page error:", e.message.slice(0, 600)));
  await page.setContent("<!doctype html><style>body{margin:0;background:#000;overflow:hidden}canvas{position:absolute;left:0;top:0;width:100vw}</style><canvas id=play></canvas><canvas id=foot></canvas>");
  await page.addScriptTag({ content: js, type: "module" });
  await page.waitForFunction(() => (window as unknown as { ready?: boolean }).ready);
  await page.evaluate(([s, l, b, e, f]) => (window as unknown as { start: (...a: unknown[]) => void }).start(s, l, b, e, f), [seed, level, Number(arg("best") ?? 4200), events, Number(arg("foot") ?? 0)] as const);
  mkdirSync(out, { recursive: true });
  const at = arg("at")?.split(",").map(Number) ?? [], every = Number(arg("every") ?? 3);
  if (arg("from")) for (let t = Number(arg("from")); t <= Number(arg("to")); t += every) at.push(t);
  const strip = !!arg("from"), says: unknown[] = [];
  let last = 0;
  const shoot = (name: string) => page.screenshot({ path: join(out, name), type: "jpeg", quality: 90 });
  for (const [i, t] of at.entries()) {
    says.push(await page.evaluate(([a, b]) => (window as unknown as { to: (a: number, b: number) => object }).to(a, b), [t, Math.max(last, t - (strip && i ? every - 1 : 34))] as const));
    last = t;
    await shoot(strip ? `f${String(i).padStart(4, "0")}.jpg` : `t${t}.jpg`);
  }
  for (const e of arg("end")?.split(",").map(Number) ?? []) {
    says.push(await page.evaluate(([a]) => (window as unknown as { to: (a: number, b: number, c: number) => object }).to(99999, 99999, a), [e] as const));
    await shoot(`end${e}.jpg`);
  }
  writeFileSync(join(out, "say.json"), JSON.stringify(says));
  console.log(out, JSON.stringify(says.at(-1)));
} finally {
  await browser.close();
}

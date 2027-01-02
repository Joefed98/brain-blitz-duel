/**
 * Frames of Downhill's race (downhillRev 6) from its own views, for looking at beside the signed drawings (a tool, not a check):
 *
 *   bun scripts/shots/downhill-race-frames.ts --out=<file.jpg> --ticks=20,24,28 [--level=normal] [--deal=0] [--who=best|master|good|beginner] [--w=390] [--h=844] [--2d] [--stand=<tick>] [--find=<pop kind>:<nth>:<from>:<step>:<count>]
 *
 * --find lays the ticks out round a moment instead: the nth pop of that kind, from `from` ticks after it, `count` frames `step` apart.
 * --stand leaves the crouch out from that tick on: the same run standing up.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { spawnSync } from "node:child_process";
import { chromium } from "playwright";
import { downhillGameFor } from "../../src/lib/arcade/downhill";
import { downhillRaceDeal } from "../../src/lib/arcade/downhillRace";
import { decodeInputEvents } from "../../src/lib/arcade/engine";
import { DOWNHILL6_DEAL } from "../../src/lib/duel/downhillDealV6.server";
import type { Level } from "../../src/lib/levels/levels";
import { playRun, PLAYERS } from "../downhill-race-players";
import { CHROMIUM_PATHS } from "../theme-screens";
import { startHarnessServer } from "./downhill-harness-server";

const arg = (k: string, d: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d;
const level = arg("level", "normal") as Level, [seed, ...parAt] = DOWNHILL6_DEAL[level as "normal"][Number(arg("deal", "0"))]! as [number, ...number[]], who = arg("who", "best");
const played = who === "best"
  ? decodeInputEvents((JSON.parse(gunzipSync(readFileSync(new URL("../fixtures/downhill-v6-best.json.gz", import.meta.url))).toString()) as Record<string, Record<string, string>>)[level]![seed]!)
  : playRun(downhillRaceDeal(seed, level, 6), PLAYERS[who as "master"], 1).events;
const stand = Number(arg("stand", "Infinity")), events = played.filter((e) => e.k !== 10 || e.t <= stand);
let ticks = arg("ticks", "").split(",").filter(Boolean).map(Number);
const find = arg("find", "").split(":").map(Number);
if (find.length === 5) {
  const game = downhillGameFor(level, 6, parAt), by = new Map(events.map((e) => [e.t, e]));
  let s = game.init(seed), n = 0, at = 0;
  while (!s.ended && !at) {
    s = game.step(s, by.get(s.tick + 1) ?? null);
    for (const p of s.pops) if (p.t === s.tick && p.k === find[0] && ++n === find[1]) at = s.tick;
  }
  console.log(`pop ${find[0]} #${find[1]} at tick ${at}`);
  ticks = Array.from({ length: find[4]! }, (_, i) => Math.max(1, at + find[2]! + i * find[3]!));
}
const { server, origin } = await startHarnessServer({ name: `race-frames`, entry: "scripts/shots/downhill-race-harness.tsx", port: 7100 + (process.pid % 800) });
const browser = await chromium.launch({ executablePath: CHROMIUM_PATHS.find((p) => p && existsSync(p))!, args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const page = await browser.newPage({ viewport: { width: 800, height: 900 } });
page.on("pageerror", (e) => console.log("page error:", e.message.slice(0, 300)));
await page.addInitScript(() => void ((window as unknown as { __DUELZ_3D_FULL__: boolean }).__DUELZ_3D_FULL__ = true));
await page.goto(`${origin}/race-frames.html`);
await page.waitForSelector("body[data-ready]", { state: "attached" });
const shots = (await page.evaluate((o) => (window as unknown as { shoot: (o: unknown) => Promise<string[]> }).shoot(o), { level, seed, parAt, events, ticks, w: Number(arg("w", "390")), h: Number(arg("h", "844")), flat: process.argv.includes("--2d") })) as string[];
const out = arg("out", "race.jpg"), files = shots.map((s, i) => {
  const f = `${out}.${i}.jpg`;
  writeFileSync(f, Buffer.from(s.split(",")[1]!, "base64"));
  return f;
});
await browser.close();
await server.close();
spawnSync("python3", ["-c", "import sys;from PIL import Image;import os;fs=sys.argv[2:];ims=[Image.open(f).convert('RGB') for f in fs];w=sum(i.width for i in ims)+6*(len(ims)-1);o=Image.new('RGB',(w,ims[0].height),'white');x=0\nfor i in ims:\n  o.paste(i,(x,0));x+=i.width+6\no.save(sys.argv[1],quality=92)\nfor f in fs: os.remove(f)", out, ...files], { stdio: "inherit" });
console.log(`${out}: ticks ${ticks.join(", ")}`);
process.exit(0);

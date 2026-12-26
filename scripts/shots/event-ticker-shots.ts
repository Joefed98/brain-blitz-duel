/**
 * The in-game event ticker beside its signed sheets (a tool, not a check; docs/live/ticker.md): the built ticker in the real room
 * screens, saying what the signed sheets say, in the same rooms with the same names. Lines go through the ticker's own ears (its
 * packets, scores and finishes), so the order, the holds and the joins are the built ones.
 *
 *   bun scripts/shots/event-ticker-shots.ts --out=<folder> [--origin=<url>] [--only=<text>] [--clips]
 *
 * Stills are at double size, `<name>-<size>.png`; `--clips` writes the busy rooms of 16 as mp4 (and one with Reduce Motion on) instead.
 */
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { chromium, type Page } from "playwright";

import { startSafeAreaServer } from "../safe-area-server";
import { CHROMIUM_PATHS, openThemeScreen, room } from "../theme-screens";
import { existsSync } from "node:fs";

const argv = process.argv.slice(2);
const arg = (n: string) => argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const OUT = arg("out");
if (!OUT) throw new Error("--out=<folder>");
mkdirSync(OUT, { recursive: true });

const SHORT = ["Mo", "Sol", "Kez", "Bea", "Omar", "Ivy", "Finn", "Nate", "Jo", "Tess", "Maya", "Kit", "Ravi", "Lou", "Priya", "Mar"];
const LONG = ["Mo", "Lightning_Bolt_7", "Sam_Speedrunner1", "Electromagnetic9", "OmarComesAgain_7", "IvyLeagueGamer22", "Supercalifragil_", "Nathaniel_Woods1", "Thunderstruck_22", "TesseractMaster1", "MegaVoltage_2026", "Quintessential_1", "RaviTheMagician_", "LouLou_Wonders99", "NightOwl_Gaming_", "AlexandriaRiver1"];
/** The signed cast's cards, in seat order: avatar, its colour, frame. */
const CARDS = [["captain-joulz", 4, "gold"], ["hover", 5, "silver"], ["meteor", 0, "gold"], ["gemstone", 8, "bronze"], ["meteor", 22, "gold"], ["gemstone", 10, "silver"], ["pinball", 14, "neon-circuit"], ["hover", 2, "bronze"], ["apex", 19, "gold"], ["pinball", 20, "silver"], ["orbit", 7, "diamond"], ["iron-wall", 18, "obsidian"], ["apex", 1, "gold"], ["orbit", 6, "bronze"], ["tempo", 3, "silver"], ["flightpath", 16, "diamond"]] as const;
const slot = (name: string) => SHORT.indexOf(name) + 1;

/** From `at` (ms): a player's score, a finish, or a last life lost. */
type Step = { at: number; who: string; score?: number; end?: "done" | "out" };
interface Scene { name: string; game: "breaker" | "flow"; players: 2 | 4 | 16; long?: true; ranked?: true; still?: true; steps: Step[]; /** The still is taken once this line has landed. */ last?: string; clip?: [number, number] }
const SCENES: Scene[] = [
  { name: "arcade-1-quiet", game: "breaker", players: 4, last: "Kez", steps: [{ at: 0, who: "Mo", score: 80 }, { at: 0, who: "Bea", score: 40 }, { at: 0, who: "Sol", score: 84 }, { at: 0, who: "Kez", score: 60 }, { at: 2900, who: "Kez", end: "out" }] },
  { name: "arcade-2-busy", game: "breaker", players: 16, last: "You", steps: [{ at: 0, who: "Mo", score: 70 }, { at: 0, who: "Omar", score: 80 }, { at: 5000, who: "Mo", score: 84 }] },
  { name: "arcade-3-long", game: "breaker", players: 16, long: true, last: "You", steps: [{ at: 0, who: "Mo", score: 70 }, { at: 0, who: "Omar", score: 80 }, { at: 5000, who: "Mo", score: 84 }] },
  { name: "puzzle-1-quiet", game: "flow", players: 4, last: "Kez", steps: [{ at: 300, who: "Sol", end: "done" }, { at: 1600, who: "Kez", end: "done" }] },
  { name: "puzzle-2-busy", game: "flow", players: 16, last: "Maya", steps: ["Sol", "Omar", "Kez", "Bea", "Jo", "Tess", "Maya"].map((who, i) => ({ at: 300 + i * 650, who, end: "done" as const })) },
  { name: "puzzle-3-long", game: "flow", players: 16, long: true, last: "MegaVoltage_2026", steps: ["Sol", "Omar", "Kez", "Bea", "Jo", "Tess", "Maya"].map((who, i) => ({ at: 300 + i * 650, who, end: "done" as const })) },
  { name: "ranked-1-lead", game: "breaker", players: 2, ranked: true, last: "Sol", steps: [{ at: 0, who: "Mo", score: 40 }, { at: 0, who: "Sol", score: 44 }] },
];
const CLIPS: Scene[] = [
  {
    name: "arcade-busy", game: "breaker", players: 16, clip: [3600, 17500],
    steps: [
      { at: 0, who: "Mo", score: 70 }, { at: 0, who: "Sol", score: 80 }, { at: 1200, who: "Finn", end: "done" }, { at: 1500, who: "Bea", end: "done" }, { at: 1700, who: "Jo", end: "done" }, { at: 1900, who: "Lou", end: "done" },
      { at: 5000, who: "Omar", score: 84 }, { at: 5600, who: "Nate", end: "out" }, { at: 10600, who: "Mo", score: 88 }, { at: 12400, who: "Kit", end: "out" }, { at: 16200, who: "Ivy", end: "out" },
    ],
  },
  {
    name: "puzzle-busy", game: "flow", players: 16, clip: [0, 9000],
    steps: ([[600, "Sol"], [1800, "Omar"], [2500, "Kez"], [2800, "Bea"], [3000, "Ivy"], [3100, "Jo"], [3150, "Tess"], [3200, "Priya"], [4600, "Maya"], [5300, "Ravi"], [6500, "Lou"]] as const).map(([at, who]) => ({ at, who, end: "done" as const })),
  },
];
CLIPS.push({ ...CLIPS[0]!, name: "arcade-busy-reduce-motion", still: true });

const CHROMIUM = CHROMIUM_PATHS.find((p): p is string => Boolean(p && existsSync(p)));
const given = arg("origin");
const server = given ? { origin: given, close: async () => undefined } : await startSafeAreaServer({ cacheDir: "node_modules/.vite-event-ticker-shots", buildId: "event-ticker-shots" });
const browser = await chromium.launch({ executablePath: CHROMIUM });

async function open(s: Scene, size: { w: number; h: number; scale: number }) {
  const make = () => {
    const r = room("in_progress", "puzzle", s.game === "breaker" ? { players: s.players, arcade: true, arcadeType: "breaker" } : { players: s.players, puzzleType: "flow" })();
    r.players.forEach((p, i) => Object.assign(p, { display_name: (s.long ? LONG : SHORT)[i]!, colour: CARDS[i]![1] }));
    return r;
  };
  const cards = Object.fromEntries(make().players.map((p, i) => [p.id, { card: { cardArt: "card-art.galaxy", frame: `frame.${CARDS[i]![2]}`, nameColour: null, avatarId: CARDS[i]![0], colour: CARDS[i]![1], gem: null, title: "Rookie", badges: [] }, playerNumber: i + 1, tier: null }]));
  const opened = await openThemeScreen(browser, server.origin, { name: s.name, mode: "room", plain: true, room: make, globals: { __DUELZ_EVENT_TICKER__: true, __harnessRoomCards: { cards, hiddenOutside: [] } }, waitMs: 200 }, { name: s.name, ...size, reducedMotion: s.still }, async (c) => {
    // This tab's own note that the room plays a ranked match (src/lib/rated/ratedRoom.ts).
    if (s.ranked) await c.addInitScript(() => sessionStorage.setItem("duelz-rated-room:v1:SAFE", "00000000-0000-4000-8000-000000000001"));
  });
  await opened.page.waitForSelector("[data-event-ticker]", { timeout: 60_000 });
  await opened.page.waitForTimeout(1200);
  return opened;
}
/** Plays the scene in the page: every player's packet twice a second, this phone's score, the finishes. */
const play = (page: Page, s: Scene) =>
  page.evaluate(
    async ({ steps, players, arcade }) => {
      const { tickerHear } = (await import(/* @vite-ignore */ "/src/lib/live/ticker/store.ts" as string)) as typeof import("../../src/lib/live/ticker/store");
      const { publishLiveScore } = (await import(/* @vite-ignore */ "/src/lib/rated/liveScore.ts" as string)) as typeof import("../../src/lib/rated/liveScore");
      const h = (window as unknown as { __harness: { room: { duel: { current_round: number } }; update: (c: (r: { players: { player_slot: number; submitted_round?: number }[] }) => void) => void } }).__harness;
      const t0 = Date.now();
      const sc = new Map(Array.from({ length: players }, (_, i) => [i + 1, 30 + ((i * 7) % 30)]));
      const out = new Set<number>();
      let left = [...steps];
      const tick = () => {
        const at = Date.now() - t0;
        const due = left.filter((x) => x.at <= at);
        left = left.filter((x) => x.at > at);
        for (const d of due) if (d.score !== undefined) sc.set(d.slot, d.score);
        const ended = due.filter((d) => d.end);
        for (const d of ended) if (d.end === "out") out.add(d.slot);
        if (ended.length) h.update((r) => r.players.forEach((p) => ended.some((d) => d.slot === p.player_slot) && (p.submitted_round = h.room.duel.current_round)));
        if (!arcade) return;
        publishLiveScore(sc.get(1)!);
        for (let k = 2; k <= players; k++) tickerHear({ k: String(k), t: Date.now(), sc: sc.get(k)!, ...(out.has(k) ? { o: 1 as const } : {}) }, Date.now());
      };
      tick();
      setInterval(tick, 100);
      // The game on screen says its own idle score once a second: the scripted one goes straight back over it.
      if (arcade) setInterval(() => publishLiveScore(sc.get(1)!), 4);
    },
    { steps: s.steps.map((x) => ({ ...x, slot: slot(x.who) })), players: s.players, arcade: s.game === "breaker" },
  );

const wanted = (argv.includes("--clips") ? CLIPS : SCENES).filter((s) => !arg("only") || s.name.includes(arg("only")!));
const jobs = wanted.flatMap((s) => (s.clip ? [[s, { w: 390, h: 844, scale: 1 }]] : [[s, { w: 375, h: 667, scale: 2 }], [s, { w: 390, h: 844, scale: 2 }]]) as [Scene, { w: number; h: number; scale: number }][]);
async function run(): Promise<void> {
  for (let job = jobs.shift(); job; job = jobs.shift()) {
    const [s, size] = job;
    const { page, context } = await open(s, size);
    if (!s.clip) {
      await play(page, s);
      await page.waitForFunction((who) => [...document.querySelectorAll("[data-tick]")].some((e) => e.textContent?.includes(who)), s.last!, { timeout: 20_000 });
      await page.waitForTimeout(450);
      await page.screenshot({ path: join(OUT!, `${s.name}-${size.w}x${size.h}.png`) });
    } else {
      const dir = join(OUT!, `frames-${s.name}`);
      mkdirSync(dir, { recursive: true });
      const cdp = await context.newCDPSession(page);
      const shots: { file: string; t: number }[] = [];
      cdp.on("Page.screencastFrame", (f) => {
        const file = `${String(shots.length).padStart(5, "0")}.jpg`;
        writeFileSync(join(dir, file), Buffer.from(f.data, "base64"));
        shots.push({ file, t: f.metadata.timestamp! });
        void cdp.send("Page.screencastFrameAck", { sessionId: f.sessionId });
      });
      await play(page, s);
      await page.waitForTimeout(s.clip[0]);
      await cdp.send("Page.startScreencast", { format: "jpeg", quality: 92 });
      await page.waitForTimeout(s.clip[1] - s.clip[0]);
      await cdp.send("Page.stopScreencast");
      writeFileSync(join(dir, "list.txt"), shots.map((f, i) => `file '${f.file}'\nduration ${Math.max(0.001, (shots[i + 1]?.t ?? f.t + 0.03) - f.t).toFixed(4)}`).join("\n"));
      Bun.spawnSync(["ffmpeg", "-y", "-v", "error", "-f", "concat", "-i", join(dir, "list.txt"), "-vf", "fps=30,format=yuv420p", "-c:v", "libx264", "-crf", "20", "-movflags", "+faststart", join(OUT!, `${s.name}.mp4`)]);
      console.log(`${s.name}: ${shots.length} frames`);
      rmSync(dir, { recursive: true });
    }
    await context.close();
  }
}
await Promise.all(argv.includes("--clips") ? [run()] : [run(), run(), run()]);
await browser.close();
await server.close();
process.exit(0);

/** Double Take's scenes (scripts/shots/attention-looks.ts): played with real taps on a real deal. */
import { paintDiff, type PaintDiff, type PaintSceneId } from "../../../src/lib/duel/doubleTakePainted";
import type { SpotPuzzleData } from "../../../src/lib/duel/types";
import type { Level } from "../../../src/lib/levels/levels";
import type { Scene } from "../attention-looks";
import { dealOf, openLooks, type BoxFigures, type Looks } from "./lib";

type Deal = SpotPuzzleData & { painted: { scene: PaintSceneId; changes: string[] }[] };

/** A deal whose second picture is this scene: the picture a finish is drawn over. */
async function dealWith(level: Level, second: PaintSceneId): Promise<Deal> {
  for (let seed = 1; seed < 60; seed++) {
    const d = (await dealOf("spotdiff", level, seed)) as Deal;
    if (d.painted[1]!.scene === second) return d;
  }
  throw new Error(`no ${level} deal ends on ${second}`);
}
const changes = (d: Deal, i: number): PaintDiff[] => d.painted[i]!.changes.map((id) => paintDiff(d.painted[i]!.scene, id)!);

/** A tap at a world point of a panel (0 above, 1 below). */
const tapAt = async (l: Looks, panel: number, x: number, y: number, run = 60) => {
  await l.page.evaluate(([p, wx, wy]) => {
    const el = document.querySelectorAll<HTMLElement>("[data-dt-paint-panel]")[p!]!;
    const r = el.getBoundingClientRect();
    const s = r.width / 400;
    const y0 = Math.max(-90, Math.min(340 - r.height / s, 130 - r.height / s / 2));
    el.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true, clientX: r.left + wx! * s, clientY: r.top + (wy! - y0) * s }));
  }, [panel, x, y] as const);
  await l.run(run);
};
const findAll = async (l: Looks, list: readonly PaintDiff[]) => {
  for (const [i, d] of list.entries()) await tapAt(l, i % 2, d.x, d.y);
};

const scene = (level: Level, second: PaintSceneId, body: (l: Looks, d: Deal) => Promise<void>): Scene => async ({ size, out, dpr }) => {
  const puzzle = await dealWith(level, second);
  const l = await openLooks({ puzzle, size, agoMs: 0, out, dpr });
  await l.run(700);
  await body(l, puzzle);
  await l.close();
};
const start = (level: Level) => scene(level, "harbour", async (l) => l.shot(`${level}-start`).then(() => undefined));
const mid = (level: Level) => scene(level, "harbour", async (l, d) => {
  await findAll(l, changes(d, 0));
  await l.run(500);
  await tapAt(l, 0, changes(d, 1)[0]!.x, changes(d, 1)[0]!.y, 400);
  await tapAt(l, 0, 150, 134, 260);
  await l.shot(`${level}-mid`);
});

const WIN = { result: "win" } as const;
const LOSS = { result: "loss", cause: "clock" } as const;
const WIN_BOX: BoxFigures = { score: 200, parts: [["Both scenes", 150, 150], ["Speed", 30, 30], ["Accuracy", 20, 20]], line: "All 8 differences found" };
const LOSS_BOX: BoxFigures = { score: 73, parts: [["Differences", 70, 130], ["Early finds", 3, 10]], line: "7 of 8 differences found" };
const ending = (name: string, level: Level, win: boolean, intoMs: number, second: PaintSceneId = "harbour", box = 0): Scene => scene(level, second, async (l, d) => {
  await findAll(l, changes(d, 0));
  await l.run(500);
  await findAll(l, changes(d, 1).slice(0, win ? undefined : level === "easy" ? -1 : -4));
  await l.moment(box ? "box" : "finish", win ? WIN : LOSS, box ? 5_000 : win ? 3_800 : 3_600, intoMs);
  if (box) {
    await l.box(win ? WIN : LOSS, win ? WIN_BOX : LOSS_BOX);
    // The lenses' slide is a CSS animation, off the tool's clock: hold it part way.
    if (box > 1) await l.run(box);
    else
      await l.page.evaluate(() => {
        for (const a of document.querySelector("[data-spot-box]")!.getAnimations({ subtree: true })) {
          a.pause();
          a.currentTime = 400;
        }
      });
  }
  await l.shot(name);
});

export const SCENES: Record<string, Scene> = {
  ...Object.fromEntries((["easy", "normal", "hard", "expert"] as const).flatMap((v) => [[`${v}-start`, start(v)], [`${v}-mid`, mid(v)]])),
  "win-start": ending("win-start", "easy", true, 500),
  "win-peak": ending("win-peak", "easy", true, 2_100),
  "win-settle": ending("win-settle", "easy", true, 3_800),
  "expert-win": ending("expert-win", "expert", true, 2_100),
  "market-win": ending("market-win", "normal", true, 2_100, "market"),
  "camp-win": ending("camp-win", "normal", true, 2_100, "camp"),
  "loss-start": ending("loss-start", "easy", false, 900),
  "loss-peak": ending("loss-peak", "easy", false, 1_750),
  "loss-settle": ending("loss-settle", "easy", false, 3_600),
  "expert-loss": ending("expert-loss", "expert", false, 3_000),
  "market-loss": ending("market-loss", "normal", false, 3_600, "market"),
  "camp-loss": ending("camp-loss", "normal", false, 3_600, "camp"),
  "box-arrive": ending("box-arrive", "easy", true, 0, "harbour", 1),
  "win-box": ending("win-box", "easy", true, 0, "harbour", 1_600),
  "loss-box": ending("loss-box", "easy", false, 0, "harbour", 1_600),
  reveal: async ({ size, out, dpr }) => {
    const d = await dealWith("normal", "harbour");
    const cell = (c: PaintDiff) => Math.floor(c.y / 20) * 20 + Math.floor(c.x / 20);
    const answer = [changes(d, 0).map(cell), changes(d, 1).slice(0, 4).map(cell)].map((t) => t.join(",")).join("|");
    const l = await openLooks({ puzzle: d, size, agoMs: 0, out, dpr, view: "reveal", answer });
    await l.run(700);
    await l.shot("reveal");
    await l.close();
  },
  intro: async ({ size, out, dpr }) => {
    const l = await openLooks({ puzzle: await dealWith("easy", "harbour"), size, agoMs: 0, out, dpr, view: "intro" });
    await l.run(700);
    await l.shot("intro");
    await l.close();
  },
};

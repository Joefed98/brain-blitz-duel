/** The page behind live-curlchamp-screen-check and its compare sheets (live-bench-page.ts): both players of a live Curl Champ throw a match worked out beforehand (live-curlchamp-plans.ts). */
import { CURL_TRAVEL, curlRunOutlook } from "../src/lib/arcade/curling";
import { CURL_VIEW_AIM, curlProject } from "../src/lib/arcade/curling.renderer";
import { PUSH9 } from "../src/lib/arcade/curlingGuide";
import { curlChampLiveGame2, type CurlChampLiveState } from "../src/lib/live/games/curlchamp/game";
import { hallBox } from "../src/lib/live/games/curlchamp/table.renderer";
import { CURL_CHAMP_LIVE_TUNING_V2 as T } from "../src/lib/live/games/curlchamp/tuning";
import { curlChampCamera } from "../src/lib/live/games/curlchamp/view";
import type { FieldPhone } from "../src/lib/live/field/phone";
import { liveBenchPage, type LiveBench, type LiveScene } from "./live-bench-page";
import { plannedHand, stoneOf } from "./live-curlchamp-hand";
import type { PlannedStone } from "./live-curlchamp-plans";

export interface CurlScene extends LiveScene {
  mine: (PlannedStone | null)[];
  theirs: (PlannedStone | null)[];
  /** Ticks before each lets go (300 and 300). */
  think?: number;
  theirThink?: number;
  /** This player's throw that is swept on to its place (the plan leaves every stone to the frost), by its place in `mine`. */
  sweep?: number;
  /** This player's throw that is left till the clock has nearly run out. */
  slow?: number;
}
export interface CurlNote extends LiveBench<CurlScene> {
  /** The tick the turns began after. */
  openAt: number;
  /** What each stone of the match was let go with, oldest first. */
  held: string[];
  /** The throws so far, the tick of the turn, whose it is, and what moves. */
  at: { turns: number; since: number; turn: number; moving: boolean; open: boolean; clearAt: number };
}

await liveBenchPage<CurlChampLiveState, CurlScene>({
  game: curlChampLiveGame2,
  hook: "__curl",
  me(seen, bench, seat) {
    const camera = curlChampCamera(seen, T);
    /** What the finger still has to do: a place in the hall's own px, and how long after the one before, ms. */
    let steps: { kind: "down" | "move" | "up"; x: number; y: number; wait: number }[] = [];
    let next = 0;
    let begun = "";
    let sweeping = false;
    const touch = (kind: "down" | "move" | "up", x: number, y: number) => {
      const node = document.querySelector<HTMLCanvasElement>("[data-curl-live] canvas.puzzle-board");
      const box = node?.getBoundingClientRect();
      if (!node || !box) return;
      const { k, x: left } = hallBox(box);
      node.dispatchEvent(new PointerEvent(`pointer${kind}`, { bubbles: true, cancelable: true, clientX: box.left + left + x * k, clientY: box.top + y * k, pointerId: 1, pointerType: "touch" }));
    };
    return (now) => {
      if (steps.length) {
        if (now < next) return;
        const step = steps.shift()!;
        touch(step.kind, step.x, step.y);
        next = now + (steps[0]?.wait ?? 0);
        return;
      }
      const v = camera.view(now);
      const s = seen.at(seen.time(now), now);
      if (!v || !s || v.count > 0) return;
      const o = s.opener;
      if (!s.openedAt && o.winner === seat && o.first === null && o.tick - o.wonAt > 130) {
        document.querySelector<HTMLButtonElement>(".ccl-pick > button[data-gold]")?.click();
        return;
      }
      const sheet = s.openedAt ? s.play.table.sheet : o.sheets[seat]!;
      const mine = !s.openedAt || s.play.turn === seat;
      if (mine && sheet.phase === CURL_TRAVEL && sheet.active >= 0) {
        const nth = parseInt(begun);
        const want = bench.scene.mine[nth];
        const short = bench.scene.sweep === nth && !!want && curlRunOutlook(sheet).y > want.y + 6;
        if (short !== sweeping) touch((sweeping = short) ? "down" : "up", 195, 500);
        return;
      }
      if (sweeping) {
        sweeping = false;
        touch("up", 195, 500);
      }
      const at = stoneOf(s, seat);
      if (!at) return;
      const key = `${at.n}:${o.retakes}`;
      const to = bench.scene.mine[at.n];
      if (!to || begun === key || at.waited < (bench.scene.slow === at.n ? 560 : (bench.scene.think ?? 300)) - 100) return;
      begun = key;
      const turned = document.querySelector<HTMLButtonElement>(".ccl-turn");
      if (turned && turned.textContent!.startsWith("↶") !== (to.turn === 1)) turned.click();
      const [from, there] = [curlProject(0, 0, CURL_VIEW_AIM), curlProject(to.x, to.y, CURL_VIEW_AIM)];
      const [dx, dy] = [(there.sx - from.sx) / 0.75, (there.sy - from.sy) / 0.75];
      steps = [
        { kind: "down", x: 195, y: 290, wait: 0 },
        ...[0.25, 0.5, 0.75, 1].map((k) => ({ kind: "move" as const, x: 195 + dx * k, y: 290 + dy * k, wait: 60 })),
        { kind: "up", x: 195 + dx, y: 290 + dy, wait: 60 },
        { kind: "down", x: 195, y: 640, wait: 500 },
        ...[0.3, 0.6, 0.85, 1].map((k) => ({ kind: "move" as const, x: 195, y: 640 - PUSH9.call * k, wait: 60 })),
        { kind: "up", x: 195, y: 640 - PUSH9.call, wait: 420 },
      ];
      next = now;
    };
  },
  rival(phone: FieldPhone<CurlChampLiveState>, bench, seat) {
    const hand = plannedHand(phone, seat, () => bench.scene.theirs, bench.scene.theirThink ?? 300);
    return (now) => hand(now);
  },
  note(s, bench) {
    const { play } = s;
    const held = play.table.sheet.held?.join() ?? "";
    const list = ((bench as CurlNote).held ??= []);
    if (play.moving && held && list[play.turns] === undefined) list[play.turns] = held;
    (bench as CurlNote).openAt = s.openedAt;
    (bench as CurlNote).at = { turns: play.turns, since: play.since, turn: play.turn, moving: play.moving, open: s.openedAt > 0, clearAt: play.table.clearAt };
  },
});

/** The page behind live-rally-screen-check and its compare sheets (live-bench-page.ts): the two players of a live Rally, by a script that says who wins each point. */
import { ARCADE_INPUT_DRAG } from "../src/lib/arcade/engine";
import { RALLY_LIVE_W, rallyLiveGame } from "../src/lib/live/games/rally/game";
import { RallyLiveCamera } from "../src/lib/live/games/rally/view";
import { liveBenchPage, type LiveScene } from "./live-bench-page";

export interface RallyScene extends LiveScene {
  /** Who wins each point; after the last, nobody misses. */
  wins: ("me" | "them")[];
  /** Returns before the one who is to lose a point misses. */
  returns?: number;
}

/** The returns this point is to have before it may be lost. */
let enough = 0;
/** Where a player's paddle wants to be: under the ball, or well away from it when this point is to be lost. */
function steer(at: number, v: { x: number; leaving: boolean; returns: readonly [number, number] }, mineToWin: boolean | null, dt: number, wander: number): number {
  const lose = mineToWin === false && v.returns[0] + v.returns[1] >= enough;
  const target = v.leaving ? RALLY_LIVE_W / 2 : lose ? (v.x > RALLY_LIVE_W / 2 ? 45 : RALLY_LIVE_W - 45) : v.x + 26 * Math.sin(wander);
  const reach = (11 * dt * 60) / 1000;
  return Math.round(at + Math.max(-reach, Math.min(reach, target - at)));
}

await liveBenchPage<Parameters<typeof rallyLiveGame.step>[0], RallyScene>({
  game: rallyLiveGame,
  hook: "__rally",
  me(seen, bench) {
    const eyes = new RallyLiveCamera(seen);
    let at = RALLY_LIVE_W / 2;
    let ball = -1;
    return (now, dt) => {
      const v = eyes.view(now);
      if (!v) return;
      if (v.ball !== ball) [ball, enough] = [v.ball, v.returns[0] + v.returns[1] + (bench.scene.returns ?? 1)];
      const winner = bench.scene.wins[bench.points[0] + bench.points[1]];
      const to = steer(at, v, winner ? winner === "me" : null, dt, now / 700);
      const node = document.querySelector<HTMLCanvasElement>("[data-rally-live] canvas");
      const box = node?.getBoundingClientRect();
      if (!node || !box || to === at) return;
      at = to;
      node.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, clientX: box.left + (at / RALLY_LIVE_W) * box.width, clientY: box.bottom - 40, pointerId: 1, pointerType: "touch" }));
    };
  },
  rival(phone, bench) {
    const eyes = new RallyLiveCamera(phone);
    let at = RALLY_LIVE_W / 2;
    return (now, dt) => {
      const v = eyes.view(now);
      if (!v) return;
      const winner = bench.scene.wins[bench.points[0] + bench.points[1]];
      const to = steer(at, v, winner ? winner === "them" : null, dt, now / 900);
      if (to !== at) phone.input(ARCADE_INPUT_DRAG, [phone.seat === 1 ? RALLY_LIVE_W - to : to], now);
      at = to;
    };
  },
});

/** The page behind live-puck-rush-screen-check and its compare sheets (live-bench-page.ts): the two players of a live Puck Rush, by a script that says who scores each goal. */
import { PR_U } from "../src/lib/arcade/puckrush";
import { prAt, prCamera, PR_STICK_AHEAD } from "../src/lib/arcade/puckrushView";
import { PUCK_RUSH_LIVE_INPUT, puckRushLiveGame } from "../src/lib/live/games/puckrush/game";
import { PuckRushLiveCamera } from "../src/lib/live/games/puckrush/view";
import { liveBenchPage, type LiveScene } from "./live-bench-page";
import { Hand, nextScorer } from "./live-puck-rush-hand";

export interface PuckRushScene extends LiveScene {
  /** Who scores each goal; after the last, nobody touches the puck. */
  wins: ("me" | "them")[];
}

await liveBenchPage<Parameters<typeof puckRushLiveGame.step>[0], PuckRushScene>({
  game: puckRushLiveGame,
  hook: "__puck",
  me(seen, bench) {
    const eyes = new PuckRushLiveCamera(seen);
    const hand = new Hand();
    let down = false;
    return (now, dt) => {
      const v = eyes.view(now);
      const node = document.querySelector<HTMLCanvasElement>("[data-puck-live] canvas.puzzle-board");
      const box = node?.getBoundingClientRect();
      if (!v || !node || !box) return;
      const winner = nextScorer(bench.scene.wins, (who) => bench.points[who === "me" ? 0 : 1]);
      const { x, y } = hand.move(v, winner ? winner === "me" : null, dt);
      const p = prAt(prCamera(box.width, box.height, "stick"), x, y - PR_STICK_AHEAD);
      const at = { bubbles: true, clientX: box.left + p.x, clientY: box.top + p.y, pointerId: 1, pointerType: "touch" };
      // A made-up finger can't be captured; a real one is.
      if (!down) (node.closest("[data-fill-slot]") as HTMLElement).setPointerCapture = () => {};
      node.dispatchEvent(new PointerEvent(down ? "pointermove" : "pointerdown", at));
      down = true;
    };
  },
  rival(phone, bench) {
    const eyes = new PuckRushLiveCamera(phone);
    const hand = new Hand();
    return (now, dt) => {
      const v = eyes.view(now);
      if (!v) return;
      const winner = nextScorer(bench.scene.wins, (who) => bench.points[who === "me" ? 0 : 1]);
      const { x, y } = hand.move(v, winner ? winner === "them" : null, dt);
      phone.input(PUCK_RUSH_LIVE_INPUT, [Math.round(x * PR_U), Math.round(y * PR_U), 1], now);
    };
  },
});

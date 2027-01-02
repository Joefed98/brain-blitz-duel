/** The page behind live-puck-rush-screen-check and its compare sheets (live-bench-page.ts): the two players of a live Puck Rush, by a script that says who scores each goal. */
import { PR_U } from "../src/lib/arcade/puckrush";
import { prAt, prCamera, PR_STICK_AHEAD } from "../src/lib/arcade/puckrushView";
import { PUCK_RUSH_LIVE_INPUT, PUCK_RUSH_LIVE_PLAY, PUCK_RUSH_LIVE_REACH, puckRushLiveGame, puckRushLiveReach } from "../src/lib/live/games/puckrush/game";
import { PuckRushLiveCamera, type PuckRushLiveView } from "../src/lib/live/games/puckrush/view";
import { liveBenchPage, type LiveScene } from "./live-bench-page";

export interface PuckRushScene extends LiveScene {
  /** Who scores each goal; after the last, nobody touches the puck. */
  wins: ("me" | "them")[];
}

type Spot = { x: number; y: number };
const S = puckRushLiveReach((await import("../src/lib/live/games/puckrush/tuning")).PUCK_RUSH_LIVE_TUNING);
const [SX, LOW, HIGH] = [S.x / PR_U, S.low / PR_U, S.high / PR_U];
const REACH = PUCK_RUSH_LIVE_REACH / PR_U;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/** One player's thumb: the scorer strikes at the goal, the other taps the puck over and keeps out of the way, and with nothing to win both stand aside. */
class Hand {
  at: Spot = { x: 0, y: -1.35 };
  private through: Spot | null = null;
  move(v: PuckRushLiveView, wins: boolean | null, dt: number): Spot {
    const p = v.puck;
    const vel = { x: v.state.vx / PR_U, y: v.state.vy / PR_U };
    const aside = { x: p.x > 0 ? -0.8 : 0.8, y: -1.5 };
    let to: Spot;
    if (v.state.phase !== PUCK_RUSH_LIVE_PLAY || p.y > -0.02) {
      this.through = null;
      to = wins ? { x: clamp(p.x * 0.4, -0.3, 0.3), y: -1.45 } : aside;
    } else if (wins === null) to = aside;
    else if (vel.y < -0.02) {
      this.through = null;
      to = wins ? { x: clamp(p.x + (vel.x * (-1.45 - p.y)) / vel.y, -0.6, 0.6), y: -1.45 } : aside;
    } else if (this.through) {
      to = this.through;
      if (Math.hypot(this.at.x - to.x, this.at.y - to.y) < 0.02) this.through = null;
    } else {
      // Wind up behind where it will be, then drive through it.
      const q = { x: clamp(p.x + vel.x * 10, -0.9, 0.9), y: clamp(p.y + vel.y * 10, -1.65, 0) };
      const aim = wins ? { x: 0, y: 1.8 } : { x: p.x > 0 ? 0.75 : -0.75, y: 1 };
      const d = Math.hypot(aim.x - q.x, aim.y - q.y);
      const dir = { x: (aim.x - q.x) / d, y: (aim.y - q.y) / d };
      to = { x: clamp(q.x - dir.x * (REACH + 0.18), -SX, SX), y: clamp(q.y - dir.y * (REACH + 0.18), LOW, HIGH) };
      if (Math.hypot(this.at.x - to.x, this.at.y - to.y) < 0.05) this.through = to = { x: clamp(q.x + dir.x * 0.2, -SX, SX), y: clamp(q.y + dir.y * 0.2, LOW, HIGH) };
    }
    const reach = ((wins ? 0.095 : 0.035) * dt * 60) / 1000;
    const far = Math.hypot(to.x - this.at.x, to.y - this.at.y);
    const k = far > reach ? reach / far : 1;
    this.at = { x: this.at.x + (to.x - this.at.x) * k, y: this.at.y + (to.y - this.at.y) * k };
    return this.at;
  }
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
      const winner = bench.scene.wins[bench.points[0] + bench.points[1]];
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
      const winner = bench.scene.wins[bench.points[0] + bench.points[1]];
      const { x, y } = hand.move(v, winner ? winner === "them" : null, dt);
      phone.input(PUCK_RUSH_LIVE_INPUT, [Math.round(x * PR_U), Math.round(y * PR_U), 1], now);
    };
  },
});

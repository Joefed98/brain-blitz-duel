/** Curl Champ's clip player: one finger that sets the target, slides the start, pushes the stone up the ice and brushes ahead of it. */
import { CURL_AIM, CURL_TRAVEL, CU, HOG_NEAR, TEAM_MINE, pushForWeight, type CurlingState } from "../../../src/lib/arcade/curling";
import { curlProject, curlStateView, CURL_VIEW_AIM } from "../../../src/lib/arcade/curling.renderer";
import { CURL_RAIL_Z } from "../../../src/lib/arcade/curlingView";
import { proof } from "../../sports-controls/curling";
import type { ClipPlayer } from "../sports-controls-clip";

/** Each throw: start (cm), target (cm), weight, hook (0 In, 1 Out) and whether it is brushed. */
const THROWS = [
  [40, -60, 0, 296, 0, 1],
  [-60, 70, 20, 318, 1, 0],
  [0, -80, 0, 316, 0, 1],
  [70, 60, 0, 320, 1, 0],
] as const;
const todo: (() => Promise<void> | void)[] = [];
let planned = -1;
let brushing = 0;
const RAIL_Y = HOG_NEAR - CURL_RAIL_Z * 100;

export const player: ClipPlayer = {
  puzzle: (level) => proof.puzzle(level as "normal", proof.seeds(level as "normal")[0]!),
  over: (s: CurlingState) => !!s.over,
  async start() {},
  async play(p, s: CurlingState, box) {
    if (todo.length) return void (await todo.shift()!());
    const k = box.w / 390;
    const at = (x: number, y: number) => [box.x + x * k, box.y + y * k] as const;
    const rest = (n: number) => todo.push(...Array.from({ length: n }, () => () => undefined));
    const drag = (pts: (readonly [number, number])[]) => {
      todo.push(() => p.down(...at(...pts[0]!)));
      for (const q of pts.slice(1)) todo.push(() => p.move(...at(...q)));
      todo.push(() => p.up());
    };
    const line = (x0: number, y0: number, x1: number, y1: number, n: number) => Array.from({ length: n + 1 }, (_, i) => [x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n] as const);
    const t = THROWS[(s.phase === CURL_AIM ? s.thrown : Math.max(0, s.thrown - 1)) % THROWS.length]!;
    if (s.phase === CURL_AIM && planned !== s.thrown) {
      planned = s.thrown;
      const [sx, bx, by, w, turn] = t;
      const was = s.thrown ? THROWS[(s.thrown - 1) % THROWS.length]! : ([0, 0, 0] as const);
      rest(14);
      const a = curlProject(was[1], was[2], CURL_VIEW_AIM);
      const b = curlProject(bx, by, CURL_VIEW_AIM);
      drag(line(a.sx, a.sy, b.sx, b.sy, 18));
      rest(10);
      const r = curlProject(was[0], RAIL_Y, CURL_VIEW_AIM);
      const r1 = curlProject(sx, RAIL_Y, CURL_VIEW_AIM);
      if (sx !== was[0]) drag(line(r.sx, r.sy, r1.sx, r1.sy, 16));
      rest(12);
      // The push: gathering pace, then its last stretch at the weight's own speed, hooking as it leaves.
      const v = pushForWeight(w) / 60;
      const pts: [number, number][] = [[r1.sx, r1.sy]];
      const side = turn === 0 ? 1 : -1;
      for (let i = 0; i < 16; i++) {
        const [x, y] = pts.at(-1)!;
        const go = v * Math.min(1, 0.25 + i * 0.09);
        const ang = side * Math.max(0, i - 10) * 0.16;
        pts.push([x + Math.sin(ang) * go, y - Math.cos(ang) * go]);
      }
      drag(pts);
      return;
    }
    if (s.phase === CURL_TRAVEL && s.active >= 0 && s.team[s.active] === TEAM_MINE && t[5] && s.travelTicks > 100 && s.y[s.active]! / CU > 260) {
      const st = curlProject(s.x[s.active]! / CU, s.y[s.active]! / CU, curlStateView(s));
      const x = st.sx + Math.sin((s.travelTicks / 60) * Math.PI * 2 * 2.6) * 46;
      const y = st.sy - 60;
      if (!brushing) await p.down(...at(x, y));
      else await p.move(...at(x, y));
      brushing = 1;
    } else if (brushing) {
      brushing = 0;
      await p.up();
    }
  },
};

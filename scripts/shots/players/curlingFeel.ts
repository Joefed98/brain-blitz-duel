/** Curl Champ curlRev 9's clip player: one finger that drags the ghost stone, pushes up to the mark, and holds the ice to sweep. */
import { CURL_AIM, CURL_TRAVEL, CU, curlCall, curlGoal, curlRunOutlook, curlThrowOutlook, type CurlingState } from "../../../src/lib/arcade/curling";
import { PUSH9 } from "../../../src/lib/arcade/curlingGuide";
import { proof } from "../../sports-feel/curling";
import type { ClipPlayer } from "../sports-controls-clip";

/** Where each stone is asked to stop (cm) when it is a draw. */
const SPOTS = [[0, 6], [-28, 0], [-24, 24], [26, 16], [-40, 10], [4, 34], [-60, 20]] as const;
const todo: (() => Promise<void> | void)[] = [];
let planned = -1;
let sweeping = false;
let want = 0;
let hit = false;

export const player: ClipPlayer = {
  puzzle: (level) => proof.puzzle(level as "normal", proof.seeds(level as "normal")[0]!),
  over: (s: CurlingState) => !!s.over,
  async play(p, s: CurlingState, box) {
    if (todo.length) return void (await todo.shift()!());
    const k = box.w / 390;
    const at = (x: number, y: number) => [box.x + x * k, box.y + y * k] as const;
    const rest = (n: number) => todo.push(...Array.from({ length: n }, () => () => undefined));
    const drag = (pts: (readonly [number, number])[], hold = 0) => {
      todo.push(() => p.down(...at(...pts[0]!)));
      for (const q of pts.slice(1)) todo.push(() => p.move(...at(...q)));
      rest(hold);
      todo.push(() => p.up());
    };
    const ease = (x0: number, y0: number, x1: number, y1: number, n: number) => Array.from({ length: n + 1 }, (_, i) => {
      const e = (i / n) ** 2 * (3 - (2 * i) / n);
      return [x0 + (x1 - x0) * e, y0 + (y1 - y0) * e] as const;
    });
    if (s.phase === CURL_AIM && planned !== s.thrown && (s.thrown === 0 || s.tick - s.restTick > 84)) {
      planned = s.thrown;
      sweeping = false;
      const goal = curlGoal(s);
      hit = goal.kind === "hit";
      const [x, y] = hit ? [s.x[goal.red]! / CU, s.y[goal.red]! / CU] : (SPOTS.find(([gx, gy]) => {
        const c = curlCall(0, gx, gy, 0);
        const o = curlThrowOutlook(s, 0, c.broomX, 0, c.weight, 0);
        return o.live && o.hit < 0;
      }) ?? SPOTS[0]);
      want = y;
      rest(s.thrown ? 6 : 40);
      // The house is drawn at about 0.55 px a cm across and 0.28 along in the aim, and the ghost goes 0.75 px for each px.
      drag([...ease(120, 330, 120 + (x + 40) * 0.72, 330 + (y - 20) * 0.4, 26), ...ease(120 + (x + 40) * 0.72, 330 + (y - 20) * 0.4, 120 + x * 0.75, 330 + y * 0.42, 16)], 10);
      rest(14);
      const up = PUSH9.call + (hit ? 95 : 0);
      drag([...ease(200, 640, 202, 640 - up * 0.72, 26), ...ease(202, 640 - up * 0.72, 201, 640 - up, 20)], 16);
      return;
    }
    if (s.phase === CURL_TRAVEL && !hit) {
      const short = curlRunOutlook(s).y - want;
      const down = short > (sweeping ? 6 : 14) && s.travelTicks > 24;
      if (down !== sweeping) {
        sweeping = down;
        if (down) await p.down(...at(195, 560));
        else await p.up();
      }
    } else if (sweeping) {
      sweeping = false;
      await p.up();
    }
  },
};

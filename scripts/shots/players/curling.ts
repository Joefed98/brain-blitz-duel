/** Curl Champ's clip player: sets the start and the target, picks the turn and the power, throws, then taps ahead of the stone. */
import { CURL_AIM, CURL_TRAVEL, TEAM_MINE, CU, type CurlingState } from "../../../src/lib/arcade/curling";
import { CURL_INSET_V5, CURL_METER_V5, curlMeterY } from "../../../src/lib/arcade/curling.renderer";
import { proof } from "../../sports-gameplay/curling";
import type { ClipPlayer } from "../sports-controls-clip";

/** Each throw: start (cm), target (cm), weight, turn and how many taps follow it. */
const THROWS = [
  [40, 60, 0, 312, 0, 0],
  [-60, -70, 20, 318, 1, 3],
  [0, 20, 0, 316, 0, 6],
  [70, 40, 0, 320, 1, 0],
] as const;
const todo: (() => Promise<void> | void)[] = [];
let planned = -1;

export const player: ClipPlayer = {
  puzzle: (level) => proof.puzzle(level as "normal", proof.seeds(level as "normal")[0]!),
  over: (s: CurlingState) => !!s.over,
  async start() {},
  async play(p, s: CurlingState, box) {
    if (todo.length) return void (await todo.shift()!());
    const k = box.w / 390;
    const at = (x: number, y: number) => [box.x + x * k, box.y + y * k] as const;
    const rest = (n: number) => todo.push(...Array.from({ length: n }, () => () => undefined));
    const tap = (x: number, y: number) => {
      todo.push(() => p.down(...at(x, y)), () => undefined, () => p.up());
    };
    const t = THROWS[s.thrown % THROWS.length]!;
    if (s.phase === CURL_AIM && planned !== s.thrown) {
      planned = s.thrown;
      const [sx, bx, by, w, turn] = t;
      rest(12);
      const i = CURL_INSET_V5;
      tap(i.x + i.w / 2 + bx * i.scale, i.y + i.h / 2 + by * i.scale);
      rest(8);
      // Slide the start: a sideways drag on the ice.
      const from = 180;
      const by0 = 480;
      const steps = 14;
      todo.push(() => p.down(...at(from, by0)));
      for (let n = 1; n <= steps; n++) todo.push(() => p.move(...at(from + ((sx + Math.sign(sx) * 10) * 1.06 * n) / steps, by0)));
      todo.push(() => p.up());
      rest(8);
      todo.push(async () => void (await p.page.getByRole("button", { name: turn ? /^Out/ : /^In/ }).first().tap()));
      rest(6);
      tap(CURL_METER_V5.x + 11, curlMeterY(w, CURL_METER_V5));
      rest(16);
      todo.push(async () => void (await p.page.getByRole("button", { name: /^Throw/ }).first().tap()));
      return;
    }
    if (s.phase === CURL_TRAVEL && s.active >= 0 && s.team[s.active] === TEAM_MINE && s.travelTicks > 90 && s.y[s.active]! / CU > 250 && t[5] && s.travelTicks % 14 === 0) {
      tap(200, 420);
    }
  },
};

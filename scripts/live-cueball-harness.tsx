/** The page behind live-cueball-screen-check and its compare sheets (live-bench-page.ts): the two players of a live Cue Ball match, each a bot's shots played by hand. */
import { POOL_CUE, POOL_INPUT_SHOT, POOL_W } from "../src/lib/arcade/pool";
import { POOL_PRESENT } from "../src/lib/arcade/poolV6.renderer";
import { poolWrapAngle } from "../src/lib/arcade/poolCue";
import { cueBallBlackOpen, cueBallLiveGame, HAND_NONE, type CueBallLiveState } from "../src/lib/live/games/cueball/game";
import { CUE_BALL_INPUT_LAG } from "../src/lib/live/games/cueball/lag";
import { cueBallCamera, cueBallShow, type CueBallShown } from "../src/lib/live/games/cueball/view";
import { liveBenchPage, type LiveScene } from "./live-bench-page";
import { CUE_SKILLS, CueBallBot } from "./live-cueball-bots";
import { missingShot, pottingShot } from "./live-cueball-potter";

/** One turn: the best shot a good player sees, one tried out first until it pots, a soft one into nothing (a foul), or none at all (the time runs out). */
export type Go = "good" | "pots" | "foul" | "none";
export interface CueScene extends LiveScene {
  /** Each player's turns in order; after the last, the last again. */
  me: Go[];
  them: Go[];
  /** How long a turn is thought over before the cue is drawn back, ms. */
  think?: number;
  /** The lag's pull, 1 to 1000, for each: the better is about 600. */
  lag?: [number, number];
}
/** The rival’s cue as it is now, for its phone to tell. */
var shown: CueBallShown | null = null;
type Press = { k: number; p: number[] };

/** A player's mind: what this turn is, decided once. */
class Mind {
  private readonly bot: CueBallBot;
  private turns = -1;
  private placed = false;
  /** The white has been put down as well as a finger does. */
  put = false;
  private n = -1;
  next: Press | null = null;
  since = 0;
  constructor(seed: number, private readonly seat: number, private readonly goes: readonly Go[], private readonly lag: number | undefined) {
    this.bot = new CueBallBot(seed, seat, { ...CUE_SKILLS.expert, think: 0 });
  }
  /** What to do next on a table that rests and is this player's; null for nothing. */
  look(s: CueBallLiveState, now: number): Press | null {
    if (!s.openedAt) {
      const press = s.opener.tick >= s.opener.since ? this.bot.press(s) : null;
      return press && this.lag ? { k: CUE_BALL_INPUT_LAG, p: [this.lag] } : press;
    }
    const { play } = s;
    if (play.turn !== this.seat || play.moving) return (this.next = null);
    if (play.turns !== this.turns) {
      Object.assign(this, { turns: play.turns, placed: false, put: false, next: null, since: now });
      this.n++;
    }
    const go = this.goes[Math.min(this.n, this.goes.length - 1)] ?? "good";
    if (go === "none") return null;
    if (!this.next || this.placed) {
      const white = play.table.balls[POOL_CUE]!;
      if (!this.put && this.next?.k === 2 && (white.x !== this.next.p[0] || white.y !== this.next.p[1])) return this.next;
      if (!this.next || this.next.k === 2) {
        this.next = this.bot.press(s);
        this.placed = this.next?.k === 2;
        if (go === "pots" && this.next?.k === POOL_INPUT_SHOT && !s.play.table.breaking) this.next = pottingShot(s, this.seat, this.next);
        if (go === "foul" && this.next?.k === POOL_INPUT_SHOT) this.next = missingShot(s, this.seat, this.next);
      }
    }
    return this.next;
  }
}

const fire = (kind: "pointerdown" | "pointermove" | "pointerup", x: number, y: number): void => {
  const node = document.querySelector<HTMLCanvasElement>("[data-cueball-live] canvas.puzzle-board")?.parentElement;
  if (!node) return;
  node.setPointerCapture = () => {};
  node.dispatchEvent(new PointerEvent(kind, { bubbles: true, cancelable: true, clientX: x, clientY: y, pointerId: 1, pointerType: "touch" }));
};
/** A table point on the page, and the page's px for one of the table's. */
const onPage = (x: number, y: number): { x: number; y: number; k: number } | null => {
  const box = document.querySelector("[data-cueball-live] [data-game-arena]")?.getBoundingClientRect();
  if (!box?.width) return null;
  const k = box.width / POOL_W;
  const p = POOL_PRESENT.toView?.(x / 256, y / 256) ?? { x: x / 256, y: y / 256 };
  return { x: box.left + p.x * k, y: box.top + p.y * k, k };
};
const wait = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));
/** Once the page has been drawn again. */
const drawn = () => new Promise<void>((done) => requestAnimationFrame(() => setTimeout(done, 0)));
/** `at(0..1)` over `ms`, as often as the page gets round to it. */
async function sweep(ms: number, at: (part: number) => void): Promise<void> {
  for (const from = Date.now(); ; ) {
    const part = Math.min(1, (Date.now() - from) / ms);
    at(part);
    if (part === 1) return;
    await wait(16);
  }
}
/** How long a shot is thought over, ms: the black for longer, so the words before it have gone. */
const thinks = (s: CueBallLiveState, seat: number, ms = 900): number => ms + (cueBallBlackOpen(s.play.table, seat) ? 2400 : 0);
const aimNow = () => {
  const a = POOL_PRESENT.aimFor?.(undefined as never) ?? null;
  return a && { angle: Math.atan2(a.dy, a.dx), power: a.power };
};

await liveBenchPage<CueBallLiveState, CueScene>({
  game: cueBallLiveGame,
  hook: "__cue",
  me(seen, bench, seat) {
    const eyes = cueBallCamera(seen);
    const mind = new Mind(bench.scene.seed, seat, bench.scene.me, bench.scene.lag?.[0]);
    let busy = false;
    /** What was played and what came of it, for a check that fails to say. */
    const did: string[] = ((window as unknown as { __did: string[] }).__did = []);
    let lagged = -1;
    let shot = -1;
    const table = () => eyes.view(Date.now())?.state ?? null;
    const lag = async (pull: number) => {
      const at = onPage(110 * 256, 560 * 256);
      if (!at) return;
      fire("pointerdown", at.x, at.y);
      await sweep(500, (part) => fire("pointermove", at.x, at.y + (pull / 1000) * 90 * part));
      await wait(200);
      fire("pointermove", at.x, at.y - 2);
      fire("pointerup", at.x, at.y - 2);
    };
    const place = async ([x, y]: number[]) => {
      const white = table()!.play.table.balls[POOL_CUE]!;
      const [a, b] = [onPage(white.x, white.y), onPage(x!, y!)];
      if (!a || !b) return;
      fire("pointerdown", a.x, a.y);
      await sweep(600, (part) => fire("pointermove", a.x + (b.x - a.x) * part, a.y + (b.y - a.y) * part));
      fire("pointerup", b.x, b.y);
      await wait(500);
    };
    const shoot = async ([a, b, c]: number[], until: number) => {
      const view = document.querySelector<HTMLButtonElement>("[data-pool-view]");
      if (POOL_PRESENT.cam.above() && POOL_PRESENT.cam.behindOk && view) {
        view.click();
        await wait(700);
      }
      const want = Math.atan2(b!, a!);
      const white = () => {
        const w = table()!.play.table.balls[POOL_CUE]!;
        return onPage(w.x, w.y)!;
      };
      const mine = () => {
        const s = table();
        return s?.play.turn === seat && !s.play.moving;
      };
      // Turns the aim until it is on the line, as a finger does: quickly, then finely.
      const above = POOL_PRESENT.cam.above();
      const w = white();
      let x = w.x + 110;
      let round = 0;
      const y = above ? w.y : w.y - 90;
      fire("pointerdown", x, y);
      for (let i = 0; i < 400 && mine(); i++) {
        const now = aimNow();
        if (!now) break;
        const off = poolWrapAngle(want - now.angle);
        if (Math.abs(off) < 0.0008) break;
        if (above) {
          round += Math.max(-0.2, Math.min(0.2, off * (Math.abs(off) < 0.05 ? 4 : 1)));
          fire("pointermove", w.x + 110 * Math.cos(round), w.y + 110 * Math.sin(round));
        } else {
          x += Math.max(-24, Math.min(24, off / 0.0035));
          fire("pointermove", x, y);
        }
        await drawn();
      }
      // Held a moment, or a touch that hardly moved is a tap, which points the cue where it was.
      await wait(300);
      const off = () => poolWrapAngle(want - (aimNow()?.angle ?? NaN)).toFixed(4);
      did.push(`aimed ${above ? "from above" : "from behind"}, off by ${off()}`);
      fire("pointerup", above ? w.x + 110 * Math.cos(round) : x, above ? w.y + 110 * Math.sin(round) : y);
      while (Date.now() < until && mine()) await wait(20);
      const p = white();
      const back = above ? { x: -Math.cos(want), y: -Math.sin(want) } : { x: 0, y: 1 };
      const along = (d: number) => [p.x + back.x * d, p.y + back.y * d] as const;
      fire("pointerdown", ...along(16));
      let d = 16;
      for (let i = 0; i < 80 && mine() && (aimNow()?.power ?? 1) < c! / 1000 - 0.006; i++) {
        d += Math.max(0.4, Math.min(9, (c! / 1000 - (aimNow()?.power ?? 0)) * 60));
        fire("pointermove", ...along(d));
        await drawn();
      }
      await wait(450);
      did.push(`drawn back ${(aimNow()?.power ?? 0).toFixed(3)} for ${c! / 1000}, off by ${off()}`);
      fire("pointermove", ...along(8));
      fire("pointermove", ...along(0));
      fire("pointerup", ...along(0));
      await wait(200);
    };
    return (now) => {
      if (busy) return;
      const v = eyes.view(now);
      if (!v || v.count > 0 || !(v.opening || v.mine)) return;
      const press = mind.look(v.state, now);
      if (!press) return;
      const of = press.k === CUE_BALL_INPUT_LAG ? null : v.state.play.turns * 10 + press.k;
      if (of === null ? lagged === v.state.opener.since : of === shot) return;
      if (of === null) lagged = v.state.opener.since;
      else shot = of;
      busy = true;
      void (press.k === CUE_BALL_INPUT_LAG ? lag(press.p[0]!) : press.k === POOL_INPUT_SHOT ? shoot(press.p, mind.since + thinks(v.state, seat, bench.scene.think)) : wait(600).then(() => place(press.p)).then(() => void (mind.put = true)))
        .catch((error) => console.error(String(error)))
        .finally(() => {
          busy = false;
          // A busy machine can lose a touch: one that came to nothing is made again.
          const after = seen.at(Infinity, Date.now());
          if (!after) return;
          did.push(`${after.tick}: ${press.k} ${press.p.join(" ")}, ${after.openedAt ? `turn ${after.play.turns} of ${after.play.turn}${after.play.moving ? ", running" : ""}` : `struck ${after.opener.struck.join()}`}`);
          if (of === null ? !after.opener.struck[seat] && !after.openedAt : after.play.turn === seat && !after.play.moving && Math.floor(of / 10) === after.play.turns && press.k === POOL_INPUT_SHOT) lagged = shot = -1;
        });
    };
  },
  rival(phone, bench, seat) {
    const take = phone.receive.bind(phone);
    phone.receive = (raw, now) => {
      if ((JSON.parse(String(raw)) as { m: string }).m === "err") console.error(`the rival was refused: ${String(raw)}`);
      return take(raw, now);
    };
    const eyes = cueBallCamera(phone);
    const mind = new Mind(bench.scene.seed + 1, seat, bench.scene.them, bench.scene.lag?.[1]);
    let sent = "";
    let angle = -Math.PI / 2;
    return (now) => {
      const v = eyes.view(now);
      shown = null;
      // As on a phone: a shot goes only once the server agrees the turn has begun.
      if (!v || v.count > 0 || !(v.opening || v.mine)) return;
      const press = mind.look(v.state, now);
      const key = `${v.opening ? `l${v.state.opener.since}` : v.state.play.turns}:${press?.k}`;
      if (!v.opening) {
        const { table, turns } = v.state.play;
        const think = thinks(v.state, seat, bench.scene.think);
        const gone = now - mind.since;
        const shot = press?.k === POOL_INPUT_SHOT ? press : null;
        if (shot) angle += poolWrapAngle(Math.atan2(shot.p[1]!, shot.p[0]!) - angle) * 0.03;
        const pull = shot ? Math.min(1, Math.max(0, (gone - think) / 600)) * (shot.p[2]! / 1000) : 0;
        const white = table.balls[POOL_CUE]!;
        const put = table.hand !== HAND_NONE && press?.k === 2 ? Math.min(1, gone / 900) : null;
        shown = { turns, angle, power: pull, back: 14 + pull * 44, tip: { x: 0, y: 0 }, white: put === null ? null : { x: Math.round(white.x + (press!.p[0]! - white.x) * put), y: Math.round(white.y + (press!.p[1]! - white.y) * put) } };
        if (gone < (press?.k === 2 ? 1000 : think + 900)) return;
        if (shot) angle = Math.atan2(shot.p[1]!, shot.p[0]!);
      } else if (v.opening && v.state.opener.tick - v.state.opener.since < 100) return;
      if (!press || key === sent) return;
      sent = key;
      phone.input(press.k, press.p, now);
    };
  },
  shows: (phone) => (shown ? phone.show(cueBallShow(shown), Date.now()) : null),
});

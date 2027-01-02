/** The page behind live-storm-screen-check and its sheets (live-bench-page.ts): two scripted players of The Storm live (live-storm-bot.ts). */
import { STORM_H, STORM_INPUT_TARGET, STORM_START_X, STORM_START_Y, STORM_W } from "../src/lib/arcade/storm";
import type { FieldPhone } from "../src/lib/live/field/phone";
import { STORM_LIVE_DRAG_GAIN } from "../src/lib/live/games/storm/drag";
import { stormLiveGame, type StormLiveState, type StormSeat } from "../src/lib/live/games/storm/game";
import { liveBenchPage, type LiveScene } from "./live-bench-page";
import { intoTheStorm, StormThumb, type StormSkill } from "./live-storm-bot";

interface Player {
  skill: StormSkill;
  /** Goes and stands in lightning sent at it. */
  walksIn?: boolean;
  /** Takes no gold, so nothing sent at it is ever taken off. */
  leaves?: boolean;
  /** Between these ticks it goes where the storm strikes, until it is out. */
  falls?: [number, number][];
}
/** What is happening to this player, for the check and the sheets to wait for. */
export type StormTag = "sent" | "off" | "coming" | "marked" | "strikes" | "struck" | "spared" | "out" | "theyOut" | "last" | "hitThem";
export interface StormScene extends LiveScene {
  me: Player;
  them: Player;
}

function script(seen: FieldPhone<StormLiveState>, player: Player, seed: number, seat: 0 | 1, put: (x: number, y: number, now: number) => void, out?: () => void) {
  const thumb = new StormThumb(seed, player.skill, !player.walksIn, !player.leaves);
  let tick = 0;
  return (now: number): void => {
    const s = seen.frames(now).at(-1);
    if (!s || s.tick <= tick) return;
    tick = s.tick;
    const mine: StormSeat = s.seats[seat];
    if (mine.run.out) out?.();
    if (player.falls?.some(([a, b]) => tick >= a && tick < b)) {
      const into = tick % 4 || mine.run.out ? null : intoTheStorm(mine);
      return into ? put(into.x, into.y, now) : undefined;
    }
    const v = mine.volley;
    if (player.walksIn && v && !v.hit && tick <= v.end) {
      const x = [...v.xs].sort((a, b) => Math.abs(a * 256 - mine.run.px) - Math.abs(b * 256 - mine.run.px))[0]!;
      return put(x, mine.run.py >> 8, now);
    }
    const to = thumb.target(mine);
    if (to) put(to.x, to.y, now);
  };
}

await liveBenchPage<StormLiveState, StormScene>({
  game: stormLiveGame,
  hook: "__storm",
  // A drag, as a person makes it: down in the middle, along by what the target is to move, and up.
  me: (seen, bench, seat) => {
    /** Where the page's own drag has the target: it starts again with each storm this player comes back to. */
    let aim = { x: STORM_START_X, y: STORM_START_Y };
    return script(seen, bench.scene.me, bench.scene.seed * 2 + 1, seat, (x, y, now) => {
      const node = document.querySelector<HTMLCanvasElement>("[data-storm-live] canvas.puzzle-board");
      const box = node?.getBoundingClientRect();
      if (!node || !box) return;
      const send = (type: string, wx: number, wy: number) => node.dispatchEvent(new PointerEvent(type, { bubbles: true, clientX: box.left + (wx / STORM_W) * box.width, clientY: box.top + (wy / STORM_H) * box.height, pointerId: 1, pointerType: "touch" }));
      send("pointerdown", 195, 500);
      send("pointermove", 195 + (x - aim.x) / STORM_LIVE_DRAG_GAIN, 500 + (y - aim.y) / STORM_LIVE_DRAG_GAIN);
      send("pointerup", 195, 500);
      aim = { x, y };
      // The copy of the phone this script looks through plays the same input on, as the page's own does. It sends nothing, so what
      // has settled is dropped here.
      const own = seen as unknown as { mine: { t: number }[]; unsent: number };
      own.mine = own.mine.filter((e) => e.t > seen.settled!.tick);
      own.unsent = own.mine.length;
      seen.input(STORM_INPUT_TARGET, [x, y], now);
    }, () => (aim = { x: STORM_START_X, y: STORM_START_Y }));
  },
  note(s, bench, seat) {
    const was = (bench as { was?: StormLiveState }).was ?? s;
    (bench as { was?: StormLiveState }).was = s;
    // What has settled is a quarter of a second behind what is drawn.
    const see = ((bench as unknown as { see?: Partial<Record<StormTag, number>> }).see ??= {});
    const [me, them, me0, them0] = [s.seats[seat], s.seats[seat ? 0 : 1], was.seats[seat], was.seats[seat ? 0 : 1]];
    const on = (tag: StormTag, yes: boolean) => void (yes && (see[tag] = s.tick));
    on("sent", me.lane.sent > me0.lane.sent);
    on("off", me.lane.answered > me0.lane.answered);
    on("coming", me.lane.waiting.length > 0);
    on("marked", !!me.volley && s.tick < me.volley.go - 26);
    on("strikes", !!me.volley && s.tick >= me.volley.go - 12 && s.tick < me.volley.end);
    on("struck", me.struck > me0.struck);
    on("spared", me.volley?.hit === 2 && me0.volley?.hit !== 2);
    on("hitThem", them.struck > them0.struck);
    on("out", !!me.run.out);
    on("theyOut", !!them.run.out);
    on("last", me.run.ended === 2);
  },
  rival: (phone, bench, seat) => script(phone, bench.scene.them, bench.scene.seed * 2 + 2, seat, (x, y, now) => phone.input(STORM_INPUT_TARGET, [x, y], now)),
});

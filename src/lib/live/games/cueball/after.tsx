/** Cue Ball live after the match (docs/live/next-live, c-22 to c-25): its result, and the whole of it again. */
import { useEffect, useRef } from "react";
import { poolPreviewFor } from "@/lib/arcade/pool";
import type { PoolAim } from "@/lib/arcade/pool.renderer";
import { POOL_PRESENT, poolV6Reset } from "@/lib/arcade/poolV6.renderer";
import { preloadSportsSprites } from "@/lib/arcade/sportsSprites";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { cueBallLiveSounds } from "@/lib/fx/gameSounds";
import type { LiveReplayProps, LiveResultProps } from "../../match/screens";
import { clockWords, LiveReplayShell } from "../kit/Replay";
import { LiveResultPage } from "../kit/Result";
import { pairOf } from "../kit/Stage";
import { useStored } from "../kit/useStored";
import { opened } from "../opener";
import { CueBallAction } from "./action";
import { cueBallDrawn, cueBallRolling } from "./drawn";
import { CUE_BALL_POOL_REV } from "./game";
import { drawLag } from "./marks.renderer";
import { cueBallMatchOf, cueBallWhy, momentWords, type CueBallMatch } from "./match";
import { Story } from "./Story";
import { useCueTable } from "./table";
import "./cueball.css";

export function Result({ puzzle, mine, ...page }: LiveResultProps) {
  const match = useStored(puzzle, mine, cueBallMatchOf);
  const [, rival] = pairOf(page.people, page.mySlot);
  return (
    <LiveResultPage
      {...page}
      type="pool"
      mark="data-cueball-result"
      outcome={
        match && {
          won: match.won,
          why: cueBallWhy(match, rival.name),
          final: match.final,
          scores: match.scores,
          scoreNote: match.black?.potted ? "Balls, position and the black" : "Balls and position",
          story: { title: "Every shot", aside: clockWords(match.end), picture: <Story match={match} width={318} height={74} pad={9} />, keys: ["You above the line", `${rival.name} below`], note: "Big dots are pots, small ones misses, a cross a foul" },
        }
      }
    />
  );
}

/** A replay's cue is drawn back over the last of the wait before each shot, ticks. */
const DRAW_BACK = 50;
/** And a shot is stepped to this long before it is struck. */
const LEAD = 90;

function aimAt({ shots, states }: CueBallMatch, i: number): PoolAim | null {
  const s = states[i]!;
  if (!opened(s) || s.play.moving) return null;
  const shot = shots.find((q) => q.tick > i);
  if (!shot || shot.seat !== s.play.turn) return null;
  const long = Math.hypot(shot.input.a, shot.input.b) || 1;
  const power = (shot.input.c / 1000) * Math.min(1, Math.max(0, 1 - (shot.tick - i) / DRAW_BACK));
  return { dx: shot.input.a / long, dy: shot.input.b / long, power, back: 14 + power * 44, spinX: 0, spinY: 0, preview: poolPreviewFor(CUE_BALL_POOL_REV, s.play.table.level) };
}

function Again({ match, people, mySlot, onClose }: { match: CueBallMatch } & Pick<LiveReplayProps, "people" | "mySlot" | "onClose">) {
  const [me, rival] = pairOf(people, mySlot);
  const { final, won, shots, end, states, seat, black } = match;
  const table = useCueTable(() => cueBallDrawn(states[0]!, seat));
  const aim = useRef<PoolAim | null>(null);
  const tops = useRef<[number, number]>([Infinity, Infinity]);
  const action = useRef<CueBallAction | null>(null);
  action.current ??= new CueBallAction(cueBallLiveSounds());
  useEffect(() => {
    poolV6Reset();
    preloadSportsSprites("pool", ["table"]);
    POOL_PRESENT.aimFor = () => aim.current;
    // In a round the hand on the cue says which way the player looks; here the shot does.
    POOL_PRESENT.facing = () => aim.current && Math.atan2(aim.current.dy, aim.current.dx);
    return () => {
      poolV6Reset();
      POOL_PRESENT.aimFor = POOL_PRESENT.facing = null;
    };
  }, []);
  return (
    <LiveReplayShell
      name={gameDisplayName("pool")}
      sub={won === null ? `A draw with ${rival.name}` : `${won ? "You" : rival.name} won${black?.potted ? " on the black" : ""}, ${final[0]}–${final[1]}`}
      me={me}
      rival={rival}
      end={end}
      starts={shots.map((q) => Math.max(0, q.tick - LEAD))}
      step="shot"
      turnKey="From above"
      mark="data-cueball-replay"
      under={<div className="cbl-again">{table.slot()}</div>}
      moment={(tick) => momentWords(match, tick)}
      story={(tick) => <Story match={match} width={354} height={66} pad={14} now={tick} />}
      draw={(ctx, size, { at, turned, hold, time }) => {
        const i = Math.min(states.length - 1, Math.max(0, Math.floor(at)));
        const live = states[i]!;
        const s = cueBallDrawn(live, seat, { over: i >= states.length - 1 && live.play.table.blackTo !== null });
        const to = states[Math.min(states.length - 1, i + 1)]!.play;
        // At half speed a ball is drawn between two ticks; one that was just put down or racked isn't.
        if (live.play.moving && to.moving)
          s.balls = s.balls.map((b) => {
            const raw = to.table.balls[live.play.table.balls.findIndex((q) => q.x === b.x && q.y === b.y)];
            return !raw || raw.down !== b.down ? b : { ...b, x: Math.round(b.x + (raw.x - b.x) * (at - i)), y: Math.round(b.y + (raw.y - b.y) * (at - i)) };
          });
        aim.current = cueBallRolling(s) ? null : aimAt(match, i);
        const lag = !opened(live);
        // From behind the white for each shot, as its player had it; over the whole table while it rolls, for the lag, and when asked.
        POOL_PRESENT.cam.follow(turned || lag || cueBallRolling(s), time);
        if (!hold) action.current!.frame(live, seat, time, { end: i >= states.length - 1 ? won : undefined });
        const host = table.arena.current?.closest(".rll-replay-court")?.getBoundingClientRect();
        table.paint(s, aim.current, time, host, (on) => {
          if (lag) drawLag(on, live, live, seat, tops.current, null);
        })(ctx, size);
      }}
      onJump={() => {
        action.current!.jump();
        tops.current = [Infinity, Infinity];
      }}
      onClose={onClose}
    />
  );
}
export function Replay({ puzzle, mine, ...rest }: LiveReplayProps) {
  const match = useStored(puzzle, mine, cueBallMatchOf);
  return match ? <Again match={match} {...rest} /> : null;
}

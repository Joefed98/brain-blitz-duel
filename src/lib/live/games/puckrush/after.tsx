/** Puck Rush live after the match (docs/live/next-live): its result, and the whole of it again. */
import { useEffect, useRef, useState } from "react";
import { preloadSportsSprites } from "@/lib/arcade/sportsSprites";
import { PUCKRUSH_LOOK_ART } from "@/lib/arcade/puckrushLook.renderer";
import { PR_U } from "@/lib/arcade/puckrush";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { puckRushLiveSounds } from "@/lib/fx/gameSounds";
import type { LiveReplayProps, LiveResultProps } from "../../match/screens";
import { clockWords, LEAD_TICKS, LiveReplayShell } from "../kit/Replay";
import { LiveResultPage } from "../kit/Result";
import { pairOf } from "../kit/Stage";
import { useStored } from "../kit/useStored";
import { Story } from "../rally/Story";
import { PuckRushAction, type TableMoment } from "./action";
import { PUCK_RUSH_LIVE_PLAY, puckRushLiveTurn } from "./game";
import { momentWords, puckRushMatchOf, puckRushWhy, type PuckRushMatch } from "./match";
import { drawPuckRushLive, replayTable } from "./picture.renderer";

const GOALS = "Every goal of the match over time";

export function Result({ puzzle, mine, ...page }: LiveResultProps) {
  const match = useStored(puzzle, mine, puckRushMatchOf);
  const [, rival] = pairOf(page.people, page.mySlot);
  return (
    <LiveResultPage
      {...page}
      type="puckrush"
      mark="data-puck-result"
      outcome={
        match && {
          won: match.won,
          why: puckRushWhy(match, rival.name),
          final: match.final,
          scores: match.scores,
          scoreNote: match.final[0] * 40 === match.scores[0] && match.final[1] * 40 === match.scores[1] ? "40 for each goal" : "The winner takes the higher score",
          story: { title: "Every goal", aside: clockWords(match.end), picture: <Story match={match} width={318} height={150} pad={6} label={GOALS} />, keys: ["You above the line", `${rival.name} below`] },
        }
      }
    />
  );
}

/** Where a replay is drawn, `at` in ticks: straight between two states, and no news to wait for. */
function momentAt({ states }: PuckRushMatch, at: number, turned: boolean): TableMoment {
  const i = Math.min(states.length - 1, Math.max(0, Math.floor(at)));
  const look = (n: number) => (turned ? puckRushLiveTurn(states[n]!) : states[n]!);
  const [a, b] = [look(i), look(Math.min(states.length - 1, i + 1))];
  const part = Math.min(1, at - i);
  const whole = a.phase === b.phase || b.phase === PUCK_RUSH_LIVE_PLAY ? part : 0;
  const mix = (p: number, q: number, share: number) => (p + (q - p) * share) / PR_U;
  const [[m, n], [o, p]] = [[a.sticks[0], b.sticks[0]], [a.sticks[1], b.sticks[1]]];
  return {
    mine: { x: mix(m.x, n.x, part), y: mix(m.y, n.y, part) }, theirs: { x: -mix(o.x, p.x, part), y: -mix(o.y, p.y, part) },
    puck: { x: mix(a.x, b.x, whole), y: mix(a.y, b.y, whole) }, move: { x: m.m1x, y: m.m1y }, state: a, points: a.goals, away: false,
  };
}

export function Replay({ puzzle, mine, people, mySlot, onClose }: LiveReplayProps) {
  const match = useStored(puzzle, mine, puckRushMatchOf);
  const [me, rival] = pairOf(people, mySlot);
  const [sounds] = useState(puckRushLiveSounds);
  const action = useRef<PuckRushAction | null>(null);
  action.current ??= new PuckRushAction(sounds);
  useEffect(() => {
    preloadSportsSprites("puckrush", PUCKRUSH_LOOK_ART);
    return () => sounds.stop();
  }, [sounds]);
  if (!match) return null;
  const { final, won, points, end } = match;
  return (
    <LiveReplayShell
      name={gameDisplayName("puckrush")}
      sub={`You ${final[0]}–${final[1]} ${rival.name}${won === null ? ", a draw" : ""}`}
      type="puckrush"
      me={me}
      rival={rival}
      end={end}
      starts={points.map((p) => Math.max(0, p.tick - LEAD_TICKS))}
      step="goal"
      mark="data-puck-replay"
      moment={(tick) => momentWords(match, tick, rival.name)}
      story={(tick) => <Story match={match} width={354} height={66} pad={14} now={tick} label={GOALS} />}
      draw={(ctx, size, { at, turned, hold, time }) => {
        const picture = action.current!.frame(momentAt(match, at, turned), time, { hold, paused: hold, flip: turned });
        const { x, size: table } = replayTable(size);
        ctx.clearRect(0, 0, size.width, size.height);
        ctx.save();
        ctx.translate(x, 0);
        drawPuckRushLive(ctx, picture, table, action.current!);
        ctx.restore();
      }}
      onJump={() => action.current!.jump()}
      onClose={onClose}
    />
  );
}

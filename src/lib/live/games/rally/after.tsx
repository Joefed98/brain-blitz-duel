/** Rally live after the match (signed Dec 2026: docs/design/mockups-dec-2026/live-match, 7A and 8): its result, and the whole of it again. */
import { useRef } from "react";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { rallyLiveSounds } from "@/lib/fx/gameSounds";
import type { LiveReplayProps, LiveResultProps } from "../../match/screens";
import { clockWords, LEAD_TICKS, LiveReplayShell } from "../kit/Replay";
import { LiveResultPage } from "../kit/Result";
import { pairOf } from "../kit/Stage";
import { useStored } from "../kit/useStored";
import { RallyLiveAction, type CourtMoment } from "./action";
import { drawRallyLiveCourt } from "./court.renderer";
import { rallyLiveTurn } from "./game";
import { momentWords, rallyMatchOf, rallyWhy, type RallyMatch } from "./match";
import { Story } from "./Story";
import { RALLY_LIVE_TUNING } from "./tuning";

export function Result({ puzzle, mine, ...page }: LiveResultProps) {
  const match = useStored(puzzle, mine, rallyMatchOf);
  const [, rival] = pairOf(page.people, page.mySlot);
  return (
    <LiveResultPage
      {...page}
      type="rally"
      mark="data-rally-result"
      outcome={
        match && {
          won: match.won,
          why: rallyWhy(match, rival.name),
          final: match.final,
          scores: match.scores,
          scoreNote: match.final[0] * 40 === match.scores[0] ? "40 for each point" : "The winner takes the higher score",
          story: { title: "Every point", aside: clockWords(match.end), picture: <Story match={match} width={318} height={150} pad={6} />, keys: ["You above the line", `${rival.name} below`] },
        }
      }
    />
  );
}

/** Where a replay is drawn, `at` in ticks: straight between two states, and no news to wait for. */
function momentAt({ states }: RallyMatch, at: number, turned: boolean): CourtMoment {
  const i = Math.min(states.length - 1, Math.max(0, Math.floor(at)));
  const look = (n: number) => (turned ? rallyLiveTurn(states[n]!) : states[n]!);
  const [a, b] = [look(i), look(Math.min(states.length - 1, i + 1))];
  const share = a.serveAt !== b.serveAt ? 0 : Math.min(1, at - i);
  const mix = (p: number, q: number) => p + (q - p) * share;
  return {
    mine: mix(a.paddle[0], b.paddle[0]), theirs: mix(a.paddle[1], b.paddle[1]), x: mix(a.x, b.x) / 256, y: mix(a.y, b.y) / 256,
    resting: a.serveAt > 0, rest: a.serveAt > 0 ? Math.min(1, Math.max(0, (a.serveAt - at) / RALLY_LIVE_TUNING.serveTicks)) : 0, gone: i >= states.length - 1,
    leaving: a.vy < 0, way: Math.sign(a.vx), returns: a.returns, ball: a.points[0] + a.points[1], points: a.points, away: false,
  };
}

export function Replay({ puzzle, mine, people, mySlot, onClose }: LiveReplayProps) {
  const match = useStored(puzzle, mine, rallyMatchOf);
  const [me, rival] = pairOf(people, mySlot);
  const action = useRef<RallyLiveAction | null>(null);
  action.current ??= new RallyLiveAction(rallyLiveSounds());
  if (!match) return null;
  const { final, won, points, end } = match;
  return (
    <LiveReplayShell
      name={gameDisplayName("rally")}
      sub={`You ${final[0]}–${final[1]} ${rival.name}${won === null ? ", a draw" : ""}`}
      me={me}
      rival={rival}
      end={end}
      starts={points.map((p) => Math.max(0, p.tick - LEAD_TICKS))}
      step="point"
      mark="data-rally-replay"
      moment={(tick) => momentWords(match, tick, rival.name)}
      story={(tick) => <Story match={match} width={354} height={66} pad={14} now={tick} />}
      draw={(ctx, size, { at, turned, hold, still, time }) => {
        const court = action.current!.frame(momentAt(match, at, turned), time, { still, hold });
        drawRallyLiveCourt(ctx, { ...court, floor: [court.points[0], court.points[1]] }, size);
      }}
      onJump={() => action.current!.jump()}
      onClose={onClose}
    />
  );
}

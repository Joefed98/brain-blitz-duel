/** The Storm live after the match: its result, and the whole of it again, from either arena. */
import { useMemo, useRef } from "react";
import { STORM_H, STORM_W } from "@/lib/arcade/storm";
import { STORM_BG } from "@/lib/arcade/storm.renderer";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { stormLiveSounds } from "@/lib/fx/gameSounds";
import type { LiveReplayProps, LiveResultProps } from "../../match/screens";
import { LEAD_TICKS, LiveReplayShell } from "../kit/Replay";
import { LiveResultPage } from "../kit/Result";
import { pairOf } from "../kit/Stage";
import { useStored } from "../kit/useStored";
import { StormLiveAction } from "./action";
import { drawStormLiveArena, goesOn, THEM, YOU } from "./arena.renderer";
import { keyMoments, momentWords, sentBy, stormMatchOf, stormWhy } from "./match";
import { Story } from "./Story";
import { between } from "./view";
import "./storm.css";

export function Result({ puzzle, mine, ...page }: LiveResultProps) {
  const match = useStored(puzzle, mine, stormMatchOf);
  const [, rival] = pairOf(page.people, page.mySlot);
  return (
    <LiveResultPage
      {...page}
      type="storm"
      mark="data-storm-result"
      outcome={
        match && {
          won: match.won,
          why: stormWhy(match, rival.name),
          final: match.final,
          scores: match.scores,
          scoreNote: match.final[0] === match.scores[0] ? "The Storm’s own points" : "The winner takes the higher score",
          story: { title: "The three storms", aside: "1:30", picture: <Story match={match} width={318} height={104} pad={4} />, keys: [`You sent ${sentBy(match.marks, true)}`, `${rival.name} sent ${sentBy(match.marks, false)}`] },
        }
      }
    />
  );
}

export function Replay({ puzzle, mine, people, mySlot, onClose }: LiveReplayProps) {
  const match = useStored(puzzle, mine, stormMatchOf);
  const [me, rival] = pairOf(people, mySlot);
  const action = useRef<StormLiveAction | null>(null);
  action.current ??= new StormLiveAction(stormLiveSounds());
  const moments = useMemo(() => (match ? keyMoments(match) : []), [match]);
  if (!match) return null;
  const { final, won, states, end } = match;
  return (
    <LiveReplayShell
      name={gameDisplayName("storm")}
      sub={`You ${final[0]}–${final[1]} ${rival.name}${won === null ? ", a draw" : ""}`}
      me={me}
      rival={rival}
      end={end}
      starts={moments.map((m) => Math.max(0, m.tick - LEAD_TICKS))}
      step="moment"
      mark="data-storm-replay"
      moment={(tick) => momentWords(match, tick, rival.name)}
      story={(tick) => <Story match={match} width={354} height={66} pad={14} now={tick} />}
      draw={(ctx, size, { at, turned, hold, still, time }) => {
        const i = Math.min(states.length - 1, Math.max(0, Math.floor(at)));
        const [a, b] = [states[i]!, states[Math.min(states.length - 1, i + 1)]!];
        const [one, two] = [0, 1].map((seat) => between(a.seats[seat]!, b.seats[seat]!, at - i));
        const frame = action.current!.frame({ mine: turned ? two! : one!, theirs: turned ? one! : two!, tick: a.tick }, time, { still, running: !hold, watches: false, rival: turned ? "you" : rival.name });
        // The arena keeps its own shape here, in the middle of whatever room there is.
        const k = Math.min(size.width / STORM_W, size.height / STORM_H);
        const box = { width: STORM_W * k, height: STORM_H * k };
        ctx.fillStyle = STORM_BG;
        ctx.fillRect(0, 0, size.width, size.height);
        ctx.save();
        ctx.translate((size.width - box.width) / 2, 0);
        drawStormLiveArena(ctx, { ...frame, run: goesOn(frame.run, a.tick) }, box, turned ? [THEM, YOU] : [YOU, THEM]);
        ctx.restore();
      }}
      onJump={() => action.current!.jump()}
      onClose={onClose}
    />
  );
}

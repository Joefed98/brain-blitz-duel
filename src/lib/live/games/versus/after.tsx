/** A live match for two after it: its result and the whole of it again, on the kit's screens (../kit). */
import { useMemo, type ComponentType } from "react";
import { gameDisplayName } from "@/lib/duel/gameNames";
import type { LiveReplayProps, LiveResultProps } from "../../match/screens";
import { clockWords, LEAD_TICKS, LiveReplayShell, type ReplayMoment } from "../kit/Replay";
import { LiveResultPage } from "../kit/Result";
import { pairOf } from "../kit/Stage";
import { useStored } from "../kit/useStored";
import { Course } from "./Course";
import { lookAt, momentAt, versusMatchOf, versusWhy } from "./match";
import { sayScore, type VersusSpec } from "./spec";
import "./versus.css";

export function versusAfter<S extends { tick: number }>(spec: VersusSpec<S>): { Result: ComponentType<LiveResultProps>; Replay: ComponentType<LiveReplayProps> } {
  function Result({ puzzle, mine, ...rest }: LiveResultProps) {
    const [, rival] = pairOf(rest.people, rest.mySlot);
    const match = useStored(puzzle, mine, (seed, live, record) => versusMatchOf(spec, seed, live, record, rival.name));
    const picture = match && (
      <>
        <Course match={match} seconds={spec.seconds} width={318} height={96} pad={6} />
        <dl className="vs-stats">
          {spec.stats(match).map((s) => (
            <div key={s.label}>
              <dd>{s.mine}</dd>
              <dt>{s.label}</dt>
              <dd>{s.theirs}</dd>
            </div>
          ))}
        </dl>
      </>
    );
    return (
      <LiveResultPage
        {...rest} type={spec.type} mark="data-versus-result"
        outcome={match && { won: match.won, why: versusWhy(spec, match, rival.name), final: [spec.shown(match.final[0]), spec.shown(match.final[1])], scores: match.scores, scoreNote: spec.scoreNote, story: { title: "The match", aside: clockWords(match.end), picture } }}
      />
    );
  }

  function Replay({ puzzle, mine, people, mySlot, onClose }: LiveReplayProps) {
    const [me, rival] = pairOf(people, mySlot);
    const match = useStored(puzzle, mine, (seed, live, record) => versusMatchOf(spec, seed, live, record, rival.name));
    const tables = useMemo(() => ({ mine: spec.table(rival.name, true), theirs: spec.table("You", false) }), [rival.name]);
    if (!match) return null;
    const { final, won, moments, end } = match;
    const draw = (ctx: CanvasRenderingContext2D, size: { width: number; height: number }, { at, turned, still, time }: ReplayMoment) => {
      const table = turned ? tables.theirs : tables.mine;
      table.see(lookAt(spec, match, at, { turned, still, as: "replay" }), time);
      table.draw(ctx, size);
    };
    return (
      <LiveReplayShell
        name={gameDisplayName(spec.type)} sub={`You ${sayScore(spec, final[0])}–${sayScore(spec, final[1])} ${rival.name}${won === null ? ", a draw" : ""}`} me={me} rival={rival} end={end}
        starts={moments.filter((m) => m.stop).map((m) => Math.max(0, m.tick - LEAD_TICKS))} step="moment" moment={(tick) => momentAt(match, tick)}
        story={(tick) => <Course match={match} seconds={spec.seconds} width={354} height={54} pad={14} now={tick} />}
        turns={spec.turns ?? true} draw={draw} onJump={() => void (tables.mine.forget(), tables.theirs.forget())} mark="data-versus-replay" onClose={onClose}
      />
    );
  }
  return { Result, Replay };
}

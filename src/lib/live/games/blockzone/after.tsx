/** Live Blockzone after the match (December 2026 pictures 7A, 8-3): its result, and the whole of it again with both wells in view. */
import { useRef, useState } from "react";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { attackSounds } from "@/lib/fx/gameSounds";
import { FitName } from "@/design/identity/NameFit";
import type { LiveReplayProps, LiveResultProps } from "../../match/screens";
import { ATTACK_INKS } from "../kit/attackLook.renderer";
import { AttackWatch } from "../kit/attackWatch";
import { Disc } from "../kit/Header";
import { LEAD_TICKS, LiveReplayShell, type LiveReplayShellProps } from "../kit/Replay";
import { LiveResultPage } from "../kit/Result";
import { pairOf } from "../kit/Stage";
import { useStored } from "../kit/useStored";
import { RowsSent } from "./RowsSent";
import { sentBy, tradeMatchOf, tradeMoment, tradeWhy } from "./tradeMatch";
import { drawPair, drawWell } from "./wells.renderer";
import "./blockzoneLive.css";

export function Result({ puzzle, mine, ...page }: LiveResultProps) {
  const match = useStored(puzzle, mine, tradeMatchOf);
  const [, rival] = pairOf(page.people, page.mySlot);
  return (
    <LiveResultPage
      {...page}
      type="blockfall"
      mark="data-blockzone-result"
      outcome={
        match && {
          won: match.won,
          why: tradeWhy(match, rival.name),
          final: match.final,
          scores: match.scores,
          scoreNote: match.final[0] === match.scores[0] && match.final[1] === match.scores[1] ? "Blockzone’s own points" : "The winner takes the higher score",
          story: { title: "Rows sent", aside: `${sentBy(match, true)} and ${sentBy(match, false)}`, picture: <RowsSent match={match} width={318} height={150} pad={6} />, keys: ["You above the line", `${rival.name} below`] },
        }
      }
    />
  );
}

/** The names over the two wells. */
const NAMES = 44;
/** A well's shape, its next pieces above it. */
const SHAPE = 2.1;

export function Replay({ puzzle, mine, people, mySlot, onClose }: LiveReplayProps) {
  const match = useStored(puzzle, mine, tradeMatchOf);
  const [me, rival] = pairOf(people, mySlot);
  const [one, setOne] = useState<0 | 1 | null>(null);
  const watch = useRef<[AttackWatch, AttackWatch] | null>(null);
  watch.current ??= [new AttackWatch(attackSounds()), new AttackWatch()];
  if (!match) return null;
  const { final, won, events, end } = match;
  const draw: LiveReplayShellProps["draw"] = (ctx, { width, height }, { at, still, time }) => {
    const state = match.states[Math.min(match.states.length - 1, Math.floor(at))]!;
    const moments = [watch.current![0].frame(state.seats[0].lane, time), watch.current![1].frame(state.seats[1].lane, time)] as const;
    const full = state.seats.map((p) => p.well.ended === 2) as [boolean, boolean];
    if (one !== null) {
      ctx.fillStyle = "#070A24";
      ctx.fillRect(0, 0, width, height);
      ctx.save();
      ctx.translate(0, NAMES);
      const inks = one ? ([ATTACK_INKS.them, ATTACK_INKS.you] as const) : ([ATTACK_INKS.you, ATTACK_INKS.them] as const);
      drawWell(ctx, state.seats[one], width, height - NAMES, { moments: moments[one], now: time, tick: at, still, dim: full[one], inks });
      ctx.restore();
      return;
    }
    const wide = width / 2;
    const high = Math.min(height - NAMES, Math.round(wide * SHAPE));
    drawPair(ctx, state.seats, width, height, { wells: [wide, high], top: NAMES + Math.max(0, Math.round((height - NAMES - high) / 2)), left: [0, wide] }, { moments, now: time, tick: at, still, dim: full, inks: [ATTACK_INKS.you, ATTACK_INKS.them] });
  };
  const who = ([me, rival] as const).map((p, i) => ({ p, i: i as 0 | 1, name: i ? rival.name : "You" }));
  return (
    <LiveReplayShell
      name={gameDisplayName("blockfall")}
      sub={`You ${final[0]}–${final[1]} ${rival.name}${won === null ? ", a draw" : ""}`}
      me={me}
      rival={rival}
      end={end}
      starts={[...new Set(events.map((e) => Math.max(0, e.tick - LEAD_TICKS / 2)))]}
      step="attack"
      mark="data-blockzone-replay"
      moment={(tick) => tradeMoment(match, tick, rival.name)}
      story={(tick) => <RowsSent match={match} width={354} height={66} pad={14} now={tick} />}
      draw={draw}
      onJump={() => watch.current!.forEach((w) => w.jump())}
      turns={false}
      other={{ label: one === null ? "One well" : "Both wells", on: one !== null, onPress: () => setOne(one === null ? 0 : null) }}
      over={<Wells who={who} one={one} onPick={setOne} />}
      onClose={onClose}
    />
  );
}

function Wells({ who, one, onPick }: { who: { p: Parameters<typeof Disc>[0]["who"]; i: 0 | 1; name: string }[]; one: 0 | 1 | null; onPick(one: 0 | 1 | null): void }) {
  return (
    <div className="bzl-pair" data-one={one ?? undefined}>
      {who
        .filter(({ i }) => one === null || one === i)
        .map(({ p, i, name }) => (
          <button key={i} type="button" data-side={i ? "them" : "me"} aria-label={one === null ? `${i ? `${name}’s well` : "Your well"}, full size` : "Both wells"} onClick={() => onPick(one === null ? i : null)}>
            <span>
              <Disc who={p} size={28} ink={i ? "var(--jz-live-them)" : "var(--jz-live-you)"} />
              <FitName text={name} />
            </span>
          </button>
        ))}
    </div>
  );
}

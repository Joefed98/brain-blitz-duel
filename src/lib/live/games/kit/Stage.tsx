/**
 * A live match's screen around its table: the header in the room's place for one, and over the table the wait for the rival, the
 * 3-2-1, a restart, the word of the moment, and this phone's own lost line. The game gives the table as `children` and says where
 * things stand (hud.ts). The same for every live game, so a player learns it once.
 */
import { useContext, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { LostPanel } from "@/components/duel/ConnectionLost";
import { useRichMoments } from "@/components/fx/useMomentEnter";
import { CountdownCharge } from "@/components/moments/CountdownCharge";
import { useLiveCount } from "@/components/moments/useLiveCount";
import { Button, Icon } from "@/design/components";
import { arcadeCanvasRatio } from "@/lib/fx/lowEnd";
import { FIELD_WAIT_MS } from "../../field/protocol";
import type { LivePerson } from "../../match/people";
import { RankedRoom } from "../../match/rankedRoom";
import type { LiveScreenProps } from "../../match/screens";
import { Disc, Ring } from "./Header";
import type { StageHud } from "./hud";
import "./live.css";

export interface LiveStageProps extends Pick<LiveScreenProps, "seat" | "state" | "head" | "final"> {
  hud: StageHud;
  rival: LivePerson;
  header: ReactNode;
  /** The game's own marks on the outside, for its checks. */
  marks?: Record<`data-${string}`, string | undefined>;
  /** The table, and anything of the game's own over it. */
  children: ReactNode;
}

const plural = (n: number): string => `${n} ${n === 1 ? "second" : "seconds"}`;

export function LiveStage({ seat, state, head, final, hud, rival, header, marks, children }: LiveStageProps) {
  const { mode } = hud;
  const rich = useRichMoments();
  const ranked = useContext(RankedRoom) !== null;
  useLiveCount(mode === "count" ? hud.count : 0, final);
  return (
    <div className="rll" data-live-stage={mode} {...marks} data-line={state}>
      {head ? createPortal(header, head) : null}
      <div className="rll-court">
        {children}
        {mode === "wait" ? (
          <>
            <div className="rll-seat" data-side="them" data-counting={hud.waitLeft !== null ? "" : undefined} role="status">
              {hud.waitLeft === null ? (
                <Disc who={rival} size={84} ink="var(--jz-live-them)" dim />
              ) : (
                <Ring size={102} width={5} share={(hud.waitLeft * 1000) / FIELD_WAIT_MS} ink="var(--jz-live-them)">
                  <Disc who={rival} size={84} ink="var(--jz-white)" />
                </Ring>
              )}
              <h2>{hud.missed ? `${rival.name} didn’t connect` : hud.waitLeft === null ? `${rival.name} is connecting` : `${rival.name} has ${plural(hud.waitLeft)}`}</h2>
              {hud.waitLeft === null ? null : <p>{ranked ? "If they don’t make it, this game is yours." : "If they don’t make it, nobody scores this round."}</p>}
            </div>
            <div className="rll-seat" data-side="me">
              <h2>{hud.seated ? "You’re in" : "Connecting you"}</h2>
            </div>
          </>
        ) : null}
        {mode === "count" ? (
          <div className="rll-count" role="status">
            <CountdownCharge secondsLeft={Math.min(3, hud.count)} rich={rich} final={final} />
          </div>
        ) : null}
        {mode === "resume" ? (
          <div className="rll-count" data-resume="" role="status">
            <b>{hud.count}</b>
            <h2>Carrying on</h2>
            <p>We lost the match for a moment. Both of you pick up where it was.</p>
          </div>
        ) : null}
        {hud.word ? (
          <div className="rll-word" data-tone={hud.word.tone} role="status">
            <b>
              {hud.word.icon ? <Icon name={hud.word.icon} size={20} /> : null}
              {hud.word.text}
            </b>
            {hud.word.small ? <small>{hud.word.small}</small> : null}
          </div>
        ) : null}
      </div>
      {mode === "lost" ? <LostPanel note={hud.lostLeft > 0 ? `The match is still going. You have ${plural(hud.lostLeft)} to get back.` : "Your ten seconds are up. We’ll show how it ended when you’re back."} onTry={seat.line.retry} /> : null}
      {mode === "elsewhere" ? (
        <LostPanel label="Another screen" icon="external" title="You’re playing on another screen" note="The match goes on there.">
          <Button variant="gold" size={58} block onClick={seat.line.again}>
            Play here instead
          </Button>
        </LostPanel>
      ) : null}
    </div>
  );
}

/** This player and the other, from the room's people. */
export function pairOf(people: readonly LivePerson[], mySlot: number): [LivePerson, LivePerson] {
  const me = people.find((p) => p.slot === mySlot) ?? people[0]!;
  return [me, people.find((p) => p !== me) ?? me];
}

/** The canvas at its box's size and the phone's ratio, ready to draw in CSS px. */
export function sized(node: HTMLCanvasElement | null, wrap: HTMLElement | null): { width: number; height: number } | null {
  const box = wrap?.getBoundingClientRect();
  const ctx = node?.getContext("2d");
  if (!node || !ctx || !box || box.width < 1 || box.height < 1) return null;
  const ratio = arcadeCanvasRatio();
  const [width, height] = [Math.round(box.width), Math.round(box.height)];
  const [w, h] = [Math.round(width * ratio), Math.round(height * ratio)];
  if (node.width !== w || node.height !== h) {
    node.width = w;
    node.height = h;
  }
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  return { width, height };
}

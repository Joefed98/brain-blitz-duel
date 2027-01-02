/** A party round on the phone once it is over: your place, and what your score is made of. The TV has the room's. */
import { useLayoutEffect, useState } from "react";
import { FitName } from "@/design/identity/NameFit";
import type { CrowdExtra } from "@/lib/live/crowd/settle.server";
import type { LiveReplayProps, LiveResultProps } from "@/lib/live/match/screens";
import type { PartyExtra } from "@/lib/party/app.server";
import { colourOf, inkOf, markOf } from "@/lib/party/look";
import { nth } from "@/lib/party/pad";
import { PartyPortrait } from "./PartyPortrait";
import "./party.css";

const WHY = {
  held: ["We’re checking this one", "Nobody scores this round for now. Your totals stay as they were."],
  never: ["Nobody else made it in", "Nobody scores this round. Your totals stay as they were."],
  void: ["That one stopped early", "Nobody scores this round. Your totals stay as they were."],
  none: ["You weren’t in this one", "You’re in the next round. Your total stays as it was."],
} as const;

export function Result({ mine, ending, people, mySlot, label, secondsLeft, next }: LiveResultProps) {
  const me = people.find((p) => p.slot === mySlot) ?? people[0];
  const colour = colourOf(me?.colour);
  const extra = mine?.extra as { crowd?: CrowdExtra; party?: PartyExtra } | null | undefined;
  const place = extra?.crowd?.place;
  const parts = extra?.party?.parts ?? [];
  const score = parts.reduce((sum, p) => sum + p.points, 0);
  const [title, why] = place ? [place === 1 ? "You win!" : `You came ${nth(place)}`, ""] : WHY[ending === "stored" || !ending ? "none" : ending];
  // The bars fill once, and are drawn full from the start where nothing moves.
  const [full, setFull] = useState(false);
  useLayoutEffect(() => {
    const id = requestAnimationFrame(() => setFull(true));
    return () => cancelAnimationFrame(id);
  }, []);
  return (
    <div className="party-pad party-after" style={{ "--pc": inkOf(colour) } as React.CSSProperties} data-party-result={place ?? ending ?? "none"}>
      <p className="party-status">{label}</p>
      {me ? <PartyPortrait colour={colour} mark={markOf(colour)} /> : null}
      <FitName text={title} className="party-head" />
      {why ? <p className="party-sub">{why}</p> : null}
      {place ? (
        <>
          <p className="party-score">
            <b data-round-points="me">{score}</b> points
          </p>
          <ul className="party-parts" data-full={full ? "" : undefined}>
            {parts.map((p) => (
              <li key={p.name}>
                <span>{p.name}</span>
                <span className="party-bar"><i style={{ transform: `scaleX(${full ? p.points / p.most : 0})` }} /></span>
                <b>{p.points}</b>
              </li>
            ))}
          </ul>
        </>
      ) : null}
      <p className="party-next" role="timer">
        {secondsLeft > 0 ? `${next} in ${secondsLeft} s` : next}
      </p>
    </div>
  );
}
/** The TV showed it, and the field is nowhere else: a phone has no replay of its own. */
export function Replay(_props: LiveReplayProps) {
  return null;
}

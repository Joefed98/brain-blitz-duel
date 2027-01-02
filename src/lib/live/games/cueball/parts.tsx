/** Cue Ball live's own pieces round the table: the header's two rows of balls, the shot clock round a face, the words on the rail, and the red edge. */
import { useEffect, useRef, useState } from "react";
import { FitName } from "@/design/identity/NameFit";
import { POOL_BLACK } from "@/lib/arcade/pool";
import { poolBallColour } from "@/lib/arcade/pool.renderer";
import type { LivePerson } from "../../match/people";
import { Disc, LiveHeader, Ring } from "../kit/Header";
import type { Foot, Hud } from "./hud";
import { ROW_INKS } from "./marks.renderer";

const YOU = "var(--jz-live-you)";
const THEM = "var(--jz-live-them)";

function Ball({ id }: { id: number }) {
  const stripe = id > POOL_BLACK;
  return (
    <svg viewBox="0 0 16 16" data-id={id}>
      <circle cx={8} cy={8} r={7.4} fill={id === POOL_BLACK ? ROW_INKS.black : stripe ? ROW_INKS.cream : poolBallColour(id)} />
      {stripe ? <path d="M1.1 5.2A7.4 7.4 0 0 1 14.9 5.2L14.9 10.8A7.4 7.4 0 0 1 1.1 10.8Z" fill={poolBallColour(id)} /> : null}
      {id === POOL_BLACK ? <circle cx={8} cy={8} r={2.7} fill={ROW_INKS.cream} /> : <circle cx={5.8} cy={4.8} r={1.5} fill={ROW_INKS.shine} opacity={0.75} />}
    </svg>
  );
}
/** What a player has left to pot. Once theirs are down the black alone is lit. */
function Row({ up, black, who }: { up: readonly number[]; black: boolean; who: string }) {
  const left = up.filter((id) => id !== POOL_BLACK).length;
  return (
    <span className="cbl-row" data-black={black ? "" : undefined} role="img" aria-label={black ? `${who} on the black` : `${who} ${left} ${left === 1 ? "ball" : "balls"} and the black on the table`}>
      {up.map((id) => <Ball key={id} id={id} />)}
    </span>
  );
}

export function CueHeader({ hud, me, rival, onHelp }: { hud: Hud; me: LivePerson; rival: LivePerson; onHelp?: (() => void) | undefined }) {
  const face = (who: LivePerson, of: "me" | "them") => {
    if (hud.turn !== of || hud.shot === null) return null;
    return (
      <Ring size={40} width={4} share={hud.shot} ink={hud.hot ? "var(--jz-live-last)" : of === "me" ? YOU : THEM}>
        <Disc who={who} size={30} ink="transparent" />
      </Ring>
    );
  };
  return (
    <div className="cbl-head" data-turn={hud.turn ?? undefined} data-shot={hud.shot === null ? undefined : hud.hot ? "hot" : "on"} style={{ flex: "none" }}>
      <LiveHeader
        type="pool"
        me={me}
        rival={rival}
        points={[0, 0]}
        scores={false}
        faces={[face(me, "me"), face(rival, "them")]}
        under={[<Row key="me" up={hud.up[0]} black={hud.black[0]} who="You:" />, <Row key="them" up={hud.up[1]} black={hud.black[1]} who={`${rival.name}:`} />]}
        clock={<b className="cbl-clock" data-last={hud.last ? "" : undefined} role="timer" aria-label={`${hud.clock} on the clock`}>{hud.clock}</b>}
        waiting={hud.mode === "wait"}
        quiet={hud.quiet}
        flash={null}
        onHelp={onHelp}
      />
    </div>
  );
}

export function RailWords({ foot, rival }: { foot: Foot; rival: LivePerson }) {
  return (
    <div className="cbl-words" data-tone={foot.tone} role="status">
      {foot.face ? <Disc who={rival} size={38} ink={THEM} /> : null}
      <span>
        <FitName text={foot.title} className="cbl-title" />
        <small>{foot.small}</small>
      </span>
    </div>
  );
}

/** The last seconds to shoot, running back along the table's own edge. */
export function RedEdge({ share }: { share: number }) {
  const node = useRef<SVGSVGElement | null>(null);
  const [{ w, h }, setBox] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const el = node.current;
    if (!el) return;
    const fit = () => setBox({ w: el.clientWidth, h: el.clientHeight });
    fit();
    const seen = new ResizeObserver(fit);
    seen.observe(el);
    return () => seen.disconnect();
  }, []);
  const [a, b] = [w - 3, h - 3];
  const d = w ? `M${w / 2} 3H${a}V${b}H3V3H${w / 2}` : "";
  return (
    <svg ref={node} className="cbl-edge" aria-hidden="true">
      {d ? (
        <>
          <path d={d} pathLength={1} strokeDasharray={`${share} 1`} data-glow="" />
          <path d={d} pathLength={1} strokeDasharray={`${share} 1`} />
        </>
      ) : null}
    </svg>
  );
}

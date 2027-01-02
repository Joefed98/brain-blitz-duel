import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";

import { FitText } from "@/components/app/FitText";
import { PlayerBadge } from "@/components/duel/PlayerBadge";
import { Icon } from "@/design/components";
import { PLAYER_COLOURS } from "@/lib/duel/playerLook";
import { LANE_COUNT_MS, LANE_COUNT_STEPS, LANE_GUIDES, laneDotAt, laneLandShare, laneOrder, type Lane } from "@/lib/duel/raceLanes";
import { roundMaxFor } from "@/lib/duel/roundMax";
import { prefersReducedMotion } from "@/lib/motion";
import { playCueSlot } from "@/lib/sound";

import type { RacePlayer } from "./RaceLanes";
import "./headToHead.css";

/** Who is in front once both are up, never by how much. */
export function headToHeadLine(me: Lane | null, them: Lane | null): string {
  if (!me || !them) return "";
  if (them.score === null) return `Waiting for ${them.name}`;
  if (me.score === null) return "Waiting for your score";
  if (me.score === them.score) return "All square";
  return me.score > them.score ? "You’re ahead" : `${them.name} is ahead`;
}

/**
 * The reveal's "who's ahead" for a room of two (Joe, 30 Dec 2026), in place of the snake: the two players face to face, me on
 * the left in gold and them in their own colour. Both columns climb on one shared front (the race lanes' own count,
 * LANE_COUNT_MS), each stopping at its stored score, so the player behind stops first and the leader lands last; then it says
 * who is ahead. The guides are the lanes' own (150, the ★ at 175, 190, the flag at 200). Positions only: no score is drawn or
 * carried in the page. Reduced motion, or no `animate`, draws it as it ends.
 */
export function HeadToHead({ players, type, animate = true }: { players: readonly RacePlayer[]; type: string; animate?: boolean }) {
  const max = roundMaxFor(type);
  const lanes = useMemo(() => laneOrder(players, max), [players, max]);
  const me = lanes.find((l) => l.isMe) ?? null;
  const them = lanes.find((l) => !l.isMe) ?? null;
  const looks = new Map(players.map((p) => [p.slot, p.look]));
  const root = useRef<HTMLDivElement>(null);
  const ready = me?.x != null && them?.x != null;
  const moves = useRef(animate && !prefersReducedMotion());
  const [landed, setLanded] = useState(!moves.current);

  // Runs once, as it comes up. A score still on its way then takes its place when it lands.
  const ran = useRef(false);
  useEffect(() => {
    const el = root.current;
    if (!el || !moves.current || ran.current || typeof el.animate !== "function") return;
    ran.current = true;
    const anims: Animation[] = [];
    const cols = [...el.querySelectorAll<HTMLElement>("[data-h2h-x]")];
    const top = Math.max(0, ...cols.map((c) => Number(c.dataset["h2hX"])));
    let mineAt = LANE_COUNT_MS;
    for (const col of cols) {
      const x = Number(col.dataset["h2hX"]);
      if (col.dataset["me"] !== undefined) mineAt = Math.round(laneLandShare(x, top) * LANE_COUNT_MS);
      const track = col.parentElement?.clientHeight ?? 0;
      const down = Array.from({ length: LANE_COUNT_STEPS + 1 }, (_, k) => (x - laneDotAt(x, top, k / LANE_COUNT_STEPS)) * track);
      const run = (node: Element | null, frame: (px: number) => Keyframe) => {
        if (node) anims.push(node.animate(down.map((px, k) => ({ offset: k / LANE_COUNT_STEPS, ...frame(px) })), { duration: LANE_COUNT_MS, easing: "linear", fill: "backwards" }));
      };
      run(col.querySelector("[data-h2h-bar]"), (px) => ({ clipPath: `inset(${px.toFixed(1)}px 0 0 0)` }));
      run(col.querySelector("[data-h2h-head]"), (px) => ({ transform: `translate(-50%, ${px.toFixed(1)}px)` }));
    }
    const sound = window.setTimeout(() => playCueSlot("shared.lanes.land"), mineAt);
    const done = window.setTimeout(() => setLanded(true), LANE_COUNT_MS);
    return () => {
      window.clearTimeout(sound);
      window.clearTimeout(done);
      for (const a of anims) a.cancel();
      // Strict mode runs an effect twice: the second one plays it.
      ran.current = false;
    };
  }, []);

  const line = headToHeadLine(me, them);
  const lead = ready && me!.score !== them!.score ? (me!.score! > them!.score! ? "me" : "them") : null;
  const side = (lane: Lane | null, mine: boolean) => {
    if (!lane) return null;
    const look = looks.get(lane.slot);
    const colour = mine ? "var(--jz-gold)" : ((look ? PLAYER_COLOURS[look.colour]?.hex : undefined) ?? "var(--jz-text-3)");
    return (
      <div className="h2h-side" data-h2h-side={mine ? "me" : "them"} data-lead={landed && lead === (mine ? "me" : "them") ? "" : undefined} style={{ "--h2h-c": colour } as CSSProperties}>
        <div className="h2h-track">
          {lane.x === null ? null : (
            <div className="h2h-col" data-h2h-x={lane.x.toFixed(4)} data-me={mine ? "" : undefined} style={{ height: `${(lane.x * 100).toFixed(3)}%` }}>
              <span data-h2h-bar="" className="h2h-bar" />
              <span data-h2h-head="" className="h2h-head">
                <PlayerBadge look={look} name={lane.name} size={40} />
              </span>
            </div>
          )}
        </div>
        <FitText min={10} className="h2h-name">{mine ? "You" : lane.name}</FitText>
      </div>
    );
  };
  return (
    <div ref={root} data-head-to-head="" className="h2h" role="img" aria-label={line || "Head to head"}>
      <p className="h2h-line" data-h2h-line="" data-on={landed || !ready ? "" : undefined}>
        <FitText min={12}>{line}</FitText>
      </p>
      <div className="h2h-field">
        <div className="h2h-guides" aria-hidden="true">
          {LANE_GUIDES.map((g) => (
            <span key={g.at} data-h2h-guide={g.kind} className="h2h-guide" style={{ bottom: `${g.at / 2}%` }}>
              {g.kind === "star" ? (
                <Icon name="star" size={18} />
              ) : g.kind === "flag" ? (
                <svg width="13" height="14" viewBox="0 0 13 14">
                  <path d="M2 1v12" className="h2h-flag-pole" />
                  <path d="M2.5 1.5h9l-2 3 2 3h-9z" className="h2h-flag-cloth" />
                </svg>
              ) : null}
            </span>
          ))}
        </div>
        {side(me, true)}
        {side(them, false)}
      </div>
    </div>
  );
}

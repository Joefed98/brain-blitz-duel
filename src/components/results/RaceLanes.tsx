import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";

import { Icon } from "@/design/components";
import { FitText } from "@/components/app/FitText";
import { PLAYER_COLOURS, type PlayerLook } from "@/lib/duel/playerLook";
import { roundMaxFor } from "@/lib/duel/roundMax";
import {
  LANE_GUIDES,
  LANE_TOP,
  laneHeight,
  laneNameWidth,
  laneOrder,
  laneX,
  lanesBlockHeight,
  LANE_MIN,
  LANE_COUNT_MS,
  LANE_COUNT_STEPS,
  laneDotAt,
  laneLandShare,
  LANE_FILL_MAX,
  LANE_NAME_SIZES,
  LANES_FILL_BLOCK,
  laneFillNameWidth,
} from "@/lib/duel/raceLanes";
import { prefersReducedMotion } from "@/lib/motion";
import { playCueSlot } from "@/lib/sound";

import "./raceLanes.css";

export interface RacePlayer {
  slot: number;
  name: string;
  isMe: boolean;
  /** The server's stored round score, used only to place the dot (never drawn); null until it lands. */
  score: number | null;
  look: PlayerLook | undefined;
}

/** The gap between the names and the lanes, and the lanes' right margin, px. */
const GAP = 8;
const RIGHT = 12;

/**
 * A tall lane's name at the largest size that fits (#626 review, 5 Dec 2026, Joe: the names read ~11 px): from 17 px
 * down, one line if it fits the column, else two lines if each word fits and both lines sit inside the lane; never "…".
 * Measured before paint, again when the column or lane changes.
 */
function LaneName({ text, laneH }: { text: string; laneH: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fits = () => el.scrollWidth <= el.clientWidth + 0.5 && el.scrollHeight <= laneH - 6 + 0.5;
    const fit = () => {
      for (const size of LANE_NAME_SIZES) {
        el.style.fontSize = `${size}px`;
        el.style.whiteSpace = "nowrap";
        if (fits()) return void (el.dataset["lines"] = "1", el.dataset["size"] = String(size));
        el.style.whiteSpace = "normal";
        if (fits()) return void (el.dataset["lines"] = "2", el.dataset["size"] = String(size));
      }
      el.dataset["lines"] = "2";
      el.dataset["size"] = String(LANE_NAME_SIZES[LANE_NAME_SIZES.length - 1]);
    };
    fit();
    if (typeof ResizeObserver === "undefined") return;
    let width = el.clientWidth;
    const watch = new ResizeObserver(() => {
      if (el.clientWidth === width) return;
      width = el.clientWidth;
      fit();
    });
    watch.observe(el);
    return () => watch.disconnect();
  }, [text, laneH]);
  return (
    <span ref={ref} data-lane-name="" className="race-name race-name-fill">
      {text}
    </span>
  );
}

const colourOf = (look: PlayerLook | undefined) => (look ? PLAYER_COLOURS[look.colour]?.hex : undefined);

/**
 * Race lanes (stage 4 PR 4.8; gallery v7 "Race lanes"): the reveal's "who's ahead" for rooms of 3 or more players. One
 * thin lane a player in place order (raceLanes.ts) in their player colour with their name at the start, mine in gold and
 * drawn last; lines through every lane at 150 and 190 (faint), the ★ at 175 and the flag at 200; my best as a cyan dashed
 * tick in my lane. Positions only: no score is drawn for anyone. With `animate` the dots ride one shared front from 0 over
 * LANE_COUNT_MS, eased in and out, each stopping at its place, so the leader lands last and sparks; mine rings with its
 * own sound (`shared.lanes.land`) as it lands;
 * reduced motion, or no `animate`, draws them in place. The block takes the height its parent gives it, within the lane sizes;
 * when every lane at the smallest size is still taller, it scrolls inside its own box, opening on my lane.
 */
export function RaceLanes({
  players,
  type,
  best = null,
  animate = true,
  fill = false,
}: {
  players: readonly RacePlayer[];
  type: string;
  /** My best on this game (the room's or practice's), as a cyan dashed tick in my lane. */
  best?: number | null;
  animate?: boolean;
  /** The arcade reveal's room chart: lanes up to LANE_FILL_MAX, the block up to LANES_FILL_BLOCK (the spare height). */
  fill?: boolean;
}) {
  const max = roundMaxFor(type);
  const lanes = useMemo(() => laneOrder(players, max), [players, max]);
  const n = lanes.length;
  // The block's own box takes the room the reveal gives it (flex); the lanes are sized to fit inside it, so they never
  // feed back into the reveal's height (the snake chart's rule).
  const box = useRef<HTMLDivElement>(null);
  const [avail, setAvail] = useState(0);
  useLayoutEffect(() => {
    const node = box.current;
    if (!node) return;
    const measure = () => setAvail(node.clientHeight);
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(node);
    return () => ro.disconnect();
  }, []);
  const lh = fill
    ? laneHeight(n, avail > 0 ? Math.min(avail, LANES_FILL_BLOCK) : lanesBlockHeight(n, LANE_MIN), LANE_FILL_MAX)
    : laneHeight(n, avail > 0 ? avail : lanesBlockHeight(n, LANE_MIN));
  // When every lane at LANE_MIN is taller than the box, the box scrolls (never the reveal, never smaller lanes) and
  // opens with my lane in view, a lane above it where there is one.
  const scrolls = avail > 0 && lanesBlockHeight(n, lh) > avail + 0.5;
  const myIndex = lanes.find((l) => l.isMe)?.index ?? -1;
  useLayoutEffect(() => {
    const node = box.current;
    if (!node || !scrolls || myIndex < 0) return;
    node.scrollTop = Math.max(0, LANE_TOP + (myIndex - 1) * lh);
    setAtEnd(node.scrollTop + node.clientHeight >= node.scrollHeight - 1);
  }, [scrolls, myIndex, lh]);
  const [atEnd, setAtEnd] = useState(false);
  const onScroll = () => {
    const node = box.current;
    if (node) setAtEnd(node.scrollTop + node.clientHeight >= node.scrollHeight - 1);
  };
  const nameW = fill ? laneFillNameWidth(n) : laneNameWidth(n);
  const looks = new Map(players.map((p) => [p.slot, p.look]));
  const myLane = lanes.find((l) => l.isMe) ?? null;

  // The run in (Web Animations, never a CSS keyframe that ends hidden): each runner from 0 to its place, the leader's
  // spark and my ring as they land, and my landing's sound. Nothing runs under reduced motion or without `animate`.
  const ran = useRef(false);
  useEffect(() => {
    const root = box.current;
    if (!root || !animate || ran.current || prefersReducedMotion() || typeof root.animate !== "function") return;
    ran.current = true;
    const anims: Animation[] = [];
    // The slow count (Joe, 5 Dec 2026): every dot on one shared front, eased in and out over LANE_COUNT_MS, each stopping
    // at its own place, so the leader lands last; my ring and sound as mine lands, the leader's spark at the end.
    const dots = [...root.querySelectorAll<HTMLElement>("[data-dot]")];
    const leaderX = Math.max(0, ...dots.map((d) => Number(d.dataset["x"] ?? 0)));
    let mineAt = LANE_COUNT_MS;
    for (const dot of dots) {
      const me = dot.dataset["me"] !== undefined;
      const x = Number(dot.dataset["x"] ?? 0);
      const width = dot.parentElement?.clientWidth ?? 0;
      if (me) mineAt = Math.round(laneLandShare(x, leaderX) * LANE_COUNT_MS);
      const frames: Keyframe[] = [];
      for (let k = 0; k <= LANE_COUNT_STEPS; k++) {
        const u = k / LANE_COUNT_STEPS;
        const back = (x - laneDotAt(x, leaderX, u)) * width;
        frames.push({ offset: u, transform: `translate(calc(-50% - ${back.toFixed(1)}px), -50%)` });
      }
      anims.push(dot.animate(frames, { duration: LANE_COUNT_MS, easing: "linear", fill: "backwards" }));
    }
    root.querySelectorAll<HTMLElement>("[data-lane-spark]").forEach((spark) => {
      anims.push(spark.animate([{ opacity: 0, transform: "scale(0.6)" }, { opacity: 1, transform: "scale(0.9)", offset: 0.25 }, { opacity: 0, transform: "scale(1.2)" }], { duration: 300, delay: LANE_COUNT_MS, easing: "ease-out", fill: "both" }));
    });
    const ring = root.querySelector<HTMLElement>("[data-lane-ring]");
    if (ring) anims.push(ring.animate([{ opacity: 0.9, transform: "scale(1)" }, { opacity: 0, transform: "scale(1.8)" }], { duration: 360, delay: mineAt, easing: "ease-out", fill: "both" }));
    const sound = myLane && myLane.x !== null ? window.setTimeout(() => playCueSlot("shared.lanes.land"), mineAt) : 0;
    return () => {
      window.clearTimeout(sound);
      for (const a of anims) a.cancel();
    };
  }, [animate]); // eslint-disable-line react-hooks/exhaustive-deps

  const style = {
    "--lane-name": `${nameW}px`,
    "--lane-gap": `${GAP}px`,
    "--lane-right": `${RIGHT}px`,
    "--lane-h": `${lh}px`,
    "--lane-top": `${LANE_TOP}px`,
  } as CSSProperties;
  // Others first, mine drawn last (on top).
  const drawOrder = [...lanes.filter((l) => !l.isMe), ...lanes.filter((l) => l.isMe)];
  return (
    <div ref={box} data-race-lanes={n} data-lanes-fill={fill ? "" : undefined} data-lanes-scroll={scrolls ? (atEnd ? "end" : "") : undefined} onScroll={scrolls ? onScroll : undefined} className="race-lanes" style={style} role="img" aria-label={raceLabel(lanes)}>
      <div className="race-lanes-block" style={{ height: `${lanesBlockHeight(n, lh)}px` }}>
      {LANE_GUIDES.map((g) => (
        <span key={g.at} data-lane-guide={g.kind} className="race-guide" style={{ "--at": String(g.at / 200) } as CSSProperties}>
          {g.kind === "star" ? (
            <span className="race-guide-label" aria-hidden="true">
              <Icon name="star" size={18} />
            </span>
          ) : g.kind === "flag" ? (
            <span className="race-guide-label" aria-hidden="true">
              <svg width="13" height="14" viewBox="0 0 13 14" aria-hidden="true">
                <path d="M2 1v12" className="race-flag-pole" />
                <path d="M2.5 1.5h9l-2 3 2 3h-9z" className="race-flag-cloth" />
              </svg>
            </span>
          ) : null}
        </span>
      ))}
      {lanes.map((l) => (
        <div key={l.slot} data-lane={l.slot} data-me={l.isMe ? "" : undefined} className="race-lane" style={{ "--row": String(l.index), "--lane-colour": colourOf(looks.get(l.slot)) ?? "var(--jz-text-3)" } as CSSProperties}>
          {/* A long name shrinks to 10 px, then takes two lines (answer reveal redesign, 4 Dec 2026: never "…"). */}
          {fill ? <LaneName text={l.isMe ? "You" : l.name} laneH={lh} /> : <FitText min={10} className="race-name">{l.isMe ? "You" : l.name}</FitText>}
          <span className="race-track">
            <span className="race-line" />
            {l.isMe && best !== null ? <span data-lane-best className="race-best" style={{ "--at": String(laneX(best, max)) } as CSSProperties} /> : null}
          </span>
        </div>
      ))}
      {drawOrder.map((l) =>
        l.x === null ? null : (
          <span key={l.slot} className="race-runway" style={{ "--row": String(l.index) } as CSSProperties}>
            <span
              data-dot={l.slot}
              data-x={l.x.toFixed(4)}
              data-me={l.isMe ? "" : undefined}
              data-lead={l.lead ? "" : undefined}
              className="race-dot"
              style={{ left: `${(l.x * 100).toFixed(3)}%`, "--lane-colour": colourOf(looks.get(l.slot)) ?? "var(--jz-text-3)" } as CSSProperties}
            >
              {l.lead ? (
                <svg data-lane-spark className="race-spark" width="34" height="34" viewBox="-17 -17 34 34" aria-hidden="true">
                  {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => {
                    const k = (a * Math.PI) / 180;
                    return <line key={a} x1={9 * Math.cos(k)} y1={9 * Math.sin(k)} x2={15 * Math.cos(k)} y2={15 * Math.sin(k)} />;
                  })}
                </svg>
              ) : null}
              {l.isMe ? <span data-lane-ring className="race-ring" /> : null}
            </span>
          </span>
        ),
      )}
      </div>
    </div>
  );
}

/** For screen readers: the order, never a score ("Sam leads; you are 3rd of 6"). */
function raceLabel(lanes: readonly { isMe: boolean; name: string; x: number | null; index: number; score: number | null }[]): string {
  const placed = lanes.filter((l) => l.x !== null);
  const lead = placed[0];
  const me = placed.find((l) => l.isMe);
  const place = me ? placed.filter((l) => (l.score ?? 0) > (me.score ?? 0)).length + 1 : null;
  const ord = (k: number) => `${k}${k % 10 === 1 && k % 100 !== 11 ? "st" : k % 10 === 2 && k % 100 !== 12 ? "nd" : k % 10 === 3 && k % 100 !== 13 ? "rd" : "th"}`;
  const head = lead ? (lead.isMe ? "You lead" : `${lead.name} leads`) : "Who’s ahead";
  return place && !(lead && lead.isMe) ? `${head}; you are ${ord(place)} of ${lanes.length}` : `${head}, ${lanes.length} players`;
}

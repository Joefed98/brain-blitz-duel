/**
 * Snap's signed December 2026 look (docs/build-dec-2026): the rule banner, the card table with its two cards, the strip of
 * catches, the round's finish and the performance box. Presentation only: everything is drawn from the deal and the same
 * replay the stage already runs. The table is one drawing in the 390 x 844 picture's own pixels (`TOP` is its first row),
 * stretched to its place as the 375 x 667 picture is. Imported by snap.tsx (and its pictures) alone.
 */
import { useId, useState, type CSSProperties, type ReactNode } from "react";

import { ColourMark } from "@/components/puzzles/ColourMark";
import { usePerformanceBox } from "@/components/roundEnd/performanceBox";
import { COLOUR_MARK_PATH } from "@/lib/colourMark";
import {
  SNAP_RULE_COLOUR,
  SNAP_RULE_NUMBER,
  SNAP_RULE_TEN,
  snapMatches,
  snapRuleOf,
  type SnapCard,
  type SnapPuzzleData,
  type SnapRule,
} from "@/lib/duel/snap";
import { useMoreContrast } from "@/lib/motion";
import type { RoundEndMoment } from "@/lib/roundEnd/moment";
import { boxRows, type PartWords } from "./speedBoxParts";
import "@/polish-speed/snap-look.css";

/** What the banner calls each rule. */
export const SNAP_RULE_BANNER: Record<SnapRule, string> = {
  [SNAP_RULE_NUMBER]: "Number",
  [SNAP_RULE_COLOUR]: "Colour",
  [SNAP_RULE_TEN]: "Sum to 10",
};
const RULE_ORDER: readonly SnapRule[] = [SNAP_RULE_NUMBER, SNAP_RULE_COLOUR, SNAP_RULE_TEN];

/** The four stored colours, told apart by colour alone: red, green, blue and yellow. */
export const SNAP_CARD_NAMES = ["red", "green", "blue", "yellow"] as const;
/** The phone's Increase Contrast: each colour's own shape in the card's corner. */
const SNAP_MARKS = [COLOUR_MARK_PATH.RED, COLOUR_MARK_PATH.GREEN, COLOUR_MARK_PATH.BLUE, COLOUR_MARK_PATH.YELLOW] as const;
/** Each card's face from its lit corner to its dark one. */
const FACES = [
  ["#ff7462", "#d2203a", "#a80d2b", "#74061f", "#3f0416"],
  ["#48d98f", "#0f9f66", "#058152", "#02533a", "#002c20"],
  ["#5c8dff", "#2349c8", "#1434a6", "#0c2476", "#050e38"],
  ["#ffdf70", "#f0a81c", "#d5820a", "#9a5203", "#4c2302"],
] as const;

const W = 221;
const H = 312;
const RAYS = Array.from({ length: 15 }, (_, i) => {
  const a = ((-90 + i * 24) * Math.PI) / 180;
  const at = (r: number, side: number) => `${(Math.cos(a) * r - Math.sin(a) * side).toFixed(1)} ${(Math.sin(a) * r + Math.cos(a) * side).toFixed(1)}`;
  return `M${at(53, -4.2)}L${at(53, 4.2)}L${at(94, 0.4)}L${at(94, -0.4)}Z`;
}).join("");
const GLOSS = `M${-W / 2 + 14} ${-H / 2 + 32}Q${-W / 2 + 14} ${-H / 2 + 14} ${-W / 2 + 32} ${-H / 2 + 14}H${W / 2 - 32}Q${W / 2 - 22} ${-H / 2 + 15} ${W / 2 - 20} ${-H / 2 + 26}L${-W / 2 + 14} ${-H / 2 + 126}Z`;

/** The paints one drawing of cards uses, under its own ids. */
function CardPaints({ id }: { id: string }) {
  return (
    <>
      {FACES.map((stops, c) => (
        <linearGradient key={c} id={`${id}f${c}`} x1="0.02" y1="0.02" x2="0.98" y2="0.98">
          {stops.map((colour, i) => (
            <stop key={i} offset={[0, 0.3, 0.52, 0.76, 1][i]} stopColor={colour} />
          ))}
        </linearGradient>
      ))}
      <linearGradient id={`${id}edge`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#fffbe0" />
        <stop offset="0.3" stopColor="#f6c062" />
        <stop offset="0.62" stopColor="#b8642c" />
        <stop offset="1" stopColor="#c98247" />
      </linearGradient>
      <linearGradient id={`${id}side`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#d9a269" />
        <stop offset="0.3" stopColor="#fff3dc" />
        <stop offset="0.86" stopColor="#fff0da" />
        <stop offset="1" stopColor="#e9bf97" />
      </linearGradient>
      <linearGradient id={`${id}gloss`} x1="0" y1="0" x2="0.5" y2="1">
        <stop offset="0" stopColor="#fff" stopOpacity="0.02" />
        <stop offset="1" stopColor="#fff" stopOpacity="0.1" />
      </linearGradient>
    </>
  );
}

/** The soft shade under a card: each layer's reach past its edge and how dark it is. */
const SHADE = [[13, 0.06], [9.5, 0.09], [6, 0.12], [2.5, 0.16], [-1, 0.2]] as const;

/** One card, centred on its own origin, at the picture's full size (221 x 313). No marks: the colour tells it. */
function CardFace({ id, card, lift = 0, aside = 0, thin = false }: { id: string; card: SnapCard; /** The number and its ring this far above the middle (the box covers a card's foot), and this far to its side. */ lift?: number; aside?: number; /** The finish's cards show less of their edge. */ thin?: boolean }) {
  const marks = useMoreContrast();
  const rect = (grow: number, x = 0, y = 0, r = 20) => ({ x: -W / 2 - grow + x, y: -H / 2 - grow + y, width: W + grow * 2, height: H + grow * 2, rx: r + grow });
  return (
    <g aria-label={`${card.r}, ${SNAP_CARD_NAMES[card.c] ?? ""}`} role="img">
      {SHADE.map(([grow, dark]) => (
        <rect key={grow} {...rect(grow, 6, 13)} fill="#0c0307" opacity={dark} />
      ))}
      {lift ? (
        // Held by the box: a thick card seen from a little above, its own colour round the edge and its pale side below.
        <>
          <rect {...rect(1, 0, 17)} fill="#0b1226" />
          <rect {...rect(0, 0, 13)} fill={FACES[card.c]![4]} />
          <rect {...rect(0, 0, 9)} fill={`url(#${id}side)`} />
          <rect {...rect(0)} fill={`url(#${id}f${card.c})`} stroke={FACES[card.c]![0]} strokeWidth="3.4" />
        </>
      ) : (
        <>
          <rect {...rect(0, thin ? 2.8 : 4.2, thin ? 5 : 6.4)} fill={`url(#${id}side)`} />
          <rect {...rect(0)} fill={`url(#${id}f${card.c})`} stroke={`url(#${id}edge)`} strokeWidth="2.4" />
        </>
      )}
      <path d={GLOSS} fill={`url(#${id}gloss)`} />
      <rect {...rect(-10.5)} fill="none" stroke="#ffe9bd" strokeOpacity="0.55" strokeWidth="1.3" />
      <g transform={lift ? `translate(${aside} ${-lift}) scale(1.14)` : undefined}>
        <circle r="80" fill="none" stroke="#ffeccc" strokeOpacity="0.3" strokeWidth="1.9" />
        <path d={RAYS} fill="#ffeccc" fillOpacity="0.17" />
        <text className="snl-rank" x="3.6" y="49.4" fill="#300411" fillOpacity="0.34">{card.r}</text>
        <text className="snl-rank" x="2.2" y="47.2" fill="#300411" fillOpacity="0.62">{card.r}</text>
        <text className="snl-rank" y="43.8" fill="#fff">{card.r}</text>
      </g>
      {marks ? <ColourMark of={SNAP_MARKS[card.c]!} x={-W / 2 + 40} y={-H / 2 + 40} size={40} /> : null}
    </g>
  );
}

/** A card's back, for the moment before the first one turns. */
function CardBack({ id }: { id: string }) {
  return (
    <g>
      <rect x={-W / 2 + 4.6} y={-H / 2 + 6} width={W} height={H} rx="20" fill={`url(#${id}side)`} />
      <rect x={-W / 2} y={-H / 2} width={W} height={H} rx="20" fill="#5a2140" stroke={`url(#${id}edge)`} strokeWidth="2.4" />
      <rect x={-W / 2 + 10.5} y={-H / 2 + 10.5} width={W - 21} height={H - 21} rx="10" fill="none" stroke="#ffe9bd" strokeOpacity="0.55" strokeWidth="1.3" />
      <circle r="80" fill="none" stroke="#ffeccc" strokeOpacity="0.36" strokeWidth="2" />
      <path d={RAYS} fill="#ffeccc" fillOpacity="0.23" />
    </g>
  );
}

/** Where a card lies: its centre in the picture's pixels, its tilt and its size. */
interface Place {
  x: number;
  y: number;
  rot: number;
  k: number;
}
const PREV: Place = { x: 141.8, y: 328.3, rot: -6.2, k: 1 };
const CUR: Place = { x: 248.4, y: 608.3, rot: 6.2, k: 1 };
const css = (p: Place) => `translate(${p.x}px, ${p.y}px) rotate(${p.rot}deg) scale(${p.k})`;

/** The table's first row in the picture, and its height. */
const TOP = 148;
const TALL = 642;

/** The card table: plum felt, a warm middle, three faint rings and a gold line round it. */
function Table({ children, paints, id, className, wide = 0 }: { children: ReactNode; paints?: ReactNode; id: string; className?: string; /** The finish has no gold line and reaches this much further out. */ wide?: number }) {
  const panel = { x: 7 - wide, y: 149 - wide, width: 376 + wide * 2, height: 640 + wide * 2, rx: 25 - wide * 2 };
  return (
    <svg className={`snl-art ${className ?? ""}`} viewBox={`0 ${TOP} 390 ${TALL}`} preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <CardPaints id={id} />
        <radialGradient id={`${id}warm`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#8a392d" />
          <stop offset="0.35" stopColor="#69302b" />
          <stop offset="0.72" stopColor="#3d1b25" />
          <stop offset="1" stopColor="#220e1c" />
        </radialGradient>
        <linearGradient id={`${id}line`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fffbd8" />
          <stop offset="0.3" stopColor="#ecb267" />
          <stop offset="0.62" stopColor="#a45228" />
          <stop offset="1" stopColor="#ffdf9c" />
        </linearGradient>
        <pattern id={`${id}weave`} width="390" height="12.6" patternUnits="userSpaceOnUse">
          <rect x="15" width="360" height="1" fill="#ff9d5c" fillOpacity="0.055" />
        </pattern>
        <clipPath id={`${id}panel`}>
          <rect {...panel} />
        </clipPath>
        {paints}
      </defs>
      <rect {...panel} fill="#220e1c" />
      <g clipPath={`url(#${id}panel)`}>
        <ellipse cx="195" cy="478" rx="184" ry="336" fill={`url(#${id}warm)`} />
        <rect x="7" y="149" width="376" height="640" fill={`url(#${id}weave)`} />
        <Rings />
        <path d={SPECKS} stroke="#ffc79a" strokeOpacity="0.17" strokeWidth="1.1" strokeLinecap="round" />
      </g>
      {children}
      <rect className="snl-edge" x="7" y="149" width="376" height="640" rx="25" fill="none" stroke={`url(#${id}line)`} strokeWidth="1.9" />
    </svg>
  );
}
/** Three faint rings round the middle of the table. */
function Rings({ opacity = 0.2 }: { opacity?: number }) {
  return (
    <g fill="none" stroke="#c0713c" strokeOpacity={opacity} strokeWidth="1.2">
      <ellipse cx="195" cy="472" rx="164" ry="224" />
      <ellipse cx="195" cy="472" rx="152" ry="212" />
      <ellipse cx="195" cy="472" rx="140" ry="200" />
    </g>
  );
}
/** Lint on the felt, the same on every phone. */
const SPECKS = Array.from({ length: 90 }, (_, i) => `M${15 + ((i * 149) % 360)} ${158 + ((i * 263) % 622)}h${1 + (i % 3) * 0.6}`).join("");

const useSvgId = () => `snl${useId().replace(/[^a-zA-Z0-9]/g, "")}`;

export type SnapMatchCell = "next" | "caught" | "miss";
export interface SnapPair {
  prev: SnapCard;
  cur: SnapCard;
  rule: SnapRule;
}

/** The rule in force, full width and in its own colour. */
export function SnapBanner({ rule, fresh, gone }: { rule: SnapRule; fresh: boolean; gone?: boolean }) {
  return (
    <div className="snl-banner" key={rule} data-rule={rule} data-snap-rail="" data-fresh={fresh ? "" : undefined} data-gone={gone ? "" : undefined}>
      <b>{SNAP_RULE_BANNER[rule]}</b>
    </div>
  );
}

/** One cell a match: caught, missed (a red stroke) or still to come. */
export function SnapStrip({ cells }: { cells: readonly SnapMatchCell[] }) {
  return (
    <div className="snl-strip" data-snap-gauge="" role="img" aria-label={`${cells.filter((c) => c === "caught").length} of ${cells.length} matches caught`}>
      {cells.map((kind, i) => (
        <i key={i} data-k={kind} />
      ))}
    </div>
  );
}

/** The table in play: the card before at the top left, the new one over it at the bottom right. */
export function SnapTable({ prev, cur, turn, feedback }: { prev: SnapCard | null; cur: SnapCard | null; turn: number; feedback: "hit" | "wrong" | null }) {
  const id = useSvgId();
  return (
    <Table id={id}>
      {prev ? (
        <g style={{ transform: css(PREV) }} data-snap-card="prev">
          <g key={turn} className="snl-back">
            <CardFace id={id} card={prev} />
            {feedback === "hit" ? <rect className="snl-ring" x={-W / 2} y={-H / 2} width={W} height={H} rx="20" /> : null}
          </g>
        </g>
      ) : null}
      <g style={{ transform: css(CUR) }} data-snap-card="cur">
        <g key={turn} className="snl-turn" data-feedback={feedback ?? undefined}>
          {cur ? <CardFace id={id} card={cur} /> : <CardBack id={id} />}
          {feedback ? <rect className="snl-ring" data-kind={feedback} x={-W / 2} y={-H / 2} width={W} height={H} rx="20" /> : null}
        </g>
      </g>
    </Table>
  );
}

// ------------------------------------------------------------------ the finish

/** One rule's hand: a place for every match it dealt, in order, and whether it was caught. */
export interface SnapHand {
  rule: SnapRule;
  caught: boolean[];
}

/** The hands a deal's matches make, in the rules' own order (Expert's returning rules share one hand). */
export function snapHands(deal: SnapPuzzleData, caughtAt: readonly (number | null)[]): SnapHand[] {
  const match = snapMatches(deal);
  return RULE_ORDER.map((rule) => ({
    rule,
    caught: match.flatMap((m, k) => (m && snapRuleOf(deal, k) === rule ? [caughtAt[k] !== null && caughtAt[k] !== undefined] : [])),
  })).filter((hand) => hand.caught.length > 0);
}

const HAND_FACE: Record<SnapRule, string> = { [SNAP_RULE_NUMBER]: "#264997", [SNAP_RULE_COLOUR]: "#97122f", [SNAP_RULE_TEN]: "#04694a" };
const ENDS: Record<"win" | "loss", { prev: Place; cur: Place }> = {
  win: { prev: { x: 117.4, y: 295.6, rot: -7.4, k: 0.632 }, cur: { x: 271.4, y: 295.6, rot: 7.4, k: 0.632 } },
  loss: { prev: { x: 98.2, y: 277.6, rot: -14, k: 0.632 }, cur: { x: 291.6, y: 319.2, rot: 13.4, k: 0.632 } },
};

/**
 * The finish, drawn on the table: the last pair draws together under two lights that meet (a loss: they part), and a hand
 * for every rule fans out below, lit for each catch, a gap for each miss. All of it runs on CSS animations offset by the
 * time already gone, so it holds its last frame for the box and under reduced motion.
 */
export function SnapFinish({ pair, hands, win, elapsed, held, boxed }: {
  pair: SnapPair;
  hands: readonly SnapHand[];
  win: boolean;
  /** Ms of the finish already run when this mounts. */
  elapsed: number;
  /** Stop at `elapsed` (a still, or a picture of one moment). */
  held: boolean;
  /** The performance box is up and holds the two cards. */
  boxed: boolean;
}) {
  const id = useSvgId();
  const ends = ENDS[win ? "win" : "loss"];
  const close = !win && hands.flatMap((hand) => hand.caught).filter((caught) => !caught).length === 1;
  const lift = hands.length < 3 ? 54 : 0;
  const place = (from: Place, to: Place) => ({ "--from": css(from), "--to": css(to) }) as CSSProperties;
  return (
    <Table
      id={id}
      wide={2.6}
      className={`snl-fin${held ? " snl-held" : ""}`}
      paints={
        <>
          <linearGradient id={`${id}air`} x1="0" y1="0" x2="0" y2="1">
            {(win ? ["#26101b", "#421c22", "#814c2f", "#4c2a25", "#210e1b"] : ["#120a14", "#1c1019", "#50484d", "#3a2f3b", "#150b15"]).map((c, i) => (
              <stop key={i} offset={[0, 0.2, 0.46, 0.68, 0.96][i]} stopColor={c} />
            ))}
          </linearGradient>
          <linearGradient id={`${id}beam`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={win ? "#f0bd63" : "#747bc4"} stopOpacity={win ? 0.62 : close ? 0.95 : 0.74} />
            <stop offset="0.55" stopColor={win ? "#f0b458" : "#7f93b8"} stopOpacity={win ? 0.52 : 0.52} />
            <stop offset="0.86" stopColor={win ? "#e09a48" : "#6a7396"} stopOpacity="0.1" />
            <stop offset="1" stopColor={win ? "#e09a48" : "#6a7396"} stopOpacity="0" />
          </linearGradient>
          <linearGradient id={`${id}sheen`}>
            <stop offset="0.15" stopColor="#7df5c4" stopOpacity="0" />
            <stop offset="1" stopColor="#7df5c4" stopOpacity="0.36" />
          </linearGradient>
          <radialGradient id={`${id}ember`}>
            <stop offset="0" stopColor="#c97a34" stopOpacity={win ? 0.42 : 0.3} />
            <stop offset="1" stopColor="#c97a34" stopOpacity="0" />
          </radialGradient>
          <radialGradient id={`${id}dusk`} cx="0.5" cy="0.5" r="0.72">
            <stop offset="0.5" stopColor={win ? "#241020" : "#130b16"} stopOpacity="0" />
            <stop offset="1" stopColor={win ? "#241020" : "#130b16"} stopOpacity="0.72" />
          </radialGradient>
          <radialGradient id={`${id}glow`}>
            <stop offset="0" stopColor="#7df5c4" stopOpacity="0.1" />
            <stop offset="0.5" stopColor="#6fe9b4" stopOpacity="0.2" />
            <stop offset="0.74" stopColor="#6fe9b4" stopOpacity="0.4" />
            <stop offset="1" stopColor="#6fe9b4" stopOpacity="0" />
          </radialGradient>
        </>
      }
    >
      <g className="snl-run" style={{ "--gone": `${elapsed}ms` } as CSSProperties}>
        <g clipPath={`url(#${id}panel)`}>
          <g className="snl-air">
            <rect x="4" y="146" width="382" height="646" fill={`url(#${id}air)`} opacity="0.86" />
            <rect x="4" y="146" width="382" height="646" fill={`url(#${id}dusk)`} />
            <ellipse cx="150" cy="648" rx="190" ry="95" fill={`url(#${id}ember)`} />
          </g>
          {win ? (
            <>
            <g className="snl-meet">
              <path className="snl-beam-l" d="M42 153L56 148L504 640H173Z" fill={`url(#${id}beam)`} />
              <path className="snl-beam-r" d="M348 153L334 148L-114 640H217Z" fill={`url(#${id}beam)`} />
            </g>
            {/* Then both narrow to the pair. */}
            <g className="snl-met">
              <path d="M45 154L55 148L408 640H198Z" fill={`url(#${id}beam)`} />
              <path d="M345 154L335 148L-18 640H192Z" fill={`url(#${id}beam)`} />
            </g>
            </>
          ) : (
            <g className="snl-part">
              <path className="snl-beam-l" d="M41 151L57 152L142 660H-140Z" fill={`url(#${id}beam)`} />
              <path className="snl-beam-r" d="M349 151L333 152L248 660H530Z" fill={`url(#${id}beam)`} />
            </g>
          )}
          {/* The weave and the rings show through the light. */}
          <rect x="7" y="149" width="376" height="640" fill={`url(#${id}weave)`} />
          <Rings opacity={win ? 0.32 : 0.18} />
        </g>
        {hands.map((hand, row) => {
          const y = 490 + lift + row * 108;
          const n = hand.caught.length;
          const lit = hand.caught.filter(Boolean).length;
          // The light lies behind the caught cards alone.
          const along = (i: number) => (n > 1 ? 117.5 * ((2 * i) / (n - 1) - 1) : 0);
          const [first, last] = [along(hand.caught.indexOf(true)), along(hand.caught.lastIndexOf(true))];
          return (
            <g key={hand.rule} style={{ "--row": row } as CSSProperties}>
              {lit ? <ellipse className="snl-glow" cx={206 + (first + last) / 2} cy={y + 7} rx={66 + (last - first) / 2} ry="62" fill={`url(#${id}glow)`} /> : null}
              {hand.caught.map((caught, i) => {
                const t = n > 1 ? (i - (n - 1) / 2) / ((n - 1) / 2) : 0;
                const peak = `translate(${(209 + 117.5 * t).toFixed(1)}px, ${(y + 15 * Math.abs(t)).toFixed(1)}px) rotate(${(20 * t).toFixed(1)}deg)`;
                const rest = `translate(${(210 + 117 * t).toFixed(1)}px, ${(y + 9 * Math.abs(t) + 1).toFixed(1)}px) rotate(${(13 * t).toFixed(1)}deg)`;
                return (
                  <g key={i} className="snl-hand" style={{ "--peak": peak, "--rest": rest } as CSSProperties}>
                    <g className="snl-dealt" style={{ "--i": i } as CSSProperties}>
                      {caught ? (
                        <>
                          <rect x="-25" y="-35.5" width="50" height="71" rx="4.5" fill={HAND_FACE[hand.rule]} />
                          {hand.caught[i + 1] ? <rect className="snl-glow" x="-24" y="-34.5" width="48" height="69" rx="3.6" fill={`url(#${id}sheen)`} /> : null}
                          <rect x="-25" y="-35.5" width="50" height="71" rx="4.5" fill="none" stroke="#ffe5a6" strokeWidth="2" />
                          <circle r="15.5" fill="none" stroke="#fff" strokeOpacity="0.4" strokeWidth="1" />
                        </>
                      ) : (
                        <rect x="-25" y="-35.5" width="50" height="71" rx="4.5" fill="#fff" fillOpacity="0.085" />
                      )}
                    </g>
                  </g>
                );
              })}
              <text className="snl-count" x="41" y={y + 9.6}>{lit}</text>
              <text className="snl-hand-name" x="204.5" y={y + 67.8}>{SNAP_RULE_BANNER[hand.rule]}</text>
            </g>
          );
        })}
        {boxed ? null : (
          <>
            <g className="snl-pair" style={place(PREV, ends.prev)}>
              <CardFace id={id} card={pair.prev} thin />
            </g>
            <g className="snl-pair" style={place(CUR, ends.cur)}>
              <CardFace id={id} card={pair.cur} thin />
            </g>
          </>
        )}
      </g>
    </Table>
  );
}

/** The finish as the round's own moment runs it (src/lib/roundEnd/moment.ts). */
export function SnapRoundEnd({ moment, pair, hands }: { moment: RoundEndMoment; pair: SnapPair; hands: readonly SnapHand[] }) {
  // Read once as it mounts: the animations carry it from there.
  const [elapsed] = useState(() => (moment.phase === "finish" && !moment.still ? Math.max(0, performance.now() - moment.startedAt) : 9_000));
  return <SnapFinish pair={pair} hands={hands} win={moment.outcome.result === "win"} elapsed={elapsed} held={elapsed >= 9_000} boxed={moment.phase === "box"} />;
}

// ------------------------------------------------------------------ the performance box

/** The pair the box locks its rails between: the round's last one in play (the stage sets it as the run ends). */
export const snapBoxPair: { current: SnapPair } = { current: { prev: { r: 6, c: 1 }, cur: { r: 4, c: 0 }, rule: SNAP_RULE_TEN } };

function BoxCard({ card, side }: { card: SnapCard; side: "left" | "right" }) {
  const id = useSvgId();
  return (
    <svg className="snl-box-card" data-side={side} viewBox="-120 -166 246 346" aria-hidden="true">
      <defs>
        <CardPaints id={id} />
      </defs>
      <CardFace id={id} card={card} lift={26} aside={side === "left" ? -8 : 2} />
    </svg>
  );
}

/** The picture's names for the stored parts: a finish's three, or the credit for the matches caught. */
const SNAP_PARTS: PartWords = [["Finish", "Matches"], ["Speed", "Reaction"], ["Clean", "Accuracy"], ["Progress", "Catches"]];

/** The performance box: the rule banner drops between the last two cards, and its enamel rails run out into them. */
export function SnapBox() {
  const box = usePerformanceBox();
  const { prev, cur, rule } = snapBoxPair.current;
  const rows = boxRows(box, SNAP_PARTS, ["wrong", "Wrong taps"]);
  return (
    <section className="snl-box" data-rule={rule} data-still={box.still || undefined} data-ready={box.stage === "ready" || undefined} data-result={box.outcome.result} aria-label="Your round">
      <BoxCard card={prev} side="left" />
      <BoxCard card={cur} side="right" />
      <div className="snl-box-banner">
        {box.still ? null : <span aria-hidden="true">{SNAP_RULE_BANNER[rule]}</span>}
        <strong data-words={/^\d*$/.test(box.score.text) ? undefined : ""}>{box.score.text}</strong>
      </div>
      <ul className="snl-box-rails" data-count={rows.length}>
        {rows.map((row, i) => (
          <li key={row.key} data-fact={row.fact ? "" : undefined} style={{ "--i": i } as CSSProperties}>
            <span>
              <small>{row.name}</small>
              <b>{row.text}</b>
            </span>
          </li>
        ))}
      </ul>
      <p className="snl-box-line">{box.line}</p>
      <button type="button" className="snl-box-button" onClick={box.button.onPress}>{box.button.label}</button>
    </section>
  );
}

/** Two cards side by side for the intro still, in the table's own art. */
export function SnapStillPair({ a, b }: { a: SnapCard; b: SnapCard }) {
  const id = useSvgId();
  return (
    <svg className="snl-still-pair" viewBox="0 0 390 330" aria-hidden="true">
      <defs>
        <CardPaints id={id} />
      </defs>
      <g style={{ transform: "translate(112px, 162px) rotate(-6.2deg) scale(0.88)" }}><CardFace id={id} card={a} /></g>
      <g style={{ transform: "translate(268px, 164px) rotate(5deg) scale(0.92)" }}><CardFace id={id} card={b} /></g>
    </svg>
  );
}

/**
 * Common Ground (working name; Attention, 11 Dec 2026): the stage, the reveal and the intro example. NOT REGISTERED yet:
 * the second half wires `commonGroundPuzzle` into the registry once "commonground" is a PuzzleType (the props here
 * mirror PuzzleStageProps and PuzzleRevealProps with the puzzle narrowed to CommonGroundPuzzleData).
 *
 * Two cards; tap the one symbol they share (on either card). The phone records every tap on the round clock
 * (`serverNow() − phaseStartedAt`) and sends the whole log as the answer; it walks the same log as the server
 * (replayCommonGround) only to show which pair is up, the lock after a wrong tap and the count. It never sends a count.
 */
import { useEffect, useMemo, useRef, useState } from "react";

import { serverNow } from "@/lib/duel/clock";
import {
  COMMON_GROUND_INTRO_SEED,
  commonGroundLayout,
  commonSymbol,
  dealCommonGround,
  encodeCommonGroundTaps,
  replayCommonGround,
  scoreCommonGround,
  type CommonGroundPuzzleData,
  type CommonGroundTap,
} from "@/lib/duel/commonGround";
import { commonGroundGlyph, commonGroundGlyphName } from "@/lib/duel/commonGroundSymbols";

export interface CommonGroundStageProps {
  puzzle: CommonGroundPuzzleData;
  phaseStartedAt: number;
  now: number;
  locked: boolean;
  onSubmit: (answer: string) => void;
  onDraftAnswer?: (answer: string) => void;
}

export interface CommonGroundRevealProps {
  puzzle: CommonGroundPuzzleData;
  myAnswer: string | null;
}

/** One symbol, drawn at its place on a card of radius 1 (SVG units: the card is 200 across, centred on 0, 0). */
function GlyphMark({ id, x, y, size, turn, onTap, mark }: { id: number; x: number; y: number; size: number; turn: number; onTap?: (() => void) | undefined; mark?: "right" | "wrong" | undefined }) {
  const g = commonGroundGlyph(id);
  const d = size * 200;
  return (
    <g
      transform={`translate(${x * 100 - d / 2} ${y * 100 - d / 2}) rotate(${turn} ${d / 2} ${d / 2}) scale(${d / 100})`}
      onPointerDown={onTap}
      role={onTap ? "button" : "img"}
      aria-label={commonGroundGlyphName(id)}
      data-symbol={id}
      style={{ cursor: onTap ? "pointer" : undefined }}
    >
      {/* A transparent disc behind the glyph, so a tap between its parts still lands on it. */}
      <circle cx={50} cy={50} r={50} fill="transparent" />
      <path d={g.path} fill={`var(--jz-player-${g.colour})`} fillRule="evenodd" />
      {mark ? <circle cx={50} cy={50} r={52} fill="none" stroke={mark === "right" ? "var(--jz-gold)" : "var(--jz-red)"} strokeWidth={8} /> : null}
    </g>
  );
}

function Card({
  puzzle,
  index,
  onTap,
  marks,
  label,
}: {
  puzzle: CommonGroundPuzzleData;
  index: number;
  onTap?: (symbol: number) => void;
  marks?: ReadonlyMap<number, "right" | "wrong">;
  label: string;
}) {
  const places = useMemo(() => commonGroundLayout(puzzle, index), [puzzle, index]);
  return (
    <svg viewBox="-104 -104 208 208" role="group" aria-label={label} data-card={index} style={{ width: "100%", maxWidth: 340, touchAction: "manipulation" }}>
      <circle cx={0} cy={0} r={100} fill="var(--jz-white)" stroke="var(--jz-bg)" strokeWidth={3} />
      {places.map((p) => (
        <GlyphMark key={p.s} id={p.s} x={p.x} y={p.y} size={p.size} turn={p.turn} onTap={onTap ? () => onTap(p.s) : undefined} mark={marks?.get(p.s)} />
      ))}
    </svg>
  );
}

function Stage({ puzzle, phaseStartedAt, locked, onSubmit, onDraftAnswer }: CommonGroundStageProps) {
  const taps = useRef<CommonGroundTap[]>([]);
  const [count, setCount] = useState(0);
  const replay = useMemo(() => replayCommonGround(puzzle, taps.current), [puzzle, count]);
  const sent = useRef(false);

  useEffect(() => {
    if (!locked || sent.current) return;
    sent.current = true;
    onSubmit(encodeCommonGroundTaps(taps.current));
  }, [locked, onSubmit]);

  const tap = (s: number) => {
    if (locked || sent.current) return;
    const last = taps.current[taps.current.length - 1]?.t ?? 0;
    const t = Math.max(last, Math.round(serverNow() - phaseStartedAt));
    if (t < replay.lockedUntil) return; // the lock: an honest phone doesn't send these (the server ignores them anyway)
    taps.current = [...taps.current, { s, t }];
    setCount((n) => n + 1);
    onDraftAnswer?.(encodeCommonGroundTaps(taps.current));
  };

  const i = Math.min(replay.right, puzzle.cards.length - 2);
  const lockedNow = serverNow() - phaseStartedAt < replay.lockedUntil;
  return (
    <div data-common-ground-stage data-locked={lockedNow ? "" : undefined} style={{ display: "grid", gap: 12, justifyItems: "center" }}>
      <p style={{ margin: 0 }} aria-live="polite">
        {replay.right} {replay.right === 1 ? "pair" : "pairs"}
      </p>
      <Card puzzle={puzzle} index={i} onTap={tap} label="Card one" />
      <Card puzzle={puzzle} index={i + 1} onTap={tap} label="Card two" />
    </div>
  );
}

function Reveal({ puzzle, myAnswer }: CommonGroundRevealProps) {
  const taps = useMemo(() => {
    const raw = myAnswer ?? "";
    // Display only: the phone's own walk of its stored log (the stored score is the server's).
    const items = raw.startsWith("cg1:") ? raw.slice(4).split(",").filter(Boolean) : [];
    return items.map((it) => {
      const [s = "0", t = "0"] = it.split("@");
      return { s: Number(s), t: Number(t) };
    });
  }, [myAnswer]);
  const r = replayCommonGround(puzzle, taps, puzzle.timeLimitMs);
  const s = scoreCommonGround(puzzle.fullAt, r.right, r.wrong);
  const i = Math.min(r.right, puzzle.cards.length - 2);
  const shared = commonSymbol(puzzle.cards[i]!, puzzle.cards[i + 1]!);
  return (
    <div data-common-ground-reveal style={{ display: "grid", gap: 8, justifyItems: "center" }}>
      <p style={{ margin: 0 }}>
        {r.right} {r.right === 1 ? "pair" : "pairs"} · {r.wrong} wrong {r.wrong === 1 ? "tap" : "taps"}
      </p>
      <p style={{ margin: 0 }}>
        Pairs {s.pairs} + clean {s.clean} − wrong taps {s.cost}
      </p>
      <Card puzzle={puzzle} index={i} marks={new Map([[shared, "right"]])} label="The pair you reached" />
      <Card puzzle={puzzle} index={i + 1} marks={new Map([[shared, "right"]])} label="Its partner" />
    </div>
  );
}

const INTRO = dealCommonGround(COMMON_GROUND_INTRO_SEED, "normal");

/** The intro's still: the example deal's first pair with the shared symbol ringed. */
export function CommonGroundIntroExample() {
  const shared = commonSymbol(INTRO.cards[0]!, INTRO.cards[1]!);
  const marks = new Map([[shared, "right" as const]]);
  return (
    <div style={{ display: "flex", gap: 8 }}>
      <Card puzzle={INTRO} index={0} marks={marks} label="Example card one" />
      <Card puzzle={INTRO} index={1} marks={marks} label="Example card two" />
    </div>
  );
}

/** Everything the second half registers (with `type`, name, category "attention", clock and instructions). */
export const commonGroundPuzzle = {
  Stage,
  Reveal,
  IntroExample: CommonGroundIntroExample,
};

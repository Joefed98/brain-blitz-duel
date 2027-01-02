/**
 * Trio's stage, reveal and intro example (Dec 2026, trioRev 1), built to the signed gallery (docs/mockups/trio-gallery,
 * rounds 2, 3 and 3b) inside today's puzzle frame: the table centred between the frame's figure and the dock, lit
 * lacquer cards, the dock with the three picked cards and one status line, a red veil and a draining bar while a wrong
 * claim locks the table, and the two in-board finishes (every card lit with a gold thread through the last trio; the
 * table dimmed with a trio still on it ringed in red).
 *
 * The cards are ours: three shapes (a bolt, a wedge, a crest), three colours, three fills (solid, hollow, striped) and
 * the count, one to three marks stacked. Easy keeps the count at one. Colour is never the only signal.
 *
 * The stage records every claim on the round clock ("log1:a.b.c@t,…"), walks them through the same `replayTrio` the
 * server grades with to draw the table, and submits the log when the clock ends or no trio is left to find.
 */
import { sameLockedBoard } from "./sameLockedBoard";
import { inLongRound, roomFor } from "@/lib/duel/longRound";
import { memo, useEffect, useId, useMemo, useRef, useState, type CSSProperties } from "react";

import { serverNow } from "@/lib/duel/clock";
import {
  TRIO_FEATURE_NAMES,
  TRIO_LOG_MAX,
  TRIO_TIME_MS,
  decodeTrioClaims,
  encodeTrioClaims,
  findTrios,
  trioDealOf,
  replayTrio,
  trioDims,
  trioFailedFeatures,
  trioLockMs,
  trioShortRules,
  trioTopFailed,
  trioStart,
  trioTableSize,
  trioTimeLimitMs,
  trioValues,
  type TrioClaim,
  type TrioPuzzleData,
} from "@/lib/duel/trio";
import { useAnswerAsked } from "@/lib/duel/noClockAnswer";
import { trioFull, trioRule, trioRuleOf } from "@/lib/duel/standard/trioRules";
import { useBoardFinish, useFrameFigure, usePuzzleFrameOn } from "@/components/frame/PuzzleFrame";
import { useBeforePaint } from "@/components/puzzles/useBeforePaint";
import { useShownState, useStageState } from "@/lib/duel/stageState";
import { soundCue } from "@/lib/fx/soundCues";
import { claimFinishMoment } from "@/lib/fx/finishMoment";
import { RevealBars, RevealCaption, RevealNumbers, RevealPanel } from "@/components/puzzles/SpeedRevealKit";
import { count, type Achieved } from "@/lib/finish/achieved";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { PlayActions, PlayButton, PlayCount } from "@/components/frame/Placement";
import { CornerButton, LookStage } from "@/components/puzzles/pattern/looks/LookStage";
import { TrioBox } from "@/components/puzzles/pattern/looks/TrioBox";
import { TrioExtras, TrioRail, TrioTable, trioWhyNot, useStill, type TrioTurn } from "@/components/puzzles/pattern/looks/TrioTable";
import { useLookFinish, type LookFinish } from "@/components/puzzles/pattern/looks/useLookFinish";
import { prePatternDec22Pinned } from "@/lib/duel/patternDec22";
import { puzzleRoundEnd } from "@/lib/roundEnd/types";
import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";
import "./trio.css";

export const TRIO_NAME = "Trio";
/** The in-board finishes' lengths: every card lighting up, or the table dimming round the trio still on it. */
const TRIO_WIN_MS = 1800;
const TRIO_LOSS_MS = 2200;
/** The signed finishes from trioRev 2: the last two trios turn over in a wave; the found marks rise and settle. */
const TRIO_LOOK_MS = { win: 3900, loss: 3600 };
/** How long a found trio stays lit gold on the table before its new cards read as new. */
const TRIO_FOUND_MS = 650;

const SHAPE_NAMES = ["bolt", "wedge", "crest"] as const;
const COLOUR_NAMES = ["red", "violet", "cyan"] as const;
const FILL_NAMES = ["solid", "hollow", "striped"] as const;
/** Three colours from the player-colour tokens, far apart under colour-blind simulation. */
const COLOUR_VARS = ["var(--jz-player-2)", "var(--jz-player-4)", "var(--jz-player-7)"] as const;
/**
 * Our own three shapes on a 24 × 24 grid, each drawn to fill its box (round 3b, Joe 18 Dec 2026): a fat bolt, a wedge
 * and a crest. Not SET's diamonds, squiggles or ovals.
 */
const SHAPE_PATHS = ["M7 1h13l-5 8h6L6 23l3-10H3z", "M12 1 23 22H1z", "M3 2h18v10.5c0 4.5-4.5 8-9 10.5-4.5-2.5-9-6-9-10.5z"] as const;

export function trioCardLabel(card: number, easy = false): string {
  const [shape, colour, number, fill] = trioValues(card);
  const n = easy ? 0 : number;
  return `${n + 1} ${COLOUR_NAMES[colour]} ${FILL_NAMES[fill]} ${SHAPE_NAMES[shape]}${n ? "s" : ""}`;
}

/** The failed feature shown after a wrong claim ("Fill does not fit", "Two solid, one striped"). */
export function whyNot(cards: readonly number[]): [string, string] {
  const f = trioFailedFeatures(cards)[0];
  if (f === undefined) return ["Not a trio", ""];
  const names = [SHAPE_NAMES, COLOUR_NAMES, ["one mark", "two marks", "three marks"], FILL_NAMES][f]!;
  const v = cards.map((c) => trioValues(c)[f]!);
  const pair = v.find((x, i) => v.indexOf(x) !== i)!;
  const name = TRIO_FEATURE_NAMES[f]!;
  return [`Not a trio: ${name}`, f === 2 ? `Two have ${names[pair]}, one has ${names[v.find((x) => x !== pair)!]}` : `Two ${names[pair]}, one ${names[v.find((x) => x !== pair)!]}`];
}

/** Even whole pixels, so every mark sits on whole pixels (round 2's crisp marks). */
const even = (v: number) => 2 * Math.floor(v / 2);

/**
 * One mark, drawn in real pixels at its own size: solid is a fill with a light keyline, hollow a 3 px line round an
 * empty middle, striped a 3 px line with four bold bars (about a ninth of the mark each). No blur, glow or shadow.
 */
export function TrioMark({ shape, colour, fill, px }: { shape: number; colour: number; fill: number; px: number }) {
  const id = useId().replace(/:/g, "");
  const d = SHAPE_PATHS[shape]!;
  const c = COLOUR_VARS[colour]!;
  const sc = px / 24;
  const line = (w: number, stroke: string) => ({
    stroke,
    strokeWidth: w,
    vectorEffect: "non-scaling-stroke" as const,
    strokeLinejoin: "miter" as const,
    strokeMiterlimit: 6,
  });
  const bw = Math.max(2, Math.round(px / 11));
  return (
    <svg className="trio-mark" viewBox={`0 0 ${px} ${px}`} width={px} height={px} aria-hidden="true">
      {fill === 0 ? (
        <g transform={`scale(${sc})`}>
          <path d={d} fill={c} {...line(1.5, `color-mix(in srgb, ${c} 55%, #fff)`)} />
        </g>
      ) : fill === 1 ? (
        <g transform={`scale(${sc})`}>
          <path d={d} fill="none" {...line(3, c)} />
        </g>
      ) : (
        <>
          <defs>
            <clipPath id={`tc${id}`}>
              <path transform={`scale(${sc})`} d={d} />
            </clipPath>
          </defs>
          <g clipPath={`url(#tc${id})`}>
            {[0, 1, 2, 3].map((k) => (
              <rect key={k} x={0} width={px} y={Math.round(((k + 0.5) * px) / 4) - Math.floor(bw / 2)} height={bw} fill={c} shapeRendering="crispEdges" />
            ))}
          </g>
          <g transform={`scale(${sc})`}>
            <path d={d} fill="none" {...line(3, c)} />
          </g>
        </>
      )}
    </svg>
  );
}

/** A card's face: one to three marks stacked, `px` each. */
function Face({ card, px }: { card: number; px: number }) {
  const [shape, colour, number, fill] = trioValues(card);
  return (
    <>
      {Array.from({ length: number + 1 }, (_, i) => (
        <TrioMark key={i} shape={shape} colour={colour} fill={fill} px={px} />
      ))}
    </>
  );
}

export type TrioCardState = "sel" | "found" | "bad" | "dim" | "glow" | "hint";

export function TrioCardFace({
  card,
  px,
  state,
  onPick,
  index,
  easy = false,
}: {
  card: number | null;
  px: number;
  state?: TrioCardState | undefined;
  onPick?: (() => void) | undefined;
  index?: number;
  easy?: boolean;
}) {
  if (card === null) return <div className="trio-card" data-empty="" aria-hidden="true" />;
  return (
    <button
      type="button"
      className="trio-card"
      data-state={state ?? undefined}
      data-selected={state === "sel" ? "true" : "false"}
      data-trio-card={index ?? ""}
      aria-pressed={state === "sel"}
      aria-label={trioCardLabel(card, easy)}
      onPointerDown={onPick}
    >
      <Face card={card} px={px} />
      {state === "found" ? (
        <span className="trio-ck" aria-hidden="true">
          <svg viewBox="0 0 16 16">
            <path d="M3 8.5 6.5 12 13 4.5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
      ) : state === "bad" ? (
        <span className="trio-xx" aria-hidden="true">
          ×
        </span>
      ) : null}
    </button>
  );
}

/** A dock slot: the card's first mark and, when it shows two or three, its count. */
function Slot({ card, bad }: { card: number | null; bad?: boolean }) {
  if (card === null) return <div className="trio-sl" />;
  const [shape, colour, number, fill] = trioValues(card);
  return (
    <div className="trio-sl" data-on={bad ? "bad" : "on"}>
      <TrioMark shape={shape} colour={colour} fill={fill} px={bad ? 24 : 28} />
      {number ? <i className="trio-cnt">{number + 1}</i> : null}
    </div>
  );
}

/** The table's card size for the room the board has: as tall as it allows, up to 1.25 times the width (the gallery's sizes). */
export function trioCardSize(boardW: number, boardH: number, slots: number, easy: boolean) {
  const gap = 10;
  const rows = Math.ceil(slots / 3);
  const w = easy ? Math.round(boardW * 0.84) : boardW - 20;
  const cw = (w - 2 * gap) / 3;
  const ch = Math.max(40, Math.min(cw * 1.25, (boardH - 8 - (rows - 1) * gap) / rows));
  const mg = 2;
  const ms = even(Math.min(cw * 0.5, (ch * 0.94 - 2 * mg) / 3));
  return { cw: even(cw), ch: even(ch), gap, mg, ms, rows };
}

function TrioStage({ puzzle, phaseStartedAt, roundNow = serverNow, locked, onSubmit, onDraftAnswer, stateKey }: PuzzleStageProps) {
  const deal = trioDealOf(puzzle);
  const key = deal ? `${phaseStartedAt}:${deal.deck.slice(0, 6).join(",")}` : "";
  // The round's claims live outside the component (a room update cannot reset them); a stage with no round key keeps its own.
  const localKey = useId();
  const [claims, setClaims] = useStageState<TrioClaim[]>(stateKey ?? `trio-local:${localKey}`, `trioClaims:${key}`, () => []);
  const submitted = useRef("");
  const clock = () => roundNow() - phaseStartedAt;
  const [picked, setPicked] = useShownState<number[]>(stateKey, "picked", []);
  const [t, setT] = useState(clock);
  const [finish, setFinish] = useState<"win" | "loss" | null>(null);
  const board = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 340, h: 440 });

  useBeforePaint(() => {
    const el = board.current;
    if (!el) return;
    const measure = () => {
      const w = Math.round(el.clientWidth);
      const h = Math.round(el.clientHeight);
      if (w > 0 && h > 0) setSize((s) => (s.w === w && s.h === h ? s : { w, h }));
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [key]);

  useEffect(() => setPicked([]), [key]);

  const replay = useMemo(() => (deal ? replayTrio(deal, claims) : null), [deal, claims]);
  const limit = deal ? trioTimeLimitMs(deal) : 0;
  const dims = deal ? trioDims(deal) : 4;
  const slots = deal ? trioTableSize(deal) : 12;
  const easy = deal?.level === "easy";
  const rule = deal ? trioRuleOf(deal) : trioRule(undefined);
  const full = !!deal && !!replay && trioShortRules(deal) && trioFull(deal, replay.found.map((f) => f.t));
  // The board is done early when no trio is left (the first rules) or nothing more can be won (trioRev 2's 200).
  const dry = !!replay && (full || findTrios(replay.state.table, dims).length === 0);
  const lastClaim = claims[claims.length - 1];
  const lastOutcome = replay?.outcomes[replay.outcomes.length - 1];
  const foundUntil = lastClaim && lastOutcome === "found" ? lastClaim.t + TRIO_FOUND_MS : 0;

  // The clock re-draws only when what is shown changes: each second, the lock's drain (in tenths) and a found trio's light.
  const shownKey = useRef("");
  useEffect(() => {
    let raf = 0;
    const frame = () => {
      const now = clock();
      const lockLeft = replay ? Math.max(0, replay.lockedUntil - now) : 0;
      const next = `${Math.floor(now / 1000)}|${Math.ceil(lockLeft / 100)}|${now < foundUntil ? 1 : 0}|${now >= limit ? 1 : 0}`;
      if (next !== shownKey.current) {
        shownKey.current = next;
        setT(now);
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [phaseStartedAt, roundNow, key, replay, foundUntil, limit]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (deal) onDraftAnswer?.(encodeTrioClaims(claims));
  }, [claims]); // eslint-disable-line react-hooks/exhaustive-deps

  // The clock ran out, or no trio is left to find: send the log once.
  useEffect(() => {
    if (!deal || locked || submitted.current === key || !(t >= limit || dry)) return;
    submitted.current = key;
    onSubmit(encodeTrioClaims(claims));
  }, [t, dry, locked, key]); // eslint-disable-line react-hooks/exhaustive-deps

  /** Done (a no-clock round only, once the goal is reached): the log as it stands. */
  const finishRound = () => {
    if (!deal || locked || submitted.current === key) return;
    submitted.current = key;
    onSubmit(encodeTrioClaims(claims));
  };

  // The goal reached: one cue, once a round.
  const goalCue = useRef("");
  const foundN = replay?.found.length ?? 0;
  useEffect(() => {
    if (foundN >= rule.goal && goalCue.current !== key) {
      goalCue.current = key;
      soundCue("trio.goal");
    }
  }, [foundN]); // eslint-disable-line react-hooks/exhaustive-deps

  // The finish on the board (the frame's WIN / LOSS): every card lights up, or the table dims round a trio still on it.
  // trioRev 2 plays the signed finish instead (looks/TrioTable.tsx).
  const looks = !!deal && trioShortRules(deal);
  const ending = useLookFinish("trio", !looks);
  useBoardFinish(
    looks
      ? {}
      : {
          replacesTally: true,
          win: ({ reduced }) => {
            setFinish("win");
            soundCue("trio.finish");
            return reduced ? 240 : TRIO_WIN_MS;
          },
          loss: ({ reduced }) => {
            setFinish("loss");
            soundCue("trio.fail");
            return reduced ? 240 : TRIO_LOSS_MS;
          },
        },
  );

  const over = deal ? t >= limit || dry : false;
  const reached = foundN >= rule.goal;
  const outcome: "win" | "loss" | null = ending?.kind ?? finish ?? (over ? (reached ? "win" : "loss") : null);
  // A round that runs dry short of the goal draws its loss on the board itself: the round's finish is claimed for it.
  const lossPlayed = useRef("");
  useEffect(() => {
    if (looks || outcome !== "loss" || finish || !deal || lossPlayed.current === key) return;
    lossPlayed.current = key;
    claimFinishMoment("trio", TRIO_LOSS_MS);
    soundCue("trio.fail");
  }, [outcome, finish, deal, key]);

  const wrong = replay?.wrongAt.length ?? 0;
  const beyond = Math.max(0, foundN - rule.goal);
  const figure = !deal || looks
    ? null
    : {
        value: foundN,
        of: rule.goal,
        unit: "trios",
        ...(outcome === "loss" ? { tone: "warn" as const } : reached ? { tone: "gold" as const } : {}),
        ...(reached ? { sub: beyond ? `${beyond} beyond the goal` : "Goal reached" } : wrong ? { sub: `${wrong} wrong ${wrong === 1 ? "claim" : "claims"}` } : {}),
      };
  const inSlot = useFrameFigure(figure);
  const frameOn = usePuzzleFrameOn();
  const still = useStill(ending);

  if (!deal || !replay) return null;

  const lockLeft = Math.max(0, replay.lockedUntil - t);
  const lockedNow = lockLeft > 0 && !over;
  const table = replay.state.table;
  // Inside the frame the table leaves the figure slot its room (72 px and its two 8 px gaps, with the tray's pads), so the
  // one big figure always shows above it (the frame reads the cards with their shadows); the fallback line, when it shows, takes its own 30 px.
  const L = trioCardSize(size.w, Math.max(160, size.h - (frameOn ? 124 : 0) - (inSlot ? 0 : 30)), slots, easy);

  const pick = (slot: number) => {
    if (locked || over || lockLeft > 0 || table[slot] === null || table[slot] === undefined) return;
    const next = picked.includes(slot) ? picked.filter((s) => s !== slot) : [...picked, slot];
    if (next.length < 3) {
      setPicked(next);
      soundCue("trio.pick");
      return;
    }
    // The third card claims: stamped on the round clock, never earlier than the claim before.
    const stamp = Math.max(Math.round(clock()), lastClaim?.t ?? 0);
    if (stamp < 0 || claims.length >= roomFor(TRIO_LOG_MAX)) return;
    const sorted = [...next].sort((a, b) => a - b) as [number, number, number];
    const nextLog = [...claims, { slots: sorted, t: stamp }];
    const after = replayTrio(deal, nextLog);
    setClaims(nextLog);
    setPicked([]);
    soundCue(after.outcomes[after.outcomes.length - 1] === "found" ? "trio.found" : "trio.wrong");
    setT(clock());
  };

  // What each slot shows: the last wrong claim's cards while locked; the last trio's new cards lit gold a moment; the
  // finishes. A wrong claim leaves the table as it was, so its cards are still on their slots.
  const lastWrong = lockedNow && lastClaim && lastOutcome === "wrong" ? new Set<number>(lastClaim.slots) : null;
  const lastFound = replay.found[replay.found.length - 1];
  const freshFound = lastFound && t < foundUntil && !outcome ? new Set<number>(lastFound.slots) : null;
  const hintTrio = outcome === "loss" ? (findTrios(table, dims)[0] ?? null) : null;
  const winTrio = outcome === "win" && lastFound ? new Set<number>(lastFound.slots) : null;
  const stateOf = (slot: number): TrioCardState | undefined => {
    if (winTrio) return winTrio.has(slot) ? "found" : "glow";
    if (outcome === "loss") return hintTrio?.includes(slot) ? "hint" : "dim";
    if (lastWrong?.has(slot)) return "bad";
    if (freshFound?.has(slot)) return "found";
    if (picked.includes(slot)) return "sel";
    return undefined;
  };

  if (looks) {
    // The win turns over the last two trios on the slots they were claimed from, each showing the tile that made it.
    const turns = new Map<number, TrioTurn>();
    const [before, last] = [replay.found[replay.found.length - 2], lastFound];
    if (before) [...before.slots].forEach((slot, k) => turns.set(slot, { card: before.cards[k]!, last: false, k }));
    if (last) [...last.slots].forEach((slot, k) => turns.set(slot, { card: last.cards[k]!, last: true, k: k + 3 }));
    const why = lastWrong ? lastClaim!.slots.map((s) => table[s]!) : null;
    const idle = locked || over || lockLeft > 0 || !!ending || picked.length === 0;
    return (
      <LookStage
        data-ending={ending?.kind}
        look="trio"
        data-trio-stage=""
        data-trio-outcome={outcome ?? ""}
        data-trio-lock={lockedNow ? "true" : "false"}
        wall={<div className="tr-felt" data-mood={ending?.kind} />}
        count={
          <PlayCount>
            {why ? (
              <span>{trioWhyNot(why, trioFailedFeatures(why)[0] ?? 0)}</span>
            ) : (
              <>
                <span aria-label={`${foundN} of ${rule.goal} trios${beyond ? `, ${beyond} extra` : ""}`}>
                  Trios {Math.min(foundN, rule.goal)} / {rule.goal}
                </span>
                <TrioExtras n={beyond} of={rule.extrasFullAt} />
              </>
            )}
          </PlayCount>
        }
        actions={
          ending ? (
            ending.kind === "loss" ? <TrioRail found={foundN} goal={rule.goal} extras={rule.extrasFullAt} still={still} /> : null
          ) : (
            <PlayActions>
              <CornerButton icon="undo" label="Put back the last tile" disabled={idle} onClick={() => setPicked((p) => p.slice(0, -1))} />
              {/* No clock to end the round: once the goal is reached the player ends it. */}
              {inLongRound() && reached ? <PlayButton tone="gold" data-trio-done="" disabled={locked || over || lockLeft > 0} onClick={finishRound}>Done</PlayButton> : null}
              <CornerButton icon="reset" label="Put all tiles back" disabled={idle} onClick={() => setPicked([])} />
            </PlayActions>
          )
        }
      >
        <TrioTable
          table={table}
          easy={easy}
          turns={turns}
          close={foundN === rule.goal - 1}
          finish={ending}
          still={still}
          onPick={pick}
          stateOf={(slot) => (lastWrong?.has(slot) ? "wrong" : picked.includes(slot) ? "picked" : freshFound?.has(slot) ? "new" : undefined)}
        />
      </LookStage>
    );
  }

  // The dock: the picked cards and one status line.
  const dockCards: (number | null)[] = lastWrong
    ? lastClaim!.slots.map((s) => table[s] ?? null)
    : freshFound
      ? lastFound!.cards
      : outcome === "loss" && hintTrio
        ? hintTrio.map((s) => table[s] ?? null)
        : outcome === "win" && lastFound
          ? lastFound.cards
          : picked.map((s) => table[s] ?? null);
  const goalAt = replay.found.length >= rule.goal ? replay.found[rule.goal - 1]!.t : null;
  const short = Math.max(0, rule.goal - foundN);
  const [head, line] =
    outcome === "win"
      ? [goalAt !== null ? `Goal of ${rule.goal} reached at ${(goalAt / 1000).toFixed(1)} s` : `Goal of ${rule.goal} reached`, `${foundN} trios · ${wrong} wrong ${wrong === 1 ? "claim" : "claims"}`]
      : outcome === "loss"
        ? [dry ? "No trios left" : "The trios held", hintTrio ? `${short} short of the goal · this trio was still on the table` : `${short} short of the goal`]
        : lastWrong
          ? trioShortRules(deal)
            ? whyNot(lastClaim!.slots.map((s) => table[s]!))
            : ["Not a trio", `Locked ${Math.ceil(lockLeft / 1000)} s · cards marked × did not fit`]
          : freshFound
            ? ["Trio!", `${foundN} of ${rule.goal}${reached ? " · goal reached" : ""}`]
            : picked.length === 0
              ? reached
                ? ["Keep going", "Every trio past the goal scores extra"]
                : ["Pick three cards", "Each feature all the same or all different"]
              : [`${picked.length} of 3 picked`, "Tap a picked card to put it back"];
  const tone = outcome === "win" || freshFound ? "gold" : outcome === "loss" || lastWrong ? "lock" : undefined;

  const centres = (s: readonly number[]) =>
    s.map((i) => ({ x: (i % 3) * (L.cw + L.gap) + L.cw / 2, y: Math.floor(i / 3) * (L.ch + L.gap) + L.ch / 2 }));
  const tableW = 3 * L.cw + 2 * L.gap;
  const tableH = L.rows * L.ch + (L.rows - 1) * L.gap;
  const thread = winTrio ? `M${centres([...winTrio]).map((c) => `${c.x} ${c.y}`).join(" L")}` : "";
  const vars = { "--cw": `${L.cw}px`, "--ch": `${L.ch}px`, "--gap": `${L.gap}px`, "--mg": `${L.mg}px`, "--ms": `${L.ms}px` } as CSSProperties;

  return (
    <div className="trio-stage" data-stage-column="trio" data-frame={frameOn ? "" : undefined} data-trio-stage="" data-trio-outcome={outcome ?? ""}>
      <div className="trio-board" data-game-arena="tall">
        <div ref={board} className="trio-play">
          {/* The fallback line sits right above the table, so the frame measures the board as one block. */}
          {!inSlot ? (
            <div className="trio-twin" data-figure-twin="" aria-live="polite">
              Trios {foundN}/{rule.goal} · Wrong {wrong}
            </div>
          ) : null}
          <div className="trio-table" data-trio-table="" data-lock={lockedNow ? "" : undefined} data-slots={slots} style={vars}>
            {Array.from({ length: slots }, (_, slot) => (
              <TrioCardFace key={slot} index={slot} card={table[slot] ?? null} px={L.ms} state={stateOf(slot)} easy={easy} onPick={() => pick(slot)} />
            ))}
            {lockedNow ? (
              <div className="trio-veil" aria-hidden="true">
                <i style={{ width: `${Math.round((lockLeft / trioLockMs(deal)) * 100)}%` }} />
              </div>
            ) : null}
            {thread ? (
              <svg className="trio-thread" viewBox={`0 0 ${tableW} ${tableH}`} aria-hidden="true">
                <path d={thread} className="trio-thread-glow" />
                <path d={thread} className="trio-thread-line" />
              </svg>
            ) : null}
          </div>
        </div>
      </div>
      <div className="trio-dock" data-game-controls="status" data-trio-lock="" data-locked={lockedNow ? "true" : "false"} data-tone={tone} aria-live="polite">
        <div className="trio-slots">
          {[0, 1, 2].map((i) => (
            <Slot key={i} card={dockCards[i] ?? null} bad={tone === "lock"} />
          ))}
        </div>
        <div className="trio-tx">
          <b>{head}</b>
          <span>{line}</span>
        </div>
        {lockedNow ? <div className="trio-drain" style={{ width: `${Math.round((lockLeft / trioLockMs(deal)) * 100)}%` }} /> : null}
      </div>
    </div>
  );
}

/** A fixed example for the round intro: one trio (same shape and fill, all different colours, one, two and three marks). */
/** card = shape + 3 colour + 9 number + 27 fill: shape 0 (bolt), colours 0/1/2, numbers 1/2/3, fill 0 (solid). */
export const TRIO_EXAMPLE_CARDS: readonly number[] = [0, 12, 24];

const EXAMPLE_VARS = { "--cw": "72px", "--ch": "90px", "--gap": "10px", "--mg": "2px", "--ms": "26px" } as CSSProperties;

function TrioIntroExample() {
  if (!prePatternDec22Pinned())
    return (
      <div className="trio-example" data-trio-example="">
        <div className="tr-example">
          <TrioTable table={TRIO_EXAMPLE_CARDS} easy={false} stateOf={() => "picked"} />
        </div>
        <span>A trio: the same shape and fill, all different colours, one, two and three marks.</span>
      </div>
    );
  return (
    <div className="trio-example" data-trio-example="">
      <div className="trio-table" style={EXAMPLE_VARS}>
        {TRIO_EXAMPLE_CARDS.map((c, i) => (
          <TrioCardFace key={i} card={c} px={26} index={i} state="sel" />
        ))}
      </div>
      <span>A trio: the same shape and fill, all different colours, one, two and three marks.</span>
    </div>
  );
}

/** The answer of a no-clock round: the table as the player left it with one trio on it picked out, as a timed loss shows one. */
function TrioAnswer({ puzzle, answer, compact = false }: { puzzle: TrioPuzzleData; answer: string; compact?: boolean }) {
  const dims = trioDims(puzzle);
  const { table } = replayTrio(puzzle, answer.startsWith("log1:") ? decodeTrioClaims(answer, trioTimeLimitMs(puzzle)).claims : []).state;
  const trio: readonly number[] = findTrios(table, dims)[0] ?? [];
  return (
    <div data-trio-answer={trio.join(",")} style={{ width: "100%" }}>
      <div style={{ width: "100%", maxWidth: compact ? "min(260px, 36dvh)" : 300, marginInline: "auto", aspectRatio: "3 / 4" }}>
        <TrioTable table={table} easy={puzzle.level === "easy"} still stateOf={(slot) => (trio.includes(slot) ? "picked" : undefined)} />
      </div>
      <RevealCaption>{trio.length ? "One trio on your table" : "No trio was left on your table"}</RevealCaption>
    </div>
  );
}

function TrioReveal({ puzzle: stored, myAnswer, myExtra }: PuzzleRevealProps) {
  const asked = useAnswerAsked();
  const puzzle = trioDealOf(stored);
  if (!puzzle) return null;
  const rule = trioRuleOf(puzzle);
  if (asked) return <TrioAnswer puzzle={puzzle} answer={myAnswer ?? ""} />;
  let foundAt = myExtra?.["foundAt"] as number[] | undefined;
  let wrongAt = myExtra?.["wrongAt"] as number[] | undefined;
  if (!Array.isArray(foundAt) || !Array.isArray(wrongAt)) {
    const log = myAnswer?.startsWith("log1:") ? decodeTrioClaims(myAnswer, trioTimeLimitMs(puzzle)).claims : [];
    const r = replayTrio(puzzle, log);
    foundAt = r.found.map((f) => f.t);
    wrongAt = r.wrongAt;
  }
  const failed = myExtra?.["failed"] as number[][] | undefined;
  const top = trioShortRules(puzzle) && Array.isArray(failed) ? trioTopFailed(failed) : null;
  const goalAt = foundAt.length >= rule.goal ? foundAt[rule.goal - 1]! : null;
  const gaps = foundAt.map((t, i) => t - (foundAt![i - 1] ?? 0));
  const slowest = Math.max(1, ...gaps);
  return (
    <>
      <RevealNumbers
        testId="trio"
        items={[
          { id: "found", label: "Trios / goal", value: `${foundAt.length}/${rule.goal}`, tone: foundAt.length >= rule.goal ? "good" : "gold" },
          { id: "goal", label: `Goal of ${rule.goal}`, value: goalAt !== null ? `${(goalAt / 1000).toFixed(1)} s` : "Not reached", ...(goalAt === null ? { tone: "warn" as const } : {}) },
          { id: "wrong", label: "Wrong picks", value: wrongAt.length, ...(wrongAt.length > 0 ? { tone: "warn" as const } : { tone: "good" as const }) },
        ]}
      />
      {top !== null ? <RevealCaption>Your wrong picks failed most on {TRIO_FEATURE_NAMES[top]}</RevealCaption> : null}
      {goalAt === null ? <TrioAnswer puzzle={puzzle} answer={myAnswer ?? ""} compact /> : (
        <RevealPanel title="Time to each trio" testId="trio">
          <RevealBars
            testId="trio"
            label="Your trios"
            bars={gaps.map((ms, i) => ({
              share: Math.max(0.06, 1 - ms / (slowest * 1.1)),
              text: `${(ms / 1000).toFixed(1)}`,
              tone: ms < 5_000 ? ("gold" as const) : ms < 9_000 ? ("good" as const) : ("slow" as const),
              label: `Trio ${i + 1} - ${(ms / 1000).toFixed(1)} s`,
            }))}
          />
          <RevealCaption>Taller is quicker · seconds since the one before</RevealCaption>
        </RevealPanel>
      )}
    </>
  );
}

/** Stage 12's shared finish in plain words: the trios found ("7 of 10 trios"), from the same replay the server runs. */
function achieved(puzzle: unknown, answer: string): Achieved | null {
  const deal = trioDealOf(puzzle);
  if (!deal) return null;
  const log = answer?.startsWith("log1:") ? decodeTrioClaims(answer, trioTimeLimitMs(deal)).claims : [];
  return count(replayTrio(deal, log).found.length, deal.goal, "trios");
}

/** Everything a PuzzleDefinition needs but key, category ("pattern") and generate. */
export const trioPuzzleParts = {
  name: TRIO_NAME,
  timeLimitMs: TRIO_TIME_MS,
  /** Graded from the claim log, so any answer "passes" check(); the score is the server's. */
  check: () => true,
  revealHeading: "Your trios",
  achieved,
  IntroExample: TrioIntroExample,
  Stage: memo(TrioStage, sameLockedBoard),
  Reveal: TrioReveal,
  roundEnd: puzzleRoundEnd({
    finishMs: TRIO_LOOK_MS,
    Box: TrioBox,
    // The claims are handed in as the clock runs out, so a loss here is always the clock's.
    outcome: (end) => (end.correct === null ? null : end.correct ? { result: "win" } : { result: "loss", cause: "clock" }),
  }),
};

/** Trio's registry entry (the second half, Dec 2026). The deal is generate.server.ts's `generateTrio(gameSeed, level)`. */
export const trioPuzzle: PuzzleDefinition = {
  ...trioPuzzleParts,
  key: "trio",
  name: gameDisplayName("trio"),
  category: "pattern",
  generate: () => ({ type: "trio", trioRev: 1, goal: 10, deck: [] }),
};

export { TrioStage, TrioReveal, TrioIntroExample, trioStart };
export type { TrioPuzzleData };

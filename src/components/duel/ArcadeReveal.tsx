import { GameReveal } from "@/components/duel/GameParts";
import { FactTiles, RevealScreen } from "./RevealScreen";
import { RUN_SUMMARY_TYPES } from "@/lib/duel/runSummary";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Button } from "@/design/components";
import { usePerfectBurst } from "@/lib/fx/useSignature";
import { queueVoice } from "@/lib/sound";

import { ArcadeCelebration, CelebrationHeadline, type CelebrationKind } from "@/components/duel/ArcadeCelebration";
import { WaitingLine } from "@/components/duel/Dots";
import { arcadeWorldOf } from "@/lib/arcade/arcadeFxGames.renderer";
import { arcadeRoomBest, recordArcadeRoomBest, runKey } from "@/lib/fx/arcadeBest";
import { meterLine } from "@/lib/results/meter";
import { ArcMeter } from "@/components/results/ArcMeter";
import { useArcColour } from "@/components/results/useArcColour";
import { FitText } from "@/components/app/FitText";
import { BAND_ARC_SHORT, BAND_ARC_TALL } from "@/lib/results/meter";
import { SHORT_REVEAL_QUERY } from "@/lib/results/shortReveal";
import { useRevealSequence } from "@/components/results/useRevealSequence";
import { TierReel } from "@/components/results/TierReel";
import { topTier } from "@/lib/results/tiers";
import { SEQUENCE } from "@/lib/results/timings";
import { CLAY_FREE_EMPTY_SHOTS, CLAY_REV_BANDS } from "@/lib/arcade/clayShoot";
import type { ArcadeRevealData } from "@/lib/arcade/reveal";
import type { PuzzleData } from "@/lib/duel/types";

/** The reveal meter's full sizes (practice, rooms) and the smallest a room's arc may fit down to (stage 4 PR 4.1). */
/** The smallest the band arc gives way to in a room's folded reveal (a slim band arc from 111 px down). */
const ARC_FIT_MIN = 88;
import type { PlayerLook } from "@/lib/duel/playerLook";

import { ArcadeScoreChart } from "./ArcadeScoreChart";
import { RaceLanes } from "@/components/results/RaceLanes";
import { useAutoRoomView, useRoomArrival } from "@/components/results/useAutoRoomView";
import { RACE_LANES_FROM } from "@/lib/duel/raceLanes";
import { StrategyRunSummary } from "./StrategyRunSummary";
import { revealScoreLabel } from "@/lib/duel/comebacks";
import { BreakdownPlay, RevealBreakdownRows } from "./RevealBreakdown";
import { BreakdownSheet } from "@/components/results/BreakdownSheet";
import { useRevealWide, WIDE_ARC } from "@/lib/results/revealLayout";
import { RetroRunSummary } from "./RetroRunSummary";
import { GameRunPicture, useHasRunPicture } from "./GameParts";
import { moonHitsLine } from "@/lib/duel/moonRevealHits";
import { CardsRevealPicture, CARDS_REVEAL_TYPES } from "./CardsRevealPicture";
import { hasRunSummary, RunSummary } from "./runSummary";
import { poolFoulReasons, poolRunEvents } from "@/lib/arcade/poolRunEvents";
import { puzzleLevel } from "@/lib/levels/levels";
import { COST_LINE, PENALTY_LINE, overchargeSplit, realFullClear, statRepeatsPart, summaryText, breakdownRows, foldedLine, namedFoulLine } from "@/lib/duel/revealBreakdown";
import { bandStdLines, standardPartLabels } from "@/lib/duel/arcadeBandStd";

/** One player in the room for the reveal chart. `reveal` and `score` are null until their result lands. */
export interface RevealPlayer {
  slot: number;
  name: string;
  isMe: boolean;
  reveal: ArcadeRevealData | null;
  /** The server's stored round score (round_results.score, or the reveal's progress entry). */
  score: number | null;
  /** Their colour and icon (playerLook.ts); practice has none and draws the first colour. */
  look?: PlayerLook | undefined;
}

interface ArcadeRevealProps {
  /**
   * Stage 4 PR 4.3: play the reveal sequence (the arc charging with its holds, the tiers and their living words, the
   * score's settle, the chip's glide), decided by AnswerReveal (celebrations on, a fresh reveal, no reduced motion or
   * Battery saver, the room's time). Off: the screen exactly as before.
   */
  sequence?: boolean;
  /** The game's own visual summary of the run (PuzzleDefinition.arcadeSummary), under the breakdown. */
  summaryVisual?: ReactNode;
  /** The reveal screen's header row (AnswerReveal's `data-reveal-head`), drawn in the template's header slot (G1). */
  header?: ReactNode;
  /** Practice's stars and new best (AnswerReveal's RevealPayoff), at the top of the score card. */
  aboveScore?: ReactNode;
  puzzle: PuzzleData;
  myAnswer: string | null;
  /** round_results.score for this player; null until the server has stored it. */
  myScore: number | null;
  /** round_results.extra.reveal for this player, built by the server replay. */
  myReveal: ArcadeRevealData | null;
  players: RevealPlayer[];
  nearMissLine?: string | null;
  /** Practice passes its own device-best verdict; rooms leave it out and use the room record. */
  personalBest?: boolean | undefined;
  /** Identifies this run for the room best record (one verdict per run). */
  round?: number | undefined;
  /** Stored costs shown as extra rows under the tiles (storedCostRows); never recomputed. */
  costRows?: ArcadeRevealData["tiles"] | undefined;
  /**
   * Practice (3 Nov 2026): the breakdown open with this device's best, and no chart (it would hold one dot).
   * Rooms keep the chart and open the breakdown from "See breakdown".
   */
  practice?: boolean | undefined;
  /** Practice: this device's best for the game under today's stamps, if any. */
  best?: number | null | undefined;
}

/**
 * Rows for costs the server stored beside the reveal (round_results.extra), read as
 * stored and never recomputed: Pull! clayRev 4's empty shots and their cost (#53).
 * Rounds without the stored fields get no rows.
 */
export function storedCostRows(
  type: string,
  extra: Record<string, unknown> | null | undefined,
  clayRev?: number,
): ArcadeRevealData["tiles"] {
  if (type !== "clayshoot" || !extra) return [];
  const empty = extra["emptyShots"];
  const cost = extra["emptyShotCost"];
  if (typeof empty !== "number" || typeof cost !== "number") return [];
  return [
    { label: `Hit nothing (${CLAY_FREE_EMPTY_SHOTS} free)`, value: String(empty) },
    // clayRev 7: the cost comes off the total before its curve, not off the score.
    { label: (clayRev ?? 0) >= CLAY_REV_BANDS ? "Empty-shot cost (total)" : "Empty-shot cost", value: cost > 0 ? `−${cost}` : "0" },
  ];
}

/**
 * The words a stored breakdown line uses for the fact a tile shows, by tile label. A tile
 * is left out only when a stored line states its exact value next to one of these words
 * ("8 / 10 barriers", "Boss destroyed", "time bonus +12"); labels not listed always show.
 */
const TILE_WORDS: Record<string, string> = {
  Barriers: "barriers?",
  Blocks: "blocks?",
  "Perfect drops": "perfect",
  Perfects: "perfect",
  Buckets: "buckets?",
  Darts: "darts?",
  "Gold hits": "gold(?: hits?)?",
  Targets: "targets?",
  "All hits": "hits?",
  Chillies: "chillies|chilli",
  Atoms: "atoms?",
  "Lives lost": "lives? lost",
  "Lanes crossed": "lanes?",
  "Crossings completed": "crossings?",
  Saucers: "saucers?",
  "Armour hits": "armour hits?",
  Boss: "boss",
  Levels: "levels?",
  Leaves: "leaves?",
  Mazes: "mazes?",
  "Marbles home": "marbles? home|home",
  "Birds hit": "birds? hit",
  Correct: "correct",
  Wrong: "wrong",
  "Time bonus": "time bonus",
  "Buses through": "buses?",
  "Ambulances through": "ambulances?",
  "Gave up": "gave up",
  Overflowed: "overflowed at",
};

/** Tiles holding a run time ("60 s"), left out when a line gives the same time or says the run lasted. */
const TIME_LABELS = new Set(["Survived", "Crashed at"]);

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function tileInLines(tile: ArcadeRevealData["tiles"][number], lines: string[]): boolean {
  if (TIME_LABELS.has(tile.label)) {
    const seconds = /^(\d+(?:\.\d+)?) s$/.exec(tile.value);
    if (!seconds) return false;
    const value = Number(seconds[1]);
    return lines.some(
      (line) =>
        [...line.matchAll(/(?<![\d.])(\d+(?:\.\d+)?) s\b/g)].some((m) => Number(m[1]) === value) ||
        (tile.label === "Survived" && value === 60 && /^Lasted the minute\b/.test(line)),
    );
  }
  const words = TILE_WORDS[tile.label];
  if (!words || !tile.value) return false;
  const value = escape(tile.value);
  const outOf = /^\d+$/.test(tile.value) ? "(?: / \\d+)?" : "";
  const valueFirst = new RegExp(`(?<![\\d.,+−-])${value}${outOf} (?:${words})(?![a-z])`, "i");
  const wordsFirst = new RegExp(`(?<![a-z])(?:${words})[: ]+\\+?${value}(?![\\d.a-z])`, "i");
  return lines.some((line) => valueFirst.test(line) || wordsFirst.test(line));
}

/**
 * What the reveal shows of the stored summary, each fact once: the stored lines less a
 * "Total → N" that only repeats the big stored score, and the stored tiles less any whose
 * value a stored line already states. Display only: it filters the stored strings and
 * never recomputes a number.
 */
/** A stored line led by the internal word "Core" ("Core 112 / 150", "Core: …"): SCORE_JARGON's word, never shown. */
const CORE_LABEL = /^core(?=\s*[:\d])/i;

/**
 * The stored lines and tiles the reveal shows. `firstPart` is the game's own plain name for its first part
 * (standardPartLabels): a line led by "Core" reads with that name instead ("Holes 112 of 150", answer reveal PR 3, the
 * no-jargon rule), or "Score" where the game has none. Display only: the stored strings are never changed.
 */
export function revealShown(reveal: ArcadeRevealData, score: number | null, firstPart?: string): { lines: string[]; tiles: ArcadeRevealData["tiles"] } {
  const lines = reveal.lines
    .filter((line) => score === null || line !== `Total → ${score}`)
    .map((line) => (CORE_LABEL.test(line) ? line.replace(CORE_LABEL, firstPart || "Score") : line));
  return { lines, tiles: reveal.tiles.filter((tile) => !tileInLines(tile, reveal.lines)) };
}

/** One part's points from a stored arcade-standard part line ("Distance: 412 ft → 110 of 130", stdLines). */
const STD_PART = /^[^:→]+: .* → (-?\d+) of \d+$/;
/** The standard's closing line (stdLines): the total, or the 1 for playing. */
const STD_TOTAL = /^(Total → \d+( of \d+)?|At least 1 for playing → \d+)$/;

/**
 * The reveal's one-line breakdown (1 Nov 2026, Joe: the full list squashed the chart): on the arcade scoring standard,
 * "142 points · lines 110 + bonuses 32" from its stored part lines (the first part by its own name, the others as bonuses, each
 * figure as stored); any other game's first stored line. `rest` is what the tap opens: every stored line the summary
 * doesn't already show. Display only: it reads the stored strings and never regrades.
 */
export function revealSummary(lines: readonly string[], score: number | null): { summary: string; rest: string[] } | null {
  if (lines.length === 0) return null;
  const body = lines.filter((l) => !STD_TOTAL.test(l) && !PENALTY_LINE.test(l) && !COST_LINE.test(l));
  const parts = body.map((l) => STD_PART.exec(l)).map((m) => (m ? Number(m[1]) : null));
  const standard = score !== null && parts.length >= 2 && parts.every((p) => p !== null);
  if (standard) {
    const [first, ...features] = parts as number[];
    // Overcharge's doubled points count with the bonuses (PR 4.2), as the open rows draw them on their own gold row.
    const oc = overchargeSplit(/^[^:→]+: (.*) → -?\d+ of \d+$/.exec(body[0]!)?.[1] ?? "", first!);
    const core = oc ? oc.base : first!;
    const more = features.reduce((a, b) => a + b, 0) + (oc ? oc.overcharge : 0);
    // Plain words (text pass, 4 Nov 2026): the first part by its own name, the rest as bonuses.
    const label = (/^([^:→]+):/.exec(body[0]!)?.[1] ?? "main").trim().toLowerCase();
    return { summary: `${score} ${score === 1 ? "point" : "points"}, ${label} ${core} ${more < 0 ? "−" : "+"} ${more < 0 ? "penalties" : "bonuses"} ${Math.abs(more)}`, rest: [...lines] };
  }
  return { summary: lines[0]!, rest: lines.slice(1) };
}

/** Where a line too long for one row breaks: its " · " (else ", ", else a space) nearest the middle. */
function halves(text: string): [string, string] | null {
  for (const [sep, keep] of [[" · ", 0], [", ", 1], [" ", 0]] as const) {
    let best = -1;
    for (let at = text.indexOf(sep); at >= 0; at = text.indexOf(sep, at + 1)) {
      if (best < 0 || Math.abs(at - text.length / 2) < Math.abs(best - text.length / 2)) best = at;
    }
    if (best > 0) return [text.slice(0, best + keep), text.slice(best + sep.length)];
  }
  return null;
}

/**
 * One stored line kept on one row: 14 px, down to 12 px when it must; a line too long even
 * at 12 px (Wavefront's, Junction's on a 375 px phone) breaks once, between whole phrases,
 * so no row wraps mid-phrase or clips. The text is the stored string, never rewritten.
 */
function FitLine({ text, className }: { text: string; className: string }) {
  const box = useRef<HTMLParagraphElement>(null);
  const probe = useRef<HTMLSpanElement>(null);
  const [px, setPx] = useState(14);
  useLayoutEffect(() => {
    const node = box.current;
    if (!node || !probe.current) return;
    const measure = () => {
      // The probe holds the text at 14 px; a monospaced line scales with its font size.
      const wide = probe.current?.getBoundingClientRect().width ?? 0;
      const room = node.clientWidth;
      setPx([14, 13, 12].find((size) => (wide * size) / 14 <= room) ?? 0);
    };
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(node);
    return () => watch.disconnect();
  }, [text]);
  const split = px === 0 ? halves(text) : null;
  return (
    <p ref={box} className={`relative w-full whitespace-nowrap text-center tabular-nums ${className}`} style={{ fontSize: px || 12 }}>
      <span ref={probe} aria-hidden="true" className="invisible absolute left-0 top-0" style={{ fontSize: 14 }}>
        {text}
      </span>
      {split ? (
        <>
          <span className="block">{split[0]}</span>
          <span className="block">{split[1]}</span>
        </>
      ) : (
        text
      )}
    </p>
  );
}

/** Counts from 0 to `target` over ~1 s; the attribute always carries the stored value. */
function useCountUp(target: number | null, ms = 1000): number {
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (target === null) return;
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / ms);
      setValue(Math.round(target * (1 - (1 - t) ** 3)));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, ms]);
  return value;
}

/** The final tick drawn once with the game's renderer, dimmed and blurred. */

/** Full clear (the server replay's "finish" outcome) and/or a new device best, once the stored score lands. */
/** Stats a game's newer stamp no longer has (Moon Climb, ricoRev 3: no coins or gold lanterns). */
function retiredStat(puzzle: PuzzleData, label: string): boolean {
  const p = puzzle as unknown as Record<string, unknown>;
  return puzzle.type === "ricochet" && typeof p["ricoRev"] === "number" && (p["ricoRev"] as number) >= 3 && /^(coins|lanterns)$/i.test(label);
}

/** Room runs whose "New best" line has played (a remount never repeats it). */
const voicedBests = new Set<string>();

function useCelebration(puzzle: PuzzleData, myAnswer: string | null, myScore: number | null, myReveal: ArcadeRevealData | null, personalBest: boolean | undefined, round: number | undefined): CelebrationKind | null {
  const [best, setBest] = useState(false);
  useEffect(() => {
    if (myScore === null || !myReveal) return;
    if (personalBest !== undefined) setBest(personalBest);
    else {
      const key = runKey(puzzle.type, round, myAnswer);
      const improved = recordArcadeRoomBest(puzzle.type, myScore, key);
      setBest(improved);
      // A room run that beat this device's best for the game (3 Nov 2026): the "New best" voice line, once per run
      // (practice's comes from NewBestMoment), after the score's own sounds and never over another voice line.
      if (improved && !voicedBests.has(key)) {
        voicedBests.add(key);
        queueVoice("voice.newBest", 1000);
      }
    }
  }, [puzzle.type, myScore, myReveal, myAnswer, personalBest, round]);
  if (myScore === null || !myReveal) return null;
  // Only a real full clear (revealBreakdown.realFullClear): runs that always "finish" no longer cheer a score of 1.
  const full = realFullClear(myReveal.outcome, myReveal.lines, myScore);
  return full && best ? "both" : full ? "full" : best ? "best" : null;
}

/** Short screens (the 375 × 667 class, SHORT_REVEAL_QUERY): the band arc's full size there is 150 px, else 164. */
function useShortPhone(): boolean {
  const [short, setShort] = useState(() => typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia(SHORT_REVEAL_QUERY).matches);
  useEffect(() => {
    if (typeof window.matchMedia !== "function") return;
    const query = window.matchMedia(SHORT_REVEAL_QUERY);
    const update = () => setShort(query.matches);
    update();
    query.addEventListener?.("change", update);
    return () => query.removeEventListener?.("change", update);
  }, []);
  return short;
}

export function ArcadeReveal({ puzzle, myAnswer, myScore, myReveal: storedReveal, players, nearMissLine, personalBest, round, costRows = [], practice = false, best = null, summaryVisual, header = null, aboveScore = null, sequence = false }: ArcadeRevealProps) {
  // The band-lined standard games read as the standard's part lines (arcadeBandStd.ts); display only.
  const myReveal = useMemo(() => {
    if (!storedReveal) return null;
    const lines = bandStdLines(puzzle as unknown as { type: string } & Record<string, unknown>, storedReveal.lines, myScore);
    return lines ? { ...storedReveal, lines } : storedReveal;
  }, [storedReveal, puzzle, myScore]);
  const countUp = useCountUp(sequence ? null : myScore);
  const seq = useRevealSequence(sequence, myScore, "arcade");
  const shownScore = seq.plan ? (seq.value ?? 0) : countUp;
  // Marks the reel when the sequence will land a tier word (data-reveal-tier, for the checks).
  const seqTier = seq.plan ? topTier(myScore) : null;
  const celebration = useCelebration(puzzle, myAnswer, myScore, myReveal, personalBest, round);
  // The meter's best mark: practice's best; in a room, this device's room best for the game (only when above the score).
  const roomBest = practice ? null : arcadeRoomBest(puzzle.type);
  const meterBest = practice ? best : roomBest !== null && myScore !== null && roomBest > myScore ? roomBest : null;
  const scoreRef = useRef<HTMLParagraphElement>(null);
  usePerfectBurst(scoreRef, myScore, puzzle.type);
  // The stats card keeps only what the breakdown doesn't already say (4 Nov 2026): no part repeated as "n / max".
  const partLabels = standardPartLabels(puzzle as unknown as { type: string } & Record<string, unknown>);
  const shown = myReveal ? revealShown(myReveal, myScore, partLabels[0]) : null;
  // Rooms: one line (the summary) and "See breakdown"; practice: the list open (3 Nov 2026).
  const summary = shown ? revealSummary(shown.lines, myScore) : null;
  // Moon Climb's hits read as a line of the breakdown, not a stat (the Action overhaul, 15 Nov 2026; moonRevealHits.ts).
  const hitsLine = myReveal ? moonHitsLine(puzzle as unknown as { type: string; ricoRev?: unknown }, myReveal.tiles) : null;
  // A game that draws its own run picture (RunPicture, stage 2) shows its key numbers there, in place of the tiles.
  const ownPicture = useHasRunPicture(puzzle.type);
  // Ball Tracker's stored reveals before 15 Nov 2026 say "Wrong tray"; shown as "Wrong cup", the one wording (display only).
  const tileLabel = (label: string) => (puzzle.type === "balltrack" && label === "Wrong tray" ? "Wrong cup" : label);
  // A game with its own run summary shows its stats there, in pictures and big numbers (the Sports overhaul): the stored
  // stat rows would only repeat them, so they're left out (stored costs still show).
  const statTiles = shown && !hasRunSummary(puzzle.type) ? shown.tiles.filter((t) => !statRepeatsPart(t.label, shown.lines, partLabels, t.value) && !retiredStat(puzzle, t.label) && !(hitsLine && t.label === "Hits")).slice(0, 4) : [];
  const tiles = ownPicture ? [] : shown ? [...statTiles, ...costRows] : [];
  const [open, setOpen] = useState(false);
  const foulCount = puzzle.type === "pool" ? Number(myReveal?.tiles.find((t) => t.label === "Fouls")?.value) : 0;
  // Cue Ball's stored result owns the deduction. Its input log only supplies the reasons shown in the sheet.
  const foulReasons = useMemo(() => {
    if (!open || puzzle.type !== "pool" || !myAnswer || !(foulCount > 0)) return null;
    const events = poolRunEvents(puzzle.seed, myAnswer, puzzle.poolRev, puzzleLevel(puzzle));
    return poolFoulReasons(events.fouls, foulCount);
  }, [open, puzzle, myAnswer, foulCount]);
  const foulLine = shown && puzzle.type === "pool" ? namedFoulLine(shown.lines, myScore, foulCount, foulReasons) : null;
  const breakdownLines = shown ? [...shown.lines, ...(hitsLine ? [hitsLine] : []), ...(foulLine ? [foulLine] : [])] : [];
  // The breakdown sheet (answer reveal PR 4, 5 Dec 2026): the folded line in plain words from the sheet's own rows, and
  // "See breakdown" opening the sheet in rooms and practice alike (the inline list that squeezed the stage is gone).
  const sheetRows = summary ? breakdownRows(breakdownLines, myScore) : [];
  const folded = summary ? foldedLine(sheetRows) : "";
  const folds = !!summary && myScore !== null && sheetRows.length + tiles.length > 1;
  // The one reveal template (G1; src/components/duel/RevealScreen.tsx): the score card, the run's picture on the stage
  // (a room adds the chart as its "Room" view), the breakdown and tiles behind "See breakdown". The column scrolls, so
  // a tall picture is never cut off; PhoneShell's `reveal` paints the game's colours.
  // The stage's views (G1). Joe's room reveal flow (5 Dec 2026): a room opens on "Your run" (the score landing, the tier
  // word), then ROOM_SLIDE_AFTER_LAND_MS after the landing slides by itself to "Room" (the race lanes) for the rest of
  // the reveal; a tap on the switch stops the slide, and either view is still a tap away. Practice has no Room side.
  const [view, setViewState] = useState("run");
  const autoRoom = !practice && players.length >= 2;
  // The lanes run in the first time "Room" shows, where they can be seen (not while hidden).
  const [roomSeen, setRoomSeen] = useState(false);
  const [roomArrived, setRoomArrived] = useState(false);
  const auto = useAutoRoomView(autoRoom, seq.plan ? Math.round(seq.plan.land) : 0, () => {
    setRoomSeen(true);
    setViewState("room");
    setRoomArrived(true);
  });
  useRoomArrival(roomArrived, () => frameRef.current?.querySelector("[data-reveal-view=\"room\"]"));
  const setView = (id: string) => {
    auto.stop();
    if (id === "room") setRoomSeen(true);
    setViewState(id);
  };
  // The arc fits the room's folded reveal (stage 4 PR 4.1): the chart keeps its full height and the folded reveal never
  // scrolls (room-16-check, Joe 1 Nov 2026), so on a short phone with a big room the arc gives way, by just the overflow,
  // down to ARC_FIT_MIN; its number shrinks with it (--arc-size). Practice, the run view and an opened breakdown keep
  // the full arc (their column scrolls by design). A resize starts again from the full size.
  // The score band (answer reveal redesign, 4 Dec 2026): the band arc, 150 px on a short phone and 164 on a taller one.
  const shortPhone = useShortPhone();
  // Computer and tablet (PR 5): the band across the top with the 200 px arc (bandArc; fullArc is the phone's), the
  // picture the column's full width; on a computer the parts open in place.
  const { wide, partsInPlace } = useRevealWide();
  const fullArc = shortPhone ? BAND_ARC_SHORT : BAND_ARC_TALL;
  const bandArc = wide ? WIDE_ARC : fullArc;
  // Race lanes (stage 4 PR 4.8, Joe 4 Dec 2026): the dial keeps its full size at every room size; the lanes take the
  // space left and scroll inside their own box instead, so the arc never gives way for them.
  const fitArc = !practice && view === "room" && !open && players.length < RACE_LANES_FROM;
  const [arcSize, setArcSize] = useState(bandArc);
  const frameRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const again = () => setArcSize(bandArc);
    window.addEventListener("resize", again);
    return () => window.removeEventListener("resize", again);
  }, [bandArc]);
  useLayoutEffect(() => {
    if (!fitArc) {
      if (arcSize !== bandArc) setArcSize(bandArc);
      return;
    }
    const column = frameRef.current?.querySelector<HTMLElement>("[data-reveal-column]");
    if (!column) return;
    const over = column.scrollHeight - column.clientHeight;
    // The dial's height moves about 0.85 px a pixel of size, so take a little more than the overflow.
    if (over > 1 && arcSize > ARC_FIT_MIN) setArcSize(Math.max(ARC_FIT_MIN, arcSize - Math.ceil(over * 1.2)));
  });
  // The chart straight on the gradient, no panel behind it (rooms only: in practice it would hold one dot).
  const chart = (
    <>
      {!practice ? (
        <div data-chart-panel className={`flex w-full flex-1 flex-col px-2.5 py-2.5${players.length >= RACE_LANES_FROM ? " min-h-0" : ""}`}>
          {/* Rooms of 3 or more (stage 4 PR 4.8): race lanes; two-player rooms keep the snake exactly. */}
          {/* Joe's room flow (5 Dec 2026): the lanes run in when "Room" first shows, not while hidden behind "Your run". */}
          {players.length >= RACE_LANES_FROM ? (
            <RaceLanes
              players={players.map((p) => ({ slot: p.slot, name: p.name, isMe: p.isMe, look: p.look, score: p.isMe ? myScore : p.score }))}
              type={puzzle.type}
              best={roomBest}
              fill
              key={roomSeen ? "seen" : "waiting"}
              animate={roomSeen}
            />
          ) : (
          <ArcadeScoreChart
            players={players.map((p) => ({ slot: p.slot, name: p.name, isMe: p.isMe, look: p.look, score: p.isMe ? myScore : p.score }))}
            type={puzzle.type}
          />
          )}
        </div>
      ) : null}
    </>
  );
  // The arc's colour by score (arcColour.ts), blending step to step while the sequence charges.
  const arcColour = useArcColour(seq.plan ? seq.value : myScore, myScore, !!seq.plan && !seq.done, seq.t);
  // The headline: the tier the sequence has landed (its slot kept from the first frame), or with no sequence the
  // score's tier; under 150 "Warming up" / "Nearly there" (tiers.ts's words).
  const settledTier = topTier(myScore);
  const arcLine = meterLine(practice ? "practice" : "room", myScore, meterBest);
  // The score band (the template's second slot; answer reveal redesign, Joe's "A with arc", 4 Dec 2026): the arc in the
  // score's colour round the big number on the left; the headline, the celebration's line, the "off" chip, practice's
  // stars and best and the near miss in one column on its right. The Captain's lane runs along its foot.
  const scoreCard = (
        <div data-reveal-band="arcade" className="reveal-band" data-seq-chip={seq.plan ? (seq.t >= seq.plan.land + SEQUENCE.arcade.chipAfterMs ? "in" : "wait") : undefined}>
          {/* The hero's reserved lane (3 Nov 2026): the celebration hero runs along the band's foot, never over the
              breakdown, the chart or a button (celebrations.ts heroAnchor). */}
          <div data-hero-spot="" aria-hidden="true" className="reveal-hero-spot reveal-band-hero" />
          <ArcMeter band colour={arcColour} score={seq.plan ? seq.value : myScore} best={meterBest} stars={practice} size={fitArc ? arcSize : bandArc}>
            {myScore === null ? (
              <div data-reveal-score="pending" className="py-3">
                <WaitingLine label="Scoring…" />
              </div>
            ) : (
              <p
                ref={scoreRef}
                data-reveal-score={myScore}
                data-seq-settle={seq.plan && seq.landed && !seq.done ? "" : undefined}
                className={`reveal-big-score${celebration ? " arcade-score-celebrate" : ""}`}
                aria-label={`${myScore} ${myScore === 1 ? "point" : "points"}`}
              >
                {shownScore}
              </p>
            )}
            <p className="reveal-points-label">{revealScoreLabel(puzzle.type, myScore ?? 0)}</p>
          </ArcMeter>
          <div data-reveal-band-side="" className="reveal-band-side">
            {/* The headline as the tier word's reel (TierReel, Joe 5 Dec 2026): it rolls up a word each time the charging
                arc crosses a mark (the sequence's own value and holds), stops on the player's word as the count lands, then
                pulses softly in its arc colour; with no sequence (reduced motion, Battery saver, automation) it is still. */}
            {myScore !== null ? (
              <TierReel
                score={myScore}
                value={seq.value}
                rolling={!!seq.plan && !seq.landed}
                pulse={!!seq.plan && seq.landed}
                data-reveal-word={settledTier ? "tier" : "low"}
                data-reveal-tier={seqTier ? "" : undefined}
                className={`reveal-band-word${settledTier ? " reveal-band-tier" : ""}`}
              />
            ) : null}
            {myScore !== null && celebration ? <CelebrationHeadline kind={celebration} world={arcadeWorldOf(puzzle.type)} quiet={practice && celebration !== "full"} /> : null}
            {arcLine ? (
              <p data-arc-line="" className="arc-meter-line">
                {arcLine}
              </p>
            ) : null}
            {aboveScore}
            {practice ? (
              <FitText as="p" min={10} data-reveal-best="" className="reveal-meta">
                {best === null ? "First go at this one" : <>Your best: <span className="tabular-nums text-foreground">{best}</span></>}
              </FitText>
            ) : null}
            {myScore !== null && nearMissLine ? <FitText as="p" min={10} data-reveal-near-miss="" className="reveal-band-near">{nearMissLine}</FitText> : null}
          </div>
        </div>
  );
  const picture = (
    <div data-reveal-picture="" className="flex w-full flex-col items-center justify-start gap-3">
      {/* The game's own picture of the run (the Action overhaul, stage 2; stage 3, 15 Nov 2026, Joe: "the big
          numbers plus the run picture, with the stored breakdown in the shared layout below"). */}
      {myAnswer && ownPicture ? (
        <div data-reveal-run-picture="" className="mt-2 w-full">
          <GameRunPicture puzzle={puzzle} myAnswer={myAnswer} />
        </div>
      ) : null}
      {/* The Retro overhaul (stage 2): a Retro game's run summary, its key numbers and its moments along the clock. */}
      {myScore !== null ? <RetroRunSummary puzzle={puzzle} answer={myAnswer} /> : null}
      {/* Cards & Board (the overhaul, 15 Nov 2026): the final table large, the key numbers and a run summary. */}
      {CARDS_REVEAL_TYPES.has(puzzle.type) && myScore !== null ? <CardsRevealPicture puzzle={puzzle} answer={myAnswer ?? null} /> : null}
      {/* The Strategy games' picture of the run (the Strategy overhaul, stage 2): large pieces, in a room too (G1: no
          picture hides behind "See breakdown" any more; the chart is the Room view). */}
      {myScore !== null ? (
        <div data-strategy-summary-fold="" className="contents">
          <StrategyRunSummary puzzle={puzzle} myAnswer={myAnswer} reveal={myReveal} />
        </div>
      ) : null}
      {/* The run's own visual summary (a game's Reveal, src/lib/duel/runSummary.ts): Crazy Golf's scorecard and hole map. */}
      {RUN_SUMMARY_TYPES.has(puzzle.type) && myAnswer !== null && myAnswer !== undefined ? (
        <div data-run-summary={puzzle.type} className="w-full shrink-0">
          <GameReveal puzzle={puzzle} myAnswer={myAnswer} myCorrect={false} myReactionAvgMs={null} timeLimitMs={0} />
        </div>
      ) : null}
      {/* The game's own picture of the run (15 Nov 2026): practice and rooms alike (G1). */}
      {summaryVisual && myScore !== null ? (
        <div data-reveal-summary-visual="" className="flex w-full shrink-0 flex-col items-center animate-fade-in">
          {summaryVisual}
        </div>
      ) : null}
      {/* The game's own run summary (the Sports overhaul): drawn large under the score, in practice and rooms. */}
      <RunSummary puzzle={puzzle} myAnswer={myAnswer} myScore={myScore} practice={practice} />
    </div>
  );
  const views = !practice ? [{ id: "run", label: "Your run", node: picture }, { id: "room", label: "Room", node: chart }] : undefined;
  return (
    // The breakdown's bars fill once the score has landed (PR 4.2), or at once when no sequence plays.
    <BreakdownPlay.Provider value={!seq.plan || seq.landed}>
    <div ref={frameRef} className="relative flex min-h-0 w-full flex-1 flex-col overflow-hidden rounded-xl">
      {celebration ? <ArcadeCelebration kind={celebration} world={arcadeWorldOf(puzzle.type)} /> : null}
      <RevealScreen
        kind="arcade"
        data-reveal-column className="relative px-3 py-2"
        data-reveal-wide={wide ?? undefined}
        header={header}
        views={views}
        view={view}
        onView={setView}
        stage={views ? undefined : picture}
        score={scoreCard}
        breakdown={
        <>
          {/* On a computer the parts open in place of the line (PR 5: no sheet at this width), then the run's facts. */}
          {folds && partsInPlace && open ? (
            <div data-reveal-parts-in-place="" className="reveal-parts-in-place w-full">
              <RevealBreakdownRows rows={sheetRows} play />
              {tiles.length ? <FactTiles facts={tiles.map((t) => ({ label: tileLabel(t.label), value: t.value }))} /> : null}
            </div>
          ) : null}
          {/* The one-line summary and its "See breakdown" tap, under the stage (the R1 mockup); the tap opens the sheet. */}
          {summary ? (
            folds ? (
              <Button
                variant="secondary"
                size={44}
                data-reveal-summary={open ? "open" : "closed"}
                aria-haspopup={partsInPlace ? undefined : "dialog"}
                aria-expanded={open}
                onClick={() => setOpen((o) => (partsInPlace ? !o : true))}
                className="reveal-see-breakdown reveal-see-breakdown-summary min-h-11 w-full animate-fade-in"
              >
                {partsInPlace && open ? null : <FitLine text={folded} className="w-full text-foreground" />}
                <span className="reveal-see-breakdown-label">{partsInPlace && open ? "Hide breakdown" : "See breakdown"}</span>
              </Button>
            ) : (
              <FitLine text={folded} className="text-foreground animate-fade-in" />
            )
          ) : null}
          {folds && !partsInPlace ? <BreakdownSheet open={open} onClose={() => setOpen(false)} score={myScore!} rows={sheetRows} run={tiles.map((t) => ({ label: tileLabel(t.label), value: t.value }))} /> : null}
          {/* The run's lines exactly as stored, when the rows above were rewritten as part rows (arcadeBandStd.ts). */}
          {summary && myReveal !== storedReveal && storedReveal ? <span hidden data-stored-lines={storedReveal.lines.join("\n")} /> : null}
        </>
        }
      />
    </div>
    </BreakdownPlay.Provider>
  );
}

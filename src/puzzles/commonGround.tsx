/**
 * Common Ground (Attention, 11 Dec 2026): the stage, the reveal and the intro example. The look is the signed one of
 * December 2026 (commonGroundTable.tsx): two cream discs filling the play area, one painted picture set straight on them.
 *
 * Tap the one picture both cards share (on either card): a new pair appears. Any other picture is a wrong tap: a red ring
 * and wash on it, and the cards lock for 0.8 s, counted down between the discs. The count of pairs stands in the corner.
 *
 * The phone records every tap on the round clock and sends the whole log as the answer; it walks the same log as the
 * server (replayCommonGround) only to show which pair is up, the lock and the count. It never sends a count.
 */
import { sameLockedBoard } from "./sameLockedBoard";
import { groundLine } from "@/components/puzzles/attention/signedLines";
import { useShownRef } from "@/lib/duel/stageState";
import { memo, useEffect, useMemo, useRef, useState } from "react";

import { LooksStage } from "@/components/puzzles/attention/LooksStage";
import { useLooksEnd } from "@/components/puzzles/attention/looksEnd";
import { clockLoss } from "@/components/puzzles/attention/clockLoss";
import { usePaintedSet } from "@/components/puzzles/attention/paintedSet";
import { serverNow } from "@/lib/duel/clock";
import {
  COMMON_GROUND_INTRO_SEED,
  COMMON_GROUND_LOCK_MS,
  COMMON_GROUND_LOG_PREFIX,
  commonSymbol,
  dealCommonGround,
  encodeCommonGroundTaps,
  replayCommonGround,
  type CommonGroundPuzzleData,
  type CommonGroundTap,
} from "@/lib/duel/commonGround";
import { commonGroundGlyphName } from "@/lib/duel/commonGroundSymbols";
import { COMMON_GROUND_HIT_MS, commonGroundPlay, commonGroundSlowest } from "@/lib/duel/attentionPlay/commonGround";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { soundCue } from "@/lib/fx/soundCues";
import { count, type Achieved } from "@/lib/finish/achieved";
import { puzzleRoundEnd } from "@/lib/roundEnd/types";
import type { PuzzleData } from "@/lib/duel/types";
import { GroundBoxView, showGroundMatch } from "./commonGroundBox";
import { groundPictureSet, loadAllGroundPictures } from "./commonGroundPictures";
import { GROUND_FINISH_MS, groundBox, GroundLock, GroundPair, GroundPicture, useGroundFinish, type GroundMarks } from "./commonGroundTable";
import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";

/** Decodes a stored log for display (the stored score is the server's). */
function decodeForDisplay(raw: string | null): CommonGroundTap[] {
  const text = raw ?? "";
  if (!text.startsWith(COMMON_GROUND_LOG_PREFIX)) return [];
  return text
    .slice(COMMON_GROUND_LOG_PREFIX.length)
    .split(",")
    .filter(Boolean)
    .map((it) => {
      const [s = "0", t = "0"] = it.split("@");
      return { s: Number(s), t: Number(t) };
    })
    .filter((tap) => Number.isFinite(tap.s) && Number.isFinite(tap.t));
}

/* -------------------------------------------------------------------------- */
/*  The stage                                                                  */
/* -------------------------------------------------------------------------- */

function Stage({ puzzle, phaseStartedAt, roundNow, locked, onSubmit, onDraftAnswer, stateKey }: PuzzleStageProps) {
  const data: CommonGroundPuzzleData | null = puzzle.type === "commonground" ? puzzle : null;
  const taps = useRef<CommonGroundTap[]>([]);
  const [tapped, setN] = useState(0);
  const n = useShownRef(stateKey, "taps", taps, tapped);
  const [, setTick] = useState(0);
  const sent = useRef(false);
  const clock = () => (roundNow ? roundNow() : serverNow()) - phaseStartedAt;

  const replay = useMemo(() => (data ? replayCommonGround(data, taps.current) : null), [data, n]); // eslint-disable-line react-hooks/exhaustive-deps
  const lastTap = taps.current[taps.current.length - 1];
  const lastWrong = replay && replay.outcomes[replay.outcomes.length - 1] === "wrong" ? lastTap : undefined;

  // Redraw when a lock ends (the red mark and the dim lift on their own).
  const lockedUntil = replay?.lockedUntil ?? 0;
  const play = commonGroundPlay(data);
  useEffect(() => {
    const left = lockedUntil - clock();
    if (left <= 0) return;
    const id = setTimeout(() => setTick((k) => k + 1), left + 16);
    // The lock counts down in tenths.
    const tenths = setInterval(() => setTick((k) => k + 1), 100);
    const stop = setTimeout(() => clearInterval(tenths), left);
    return () => {
      clearTimeout(id);
      clearTimeout(stop);
      clearInterval(tenths);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lockedUntil]);
  // The found picture's outline lifts by itself; it never holds up a tap.
  const foundAt = play && replay?.right ? replay.shownAt : -COMMON_GROUND_HIT_MS;
  useEffect(() => {
    const left = foundAt + COMMON_GROUND_HIT_MS - clock();
    if (left <= 0) return;
    const id = setTimeout(() => setTick((k) => k + 1), left + 16);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [foundAt]);

  const send = () => {
    if (sent.current) return;
    sent.current = true;
    onSubmit(encodeCommonGroundTaps(taps.current));
  };
  useEffect(() => {
    if (locked) send();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locked]);

  const end = useLooksEnd("commonground", GROUND_FINISH_MS, (outcome) => soundCue(outcome.result === "win" ? "commonground.win" : "commonground.loss"));
  const into = useGroundFinish(end);
  const kind = usePaintedSet(useMemo(() => groundPictureSet(data ? data.cards.flat() : [0]), [data]), 450);

  const right = replay?.right ?? 0;
  if (!data || !replay) return null;

  const tap = (s: number) => {
    if (locked || sent.current || end) return;
    const last = taps.current[taps.current.length - 1]?.t ?? 0;
    const t = Math.max(last, Math.round(clock()));
    if (t < replay.lockedUntil) return; // the lock: an honest phone doesn't send these (the server ignores them anyway)
    const before = replay.right;
    taps.current = [...taps.current, { s, t }];
    const after = replayCommonGround(data, taps.current);
    setN((k) => k + 1);
    onDraftAnswer?.(encodeCommonGroundTaps(taps.current));
    if (after.right > before) {
      soundCue("commonground.pair");
      // The full count reached: the round is done (more pairs add nothing; a wrong tap could only cost).
      if (after.right >= data.fullAt) send();
    } else if (after.outcomes[after.outcomes.length - 1] === "wrong") soundCue("commonground.wrong");
  };

  const lockLeft = end ? 0 : replay.lockedUntil - clock();
  const index = Math.min(end?.outcome.result === "win" ? Math.max(0, right - 1) : right, data.cards.length - 2);
  const wrong = lockLeft > 0 && lastWrong ? lastWrong.s : null;
  const onCard = (i: 0 | 1) => (wrong !== null && (data.cards[index + i] ?? []).includes(wrong) ? wrong : null);
  const hit = !end && right > 0 && clock() < foundAt + COMMON_GROUND_HIT_MS ? commonSymbol(data.cards[right - 1]!, data.cards[right]!) : null;
  const marks: [GroundMarks, GroundMarks] = [{ wrong: onCard(0), hit }, { wrong: onCard(1) }];
  showGroundMatch(<GroundPicture id={commonSymbol(data.cards[index]!, data.cards[index + 1]!)} size={100} kind={kind === "waiting" ? "drawn" : kind} clip="ground-match" />);

  return (
    <LooksStage className="ground-stage" data-common-ground-stage="" data-locked={lockLeft > 0 ? "" : undefined} data-result={end?.outcome.result}>
      {({ w, h }) => {
        const box = groundBox(w, h);
        return (
          <div data-game-arena="commonground" style={{ width: w, height: h }}>
            <b className="looks-count ground-count" aria-label={`${right} of ${data.fullAt} pairs`}>
              {right}
            </b>
            <GroundPair puzzle={data} index={index} w={w} h={h} box={box} marks={marks} kind={kind} uid="live" label="Two cards" onTap={end ? undefined : tap} end={end} s={into} />
            {lockLeft > 0 ? <GroundLock left={lockLeft} of={COMMON_GROUND_LOCK_MS} box={box} /> : null}
            <span className="sr-only" role="status">{lockLeft > 0 ? "Not on both cards. Locked for a moment." : ""}</span>
          </div>
        );
      }}
    </LooksStage>
  );
}

/* -------------------------------------------------------------------------- */
/*  Reveal, intro, finish                                                      */
/* -------------------------------------------------------------------------- */

/** A small still pair, its shared picture ringed: the reveal and the intro side by side, the tile corner to corner. */
export function Pair({ puzzle, index, w, h, diag, marks, uid, label }: { puzzle: CommonGroundPuzzleData; index: number; w: number; h: number; diag?: boolean; marks: [GroundMarks, GroundMarks]; uid: string; label: string }) {
  const kind = usePaintedSet(useMemo(() => groundPictureSet([...puzzle.cards[index]!, ...puzzle.cards[index + 1]!]), [puzzle, index]));
  const r = diag ? Math.min(w, h) * 0.29 : Math.min((w - 20) / 4, (h - 8) / 2);
  const box = diag
    ? { r, centres: [[w * 0.33, h * 0.33], [w * 0.67, h * 0.67]] as [[number, number], [number, number]] }
    : { r, centres: [[w / 2 - r - 5, h / 2], [w / 2 + r + 5, h / 2]] as [[number, number], [number, number]] };
  return <GroundPair puzzle={puzzle} index={index} w={w} h={h} box={box} marks={marks} kind={kind} uid={uid} label={label} />;
}

function Reveal({ puzzle, myAnswer }: PuzzleRevealProps) {
  if (puzzle.type !== "commonground") return null;
  const r = replayCommonGround(puzzle, decodeForDisplay(myAnswer), puzzle.timeLimitMs);
  const reached = r.right >= puzzle.fullAt;
  // On a miss, keep the unanswered pair in view. A completed run can review its slowest match.
  const slowest = reached && commonGroundPlay(puzzle) ? commonGroundSlowest(r) : null;
  const index = slowest ? slowest.pair : Math.min(reached ? Math.max(0, r.right - 1) : r.right, puzzle.cards.length - 2);
  const ring = reached || slowest ? ("gold" as const) : ("cyan" as const);
  return (
    <div data-common-ground-reveal="" className="ground-reveal">
      <p className="ground-line">
        {r.right} of {puzzle.fullAt} pairs · {r.wrong ? `${r.wrong} wrong ${r.wrong === 1 ? "tap" : "taps"}` : "no wrong taps"}
      </p>
      {slowest ? (
        <p className="ground-line" data-slowest-pair={slowest.pair}>
          Slowest pair: {(slowest.ms / 1000).toFixed(1)} s, the {commonGroundGlyphName(commonSymbol(puzzle.cards[index]!, puzzle.cards[index + 1]!))}
        </p>
      ) : (
        <p className="ground-line">{reached ? "Last match" : "Missed match"} · {commonGroundGlyphName(commonSymbol(puzzle.cards[index]!, puzzle.cards[index + 1]!))}</p>
      )}
      <Pair
        puzzle={puzzle}
        index={index}
        w={320}
        h={160}
        marks={[
          { ring, dimOthers: true },
          { ring, dimOthers: true },
        ]}
        uid="reveal"
        label={slowest ? "The pair you took longest over" : reached ? "The last pair you found" : "The pair on the cards at the end"}
      />
    </div>
  );
}

const INTRO = dealCommonGround(COMMON_GROUND_INTRO_SEED, "normal");

/** The intro's still: the example deal's first pair side by side, the shared picture ringed gold. */
export function CommonGroundIntroExample() {
  useEffect(loadAllGroundPictures, []);
  return (
    <div className="ground-intro" data-common-ground-intro="">
      <Pair
        puzzle={INTRO}
        index={0}
        w={300}
        h={150}
        marks={[{ ring: "gold" }, { ring: "gold" }]}
        uid="intro"
        label="Example: the ringed picture is on both cards"
      />
    </div>
  );
}

/** Stage 12's puzzle finish: pairs found, from the stage's draft or the stored log (display only). */
function achieved(puzzle: PuzzleData, answer: string): Achieved | null {
  if (puzzle.type !== "commonground") return null;
  const r = replayCommonGround(puzzle, decodeForDisplay(answer), puzzle.timeLimitMs);
  return count(Math.min(r.right, puzzle.fullAt), puzzle.fullAt, "pairs found", { one: "pair found" });
}

export const commonGroundPuzzle: PuzzleDefinition = {
  key: "commonground",
  name: gameDisplayName("commonground"),
  category: "attention",
  timeLimitMs: INTRO.timeLimitMs,
  revealMs: 7000,
  // The room's deal is the server's (generate.server.ts); this one is the intro's fixed example.
  generate: () => INTRO,
  check: (answer, puzzle) =>
    puzzle.type === "commonground" && replayCommonGround(puzzle, decodeForDisplay(answer), puzzle.timeLimitMs).right >= puzzle.fullAt,
  revealHeading: "Your pairs",
  IntroExample: CommonGroundIntroExample,
  Stage: memo(Stage, sameLockedBoard),
  Reveal,
  achieved,
  roundEnd: puzzleRoundEnd({ finishMs: GROUND_FINISH_MS, outcome: clockLoss, Box: GroundBoxView, line: groundLine }),
};

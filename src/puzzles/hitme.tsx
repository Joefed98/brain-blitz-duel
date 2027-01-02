/**
 * Hit Me's stage, reveal and intro still (hitRev 1, Cards & Board, 27 Dec 2026; hitRev 2, 30 Dec 2026; docs/arcade-standard/hitme.md), built to the
 * mockup Joe picked (draft PR 986).
 *
 * The control: flick the card in hand up to a gun, or carry it there (the tray it would land in lights up as the thumb
 * moves). Tap a tray, or anywhere up its lane, to fire that gun early (from hitRev 2 as the
 * thumb lands). Keys: 1 to 4 deal, Q W E R fire.
 */
import { useMemo, useRef } from "react";

import { ActionStill } from "@/components/puzzles/ActionStill";
import { ArcadeCanvasStage, type PointerPayload } from "@/components/puzzles/ArcadeCanvasStage";
import { RunEndPicture } from "@/components/puzzles/RunEndPicture";
import { HIT_REV_DEALT, HIT_REV_QUEUE, HM_CHECKPOINT_INTERVAL, HM_H, HM_INPUT, HM_LANE, HM_LANES, HM_W, hitmeCheckpoint, hitmeInit, hitmeStep, hmTotal, type HmState } from "@/lib/arcade/hitme";
import { drawHitme, HITME_BG, HITME_LOSS_MS, HITME_WIN_MS, hitmeArtGame, hitmeEndHoldMs, hitmeNewView, hitmeScene, hitmeSceneKey, HM_DECK } from "@/lib/arcade/hitme.renderer";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { encodeHitmeRun, hitmeDealOf, replayHitmeRun, type HitmeResult } from "@/lib/duel/hitme";
import { HITME_TIME_MS, type HitmePuzzleData } from "@/lib/duel/types";
import { hitmeSounds } from "@/lib/fx/gameSounds";
import type { StoredRun } from "@/lib/roundEnd/storedRun";
import { arcadeRoundEnd } from "@/lib/roundEnd/types";

import { HitmeBox } from "./boxes/hitmeBox";
import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps, RunPictureProps } from "./types";

/** Below this (world px) the thumb is on the deck's side of the table; above it, on the trays and the lanes. */
const DECK_FROM = 604;
/** How far a flick must go, and how far a tap may slip. */
const FLICK_PX = 14;
/** hitRev 2: the deck's side starts right under the trays. */
const DECK_FROM_NOW = 599;
const TAP_PX = 16;
/** The trays' middle: where a flick's line is read. */
const TRAY_Y = 527;

const laneOf = (x: number): number => Math.max(0, Math.min(HM_LANES - 1, Math.floor(x / HM_LANE)));

/** The gun a flick or a carry goes to: the tray under the thumb, else where the flick's line meets the trays; -1 for none. */
export function hitmeFlickLane(from: { x: number; y: number }, to: { x: number; y: number }): number {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  if (Math.hypot(dx, dy) < FLICK_PX) return -1;
  if (to.y < DECK_FROM) return laneOf(to.x);
  if (dy > -6) return -1;
  return laneOf(HM_DECK.x + (dx / -dy) * (HM_DECK.y - TRAY_Y));
}

/* ============================ The intro still ============================ */

let still: HmState | null = null;
/** The intro still: a fixed deal some way in, three hands started (dealt for the picture only). */
function introState(): HmState {
  if (still) return still;
  let s = hitmeInit(5, "normal", HIT_REV_DEALT);
  for (let t = 1; t <= 330; t++) {
    let lane = -1;
    if (t % 40 === 1 && t < 240) {
      // To the gun this card brings closest to 21 without going over.
      let most = -1;
      for (let l = 0; l < 3; l++) {
        const n = hmTotal([...s.hands[l]!, s.cards[s.at]!]);
        if (n < 21 && n > most) {
          most = n;
          lane = l;
        }
      }
    }
    s = hitmeStep(s, lane >= 0 ? { t, k: HM_INPUT, a: lane, b: 0, c: 0, d: 0 } : null);
  }
  still = s;
  return s;
}

function IntroExample() {
  return (
    <ActionStill
      game="hitme"
      width={HM_W}
      height={HM_H}
      shownW={190}
      caption="Flick each card to a gun. 21 clears the lane. From 12 up, tap a gun to fire it early. Over 21 jams it."
      draw={(ctx, size) => drawHitme(ctx, introState(), size)}
    />
  );
}

/* ============================== The stage ============================== */

const DEAL_KEYS = ["1", "2", "3", "4"];
const FIRE_KEYS = ["q", "w", "e", "r"];

function HitmeStage({ puzzle, locked, onSubmit, onDraftAnswer }: PuzzleStageProps) {
  const data = hitmeDealOf(puzzle);
  const level = data?.level ?? null;
  const view = useMemo(() => hitmeNewView(), []);
  const game = useMemo(() => hitmeArtGame(level, data?.hitRev, view), [level, data?.hitRev, view]);
  const touches = useRef(new Map<number, { x: number; y: number; card: boolean }>());

  /** hitRev 2: a gun fires the moment the thumb lands on it, however the thumb then slips. */
  const now = (data?.hitRev ?? HIT_REV_DEALT) >= HIT_REV_QUEUE;
  const pointer = (kind: "down" | "move" | "up", x: number, y: number, _at: number, finger: number): PointerPayload | null => {
    if (kind === "down") {
      // Each thumb is its own: one fires a gun while the other holds a card. A new press on the deck takes the card over.
      const card = y >= (now ? DECK_FROM_NOW : DECK_FROM);
      if (card) {
        for (const [id, t] of touches.current) if (t.card) touches.current.delete(id);
        view.drag = null;
      }
      touches.current.set(finger, { x, y, card });
      return now && !card ? { k: HM_INPUT, a: laneOf(x), b: 1, c: 0 } : null;
    }
    const from = touches.current.get(finger);
    if (!from) return null;
    const lane = from.card ? hitmeFlickLane(from, { x, y }) : -1;
    if (kind === "move") {
      if (from.card) view.drag = { x: HM_DECK.x + x - from.x, y: HM_DECK.y + y - from.y, lane };
      return null;
    }
    touches.current.delete(finger);
    if (from.card) view.drag = null;
    if (from.card) return lane < 0 ? null : { k: HM_INPUT, a: lane, b: 0, c: 0 };
    return !now && Math.hypot(x - from.x, y - from.y) <= TAP_PX ? { k: HM_INPUT, a: laneOf(from.x), b: 1, c: 0 } : null;
  };

  return (
    <ArcadeCanvasStage
      fingers="each"
      diagKey="hitme"
      sounds={hitmeSounds}
      label={`${gameDisplayName("hitme")}: flick each card to a gun; 21 clears its lane, tap a gun from 12 up to fire early, over 21 jams it`}
      background={HITME_BG}
      fitWorld
      renderAtCanvasSize
      wholeSlot
      scene={hitmeScene}
      sceneKey={hitmeSceneKey}
      seed={data?.seed ?? 1}
      enabled={data !== null}
      locked={locked}
      worldW={HM_W}
      worldH={HM_H}
      game={game}
      checkpoint={hitmeCheckpoint}
      interval={HM_CHECKPOINT_INTERVAL}
      encodeRun={encodeHitmeRun}
      discrete
      inputKind={HM_INPUT}
      pointer={pointer}
      cancelPointer={() => {
        touches.current.clear();
        view.drag = null;
      }}
      keys={(kind, key, send, _state, event) => {
        const k = key.toLowerCase();
        const deal = DEAL_KEYS.indexOf(k);
        const fire = FIRE_KEYS.indexOf(k);
        if (deal < 0 && fire < 0) return false;
        if (kind === "down" && !event?.repeat) send({ k: HM_INPUT, a: deal >= 0 ? deal : fire, b: deal >= 0 ? 0 : 1, c: 0 });
        return true;
      }}
      onSubmit={(answer) => onSubmit(answer)}
      onDraftAnswer={onDraftAnswer}
      endHoldMs={hitmeEndHoldMs}
    />
  );
}

/* ============================== The reveal ============================== */

export function hitmeLine(r: Pick<HitmeResult, "killed" | "total" | "by21" | "lives">): string {
  return `${r.killed} of ${r.total} ships · ${r.by21} by a 21 · ${r.lives} ${r.lives === 1 ? "life" : "lives"} left`;
}

function useRun(puzzle: PuzzleRevealProps["puzzle"], answer: string | null | undefined): HitmeResult | null {
  const data = hitmeDealOf(puzzle);
  return useMemo(() => (data ? replayHitmeRun(data.seed, answer ?? "", data.level ?? null, undefined, data.hitRev) : null), [data?.seed, data?.level, data?.hitRev, answer]); // eslint-disable-line react-hooks/exhaustive-deps
}

/** The table as the run left them. */
export function HitmeRunPicture({ puzzle, myAnswer }: RunPictureProps) {
  const run = useRun(puzzle, myAnswer);
  const draw = useMemo(() => {
    const s = run?.state;
    if (!s) return null;
    return (ctx: CanvasRenderingContext2D, size: { width: number; height: number }) => drawHitme(ctx, { ...s, ev: [] }, size);
  }, [run]);
  if (!run || !draw) return null;
  return <RunEndPicture game="hitme" width={HM_W} height={HM_H} shownW={210} draw={draw} label={`The table at the end: ${run.killed} of ${run.total} ships shot down`} />;
}

function HitmeReveal({ puzzle, myAnswer }: PuzzleRevealProps) {
  const run = useRun(puzzle, myAnswer);
  if (!run) return null;
  return (
    <div data-hitme-reveal="" className="flex min-h-0 w-full flex-1 flex-col items-center justify-start gap-2 overflow-y-auto">
      <p className="whitespace-normal break-words text-center text-sm font-semibold text-foreground">{hitmeLine(run)}</p>
      <HitmeRunPicture puzzle={puzzle} myAnswer={myAnswer ?? ""} />
      {run.parts.map((part) => (
        <p key={part.key} className="shrink-0 text-center text-sm text-muted-foreground">{`${part.label}: ${part.points} of ${part.max} (${part.detail})`}</p>
      ))}
    </div>
  );
}

/** The box's line, from the stored counts only. */
export function hitmeBoxLine({ extra }: StoredRun): string | null {
  const killed = extra["killed"];
  const lives = extra["lives"];
  const total = extra["total"];
  if (typeof killed !== "number" || typeof lives !== "number" || typeof total !== "number") return null;
  const gone = `${killed} ship${killed === 1 ? "" : "s"} gone`;
  if (killed === total) return `${gone}, all four guns safe`;
  return lives > 0 ? `${gone}, ${lives} ${lives === 1 ? "life" : "lives"} left` : `${gone}, then the guns fell`;
}

/** Hit Me's registry entry: the deal is the server's (`generateHitme`, src/lib/duel/hitme.server.ts). */
export const hitmePuzzle: PuzzleDefinition = {
  key: "hitme",
  category: "arcade",
  name: gameDisplayName("hitme"),
  timeLimitMs: HITME_TIME_MS,
  revealMs: 6_000,
  /** Graded by the server's replay, never by the phone. */
  check: () => false,
  revealHeading: "Your table",
  roundEnd: arcadeRoundEnd<HmState>({
    // The stated objective: every ship dealt with and a life left.
    outcome: (s) => (s.ended === 1 ? { result: "win" } : { result: "loss", cause: s.ended === 2 ? "lives" : "clock" }),
    finishMs: { win: HITME_WIN_MS, loss: HITME_LOSS_MS },
    Box: HitmeBox,
    line: hitmeBoxLine,
    boxParts: ["Ships", "Twenty-ones", "Unhurt"],
  }),
  IntroExample,
  Stage: HitmeStage,
  Reveal: HitmeReveal,
  RunPicture: HitmeRunPicture,
  generate: () => ({ type: "hitme", seed: 1, hitRev: HIT_REV_DEALT }) satisfies HitmePuzzleData,
};

export { HitmeStage, HitmeReveal, IntroExample as HitmeIntroExample };

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";

import { FitText } from "@/components/app/FitText";
import { LiveWord, Medal, StageBackdrop } from "@/design/components";
import { PodiumBlock } from "@/design/art";
import { type CardPlayer } from "@/design/identity/card";
import { serverNow } from "@/lib/duel/clock";
import { shownCountFrom, shownRound, shownTotal } from "@/lib/duel/resultPresentation";
import type { Standing } from "@/lib/duel/scoring";
import { useMomentElapsed, useRoomMomentCues } from "@/lib/fx/useRoomMoments";
import type { MomentSpec } from "@/lib/fx/roomMoments";
import { SCENE, type ScenePlan } from "@/lib/fx/showTimings";
import { useReducedMotion } from "@/lib/motion";
import { playSound, playVoice, stopMusicExcept, stopSound } from "@/lib/sound";

import { CardSlot } from "./CardSlot";

/**
 * The winner reveal and podium as one scene, names last (stage 8 PR 3; Joe's plan v5, 30 Nov 2026; the stakes line
 * dropped). Display only, on the shared clock from the phase's start (`scenePlan` gives every step):
 *
 *  1. the bottom rows, last place up to 4th (rooms of four or more), each counting its final round on;
 *  2. the three podium blocks rise empty (rooms of two: straight to the blank cards);
 *  3. 3rd lands named, its total counting on its block;
 *  4. two blank cards drop on silver and gold and their totals count side by side from 0: silver stops, gold lands a
 *     beat (700 ms) later; a close finish (the photo-finish margin) slows the count to 3 s;
 *  5. a second of silence, "And the winner is…" over it;
 *  6. the winner's name drops onto gold ("Sam wins" in LiveWord), then 2nd's onto silver.
 *
 * The blank cards are the same on every phone, the two players' own included. A tap anywhere skips this phone to the
 * settled frame (the shared end time is unchanged). Reduced motion: every step in place at its time, no counting.
 */
export interface WinnerSceneProps {
  rows: Standing[];
  plan: ScenePlan;
  close: boolean;
  /** This phone's own seat (null for a watcher). */
  mySlot: number | null;
  /** Stage 6's card player for a row. */
  cardOf: (row: Standing) => CardPlayer;
  /** A bottom row's name (the room's nameplate). */
  nameOf: (row: Standing) => ReactNode;
}

const skipped = new Set<number>();
/** Whether this phone skipped the scene that started at `startedAt` (no haptics after a skip). */
export function sceneSkipped(startedAt: number): boolean {
  return skipped.has(startedAt);
}

const fmt = (n: number) => Math.round(n).toLocaleString("en-GB");
const ease = (x: number) => 1 - (1 - x) ** 3;
const clamp = (x: number) => Math.max(0, Math.min(1, x));

/** The scene's elapsed time, every frame until it ends (then the loop stops; a skip jumps to the end). */
function useSceneTime(startedAt: number, end: number, skip: boolean): number {
  const [t, setT] = useState(() => serverNow() - startedAt);
  useEffect(() => {
    if (skip) return;
    let frame = 0;
    const tick = () => {
      const now = serverNow() - startedAt;
      setT(now);
      if (now < end) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [startedAt, end, skip]);
  return skip ? Number.POSITIVE_INFINITY : t;
}

/** The scene column's width and the screen's height (the column fills the safe area). */
function useBox(): [React.RefObject<HTMLDivElement | null>, number, number] {
  const ref = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<[number, number]>([0, 0]);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const read = () => {
      const r = el.getBoundingClientRect();
      setBox((b) => (b[0] === Math.round(r.width) && b[1] === Math.round(r.height) ? b : [Math.round(r.width), Math.round(r.height)]));
    };
    read();
    const ro = typeof ResizeObserver === "function" ? new ResizeObserver(read) : null;
    ro?.observe(el);
    return () => ro?.disconnect();
  }, []);
  return [ref, box[0], box[1]];
}

export function WinnerSceneView({ startedAt, rows, plan, close, mySlot, cardOf, nameOf }: WinnerSceneProps & { startedAt: number }) {
  const [skip, setSkip] = useState(() => sceneSkipped(startedAt));
  const t = useSceneTime(startedAt, plan.end, skip);
  const e0 = useMomentElapsed(startedAt);
  const reduced = useReducedMotion();
  const [colRef, colWidth, height] = useBox();
  const at = (ms: number) => (skip ? -1e6 : ms - e0);
  const line = (ms: number) => ({ "--show-delay": `${at(ms)}ms` }) as CSSProperties;

  // Sound: the room's winner cue, the drum roll under the blank count, "And the winner is…" in the silence, the room's
  // lock as the winner's name drops.
  const spec = useMemo<MomentSpec>(
    () => ({ moment: "winner", effect: "show-winner", phaseMs: plan.end, parts: [], cues: [{ cue: "room.winner", atMs: 0 }, { cue: "room.winner.lock", atMs: plan.winnerName }] }),
    [plan],
  );
  useRoomMomentCues(spec, startedAt);
  useEffect(() => {
    stopMusicExcept("music_winner", 0);
    const timers: ReturnType<typeof setTimeout>[] = [];
    const at = (ms: number, run: () => void) => {
      const wait = startedAt + ms - serverNow();
      if (wait >= 0) timers.push(setTimeout(() => !sceneSkipped(startedAt) && run(), wait));
    };
    at(plan.count, () => playSound("winner_drumroll"));
    at(plan.goldStop, () => stopSound("winner_drumroll"));
    at(plan.goldStop + 200, () => playVoice("winnerIs"));
    return () => {
      timers.forEach(clearTimeout);
      stopSound("winner_drumroll");
    };
  }, [startedAt, plan]);

  const onSkip = () => {
    if (skip) return;
    skipped.add(startedAt);
    stopSound("winner_drumroll");
    setSkip(true);
  };

  const n = rows.length;
  const first = rows[0]!;
  const second = rows[1]!;
  const draw = shownTotal(first) === shownTotal(second) && first.total === second.total;
  const warm =
    0.15 +
    0.1 * clamp((t - plan.rows) / 800) +
    0.15 * clamp((t - plan.podiums) / 600) +
    (plan.two ? 0 : 0.1 * clamp((t - plan.third - 340) / 400)) +
    0.1 * clamp((t - plan.goldStop) / 400) +
    0.4 * clamp((t - plan.winnerName) / 500);

  // The podium: 2nd, 1st, 3rd (rooms of two: 2nd, 1st).
  const order = plan.two ? [1, 0] : [1, 0, 2];
  // The podium fills the column's width (its cards follow the column, stage 6's 300 × 112 mini card); a tall screen
  // (390 × 844 and up) takes the larger medals and type.
  const tall = height >= 720;
  const gap = plan.two ? 16 : 8;
  const width = Math.max(0, colWidth - 2 * 16);
  const colW = width ? Math.floor((width - gap * (order.length - 1)) / order.length) : 0;
  const cardH = Math.max(40, Math.min(96, Math.floor((colW * 112) / 300)));
  const rise = { 2: plan.podiums, 1: plan.podiums + 150, 0: plan.podiums + 300 } as Record<number, number>;
  const drop = { 2: plan.third, 1: plan.count, 0: plan.count } as Record<number, number>;
  const stop = { 2: plan.third + 600, 1: plan.secondStop, 0: plan.goldStop } as Record<number, number>;
  const named = { 2: plan.third, 1: plan.secondName, 0: plan.winnerName } as Record<number, number>;
  const countFrom = (pi: number) => (pi === 2 ? plan.third + 200 : plan.count);

  const shown = (pi: number) => {
    const row = rows[pi]!;
    const start = countFrom(pi);
    if (t < start) return null;
    // The figure the room ranks by, as the podium after it shows: placing points on a Placings room, else the total.
    const to = shownTotal(row);
    const from = pi === 2 ? shownCountFrom(row) : 0;
    if (reduced || t >= stop[pi]!) return t >= stop[pi]! ? to : null;
    const x = (t - start) / (stop[pi]! - start);
    return from + (to - from) * (pi === 2 ? ease(x) : x);
  };

  // The bottom rows: 4th to 6th shown, last first (7th and below land with the first step).
  const bottom = n >= 4 ? rows.slice(3, 6) : [];
  const rowAt = (i: number) => plan.rows + Math.max(0, n - 1 - (3 + i) - (n - 3 - plan.rowSteps)) * SCENE.rowMs;

  return (
    <div className="jz-show-screen jz-scene" data-show="winner" data-skipped={skip ? "" : undefined} aria-label="Winner reveal" onClick={onSkip}>
      <div className="jz-show-stage">
        <StageBackdrop mode="spotlight" warmth={reduced ? Math.round(warm * 4) / 4 : warm} />
      </div>
      <div ref={colRef} className="jz-show-safe jz-scene-col" data-tall={tall ? "" : undefined} data-two={plan.two ? "" : undefined}>
        <div className="jz-scene-top" aria-live="polite">
          {t < plan.winnerName ? (
            <>
              {close && t >= plan.count ? <p className="jz-show-line jz-scene-photo" style={line(plan.count)}>Photo finish</p> : null}
              {t >= plan.goldStop + 200 ? <p className="jz-show-line jz-scene-and" style={line(plan.goldStop + 200)}>And the winner is…</p> : null}
            </>
          ) : (
            <>
              {/* The winner's name shrinks to fit the screen's width (never under 10 px, then two lines), never cut at its edge
                  (motion audit M15, Dec 2026: "Me with a long n"). */}
              <FitText as="h1" className="jz-scene-wins" data-scene-winner="">
                <LiveWord text={draw ? "It’s a draw" : `${first.name} wins`} delayMs={skip ? 0 : 120 - (t - plan.winnerName)} play={!skip} />
              </FitText>
              {/* Always drawn (hidden by its fade until 2nd's name drops), so the heading never moves. */}
              <p className="jz-show-line jz-show-note" style={line(plan.secondName)} aria-hidden={t < plan.secondName || undefined} data-one-line>
                {n} players{draw ? "" : ` · by ${fmt(shownTotal(first) - shownTotal(second))}`}
                {close ? " · photo finish" : ""}
              </p>
            </>
          )}
        </div>

        <div className="jz-scene-podium" data-scene-podium>
          {colW > 0 &&
            order.map((pi) => {
              const row = rows[pi]!;
              const isNamed = t >= named[pi]!;
              const value = shown(pi);
              return (
                <div key={pi} className="jz-scene-col-pod" style={{ width: colW }} data-scene-place={pi + 1}>
                  {/* Every part is drawn from the start, hidden by its own timed fade, so nothing moves when it arrives. */}
                  <span className="jz-show-line jz-scene-medal" style={line(stop[pi]! + 60)}>
                    <Medal place={(pi + 1) as 1 | 2 | 3} size={tall ? "m" : "s"} />
                  </span>
                  {t >= drop[pi]! || skip ? (
                    <CardSlot
                      player={cardOf(row)}
                      height={cardH}
                      arrive="drop"
                      delayMs={at(drop[pi]!)}
                      blank={!isNamed}
                      nameDrop={isNamed && pi !== 2 && !skip}
                      label={pi === 0 ? "First place, name to come" : "Second place, name to come"}
                      className="jz-scene-card"
                      style={{ marginInline: "auto" }}
                    />
                  ) : (
                    <span className="jz-scene-card-space" style={{ height: cardH }} />
                  )}
                  <div className="jz-scene-rise" style={line(rise[pi]!)}>
                    <PodiumBlock
                      place={(pi + 1) as 1 | 2 | 3}
                      panel={<span className="jz-scene-total" data-scene-total>{value === null ? "" : fmt(value)}</span>}
                    />
                  </div>
                </div>
              );
            })}
        </div>

        {bottom.length ? (
          <div className="jz-scene-rows" data-scene-rows>
            {bottom.map((row, i) => (
              <div key={row.slot} className="jz-show-line jz-scene-row" style={line(rowAt(i))} data-scene-row={4 + i}>
                <span className="jz-scene-place">{4 + i}</span>
                <span className="jz-scene-name">{nameOf(row)}</span>
                <span className="jz-show-note">+{fmt(shownRound(row))}</span>
                <span className="jz-scene-row-total">{fmt(shownTotal(row))}</span>
              </div>
            ))}
            {n > 6 ? (
              <p className="jz-show-line jz-show-note jz-scene-more" style={line(plan.rows)}>
                7th–{n}th in the full results
              </p>
            ) : null}
          </div>
        ) : null}
        {mySlot === null ? null : <span className="sr-only">{skip ? "" : "Tap to skip"}</span>}
      </div>
    </div>
  );
}

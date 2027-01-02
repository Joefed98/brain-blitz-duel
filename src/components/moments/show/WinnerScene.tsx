import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";

import { FitText } from "@/components/app/FitText";
import { ColumnHeads } from "@/components/results/ResultsHead";
import { LiveWord, Medal } from "@/design/components";
import { PodiumBlock, Trophy } from "@/design/art";
import { trophyRender } from "@/design/art/trophyArt";
import { useBatterySaver } from "@/lib/battery";
import { type CardPlayer } from "@/design/identity/card";
import { serverNow } from "@/lib/duel/clock";
import { shownRound, shownTotal } from "@/lib/duel/resultPresentation";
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
 *  4. two "?" cards drop on silver and gold, their blocks showing only the bolt (24 Dec 2026, the signed mockup: no
 *     finalist's total, name or colour early) while the drum roll builds, slower for a close finish;
 *  5. the trophy goes dark, then the light catches it 700 ms before the name ("Who won?" under it all along): a sweep
 *     across the cup, its rays, and a glow that settles;
 *  6. the winner's card lands on gold with their total ("Sam wins!"), one cyan burst and a sweep across the card, then
 *     2nd's onto silver. Joint winners land together, both on gold.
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
  /** The room's round count ("Final round / 6 of 6"). */
  round?: number;
  /** A row's room colour, for the card's edge and the avatar's ring. */
  colourOf?: (row: Standing) => string | undefined;
}

/** The trophy's beats before the winner's name (the signed timing): dark for 300 ms, then lit for 700 ms. */
const LIGHT_BEFORE_MS = 700;
const DARK_BEFORE_MS = LIGHT_BEFORE_MS + 300;

const skipped = new Set<number>();
/** Whether this phone skipped the scene that started at `startedAt` (no haptics after a skip). */
export function sceneSkipped(startedAt: number): boolean {
  return skipped.has(startedAt);
}

const fmt = (n: number) => String(Math.round(n));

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

export function WinnerSceneView({ startedAt, rows, plan: planNow, mySlot, cardOf, nameOf, round, colourOf }: WinnerSceneProps & { startedAt: number }) {
  // The room works the plan out again on every redraw. One object while it says the same: a new one started the scene's
  // sounds again, which played the winner sound twice and cut the drum roll off for good (2 Jan 2027).
  const planKey = JSON.stringify(planNow);
  const plan = useMemo(() => planNow, [planKey]); // eslint-disable-line react-hooks/exhaustive-deps
  const [skip, setSkip] = useState(() => sceneSkipped(startedAt));
  const t = useSceneTime(startedAt, plan.end, skip);
  const e0 = useMomentElapsed(startedAt);
  const reduced = useReducedMotion();
  const saver = useBatterySaver();
  const [colRef, colWidth, height] = useBox();
  const at = (ms: number) => (skip ? -1e6 : ms - e0);
  // A light that starts as its beat arrives needs no wait of its own; a phone that opens late finds it part way on.
  const lit = (ms: number) => Math.min(0, at(ms));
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
  // The standings' own places: level on everything they rank by, the first place is shared.
  const draw = first.position === second.position;
  const joint = rows.filter((r) => r.position === 1).length;
  const light = plan.winnerName - LIGHT_BEFORE_MS;
  const lamp = t >= light ? "lit" : t >= plan.winnerName - DARK_BEFORE_MS ? "dark" : "low";

  // The podium: 2nd, 1st, 3rd (rooms of two: 2nd, 1st).
  const order = plan.two ? [1, 0] : [1, 0, 2];
  // The podium fills the column's width (its cards follow the column, stage 6's 300 × 112 mini card); a tall screen
  // (390 × 844 and up) takes the larger medals and type.
  const tall = height >= 720;
  const gap = plan.two ? 16 : 8;
  const width = Math.max(0, colWidth - 2 * 16);
  const colW = width ? Math.floor((width - gap * (order.length - 1)) / order.length) : 0;
  const cardH = (pi: number) => Math.round((tall ? 118 : 86) * (pi === 0 || (draw && rows[pi]?.position === 1) ? 1 : pi === 1 ? 0.94 : 0.84));
  const rise = { 2: plan.podiums, 1: plan.podiums + 150, 0: plan.podiums + 300 } as Record<number, number>;
  const drop = { 2: plan.third, 1: plan.count, 0: plan.count } as Record<number, number>;
  const named = { 2: plan.third, 1: plan.secondName, 0: plan.winnerName } as Record<number, number>;
  // Joint winners land together (every seat level on first on the steps).
  const landsAt = (pi: number) => (draw && rows[pi]?.position === 1 ? plan.winnerName : named[pi]!);

  // The bottom rows: 4th to 6th shown, last first (7th and below land with the first step).
  const bottom = n >= 4 ? rows.slice(3, 6) : [];
  const rowAt = (i: number) => plan.rows + Math.max(0, n - 1 - (3 + i) - (n - 3 - plan.rowSteps)) * SCENE.rowMs;

  return (
    <div className="jz-show-screen jz-scene" data-show="winner" data-skipped={skip ? "" : undefined} aria-label="Winner reveal" onClick={onSkip}>
      <div className="jz-results-bg jz-scene-bg" aria-hidden="true" />
      <div ref={colRef} className="jz-show-safe jz-scene-col" data-tall={tall ? "" : undefined} data-two={plan.two ? "" : undefined}>
        <p className="jz-scene-kicker">{round ? `Final round / ${round} of ${round}` : "Final round"}</p>
        <SceneTrophy lamp={lamp} calm={reduced || saver} delay={lit(light)} />
        <div className="jz-scene-top" aria-live="polite">
          {t < plan.winnerName ? (
            <p className="jz-scene-who">Who won?</p>
          ) : (
            // The winner's name shrinks to fit the screen's width (never under 10 px, then two lines), never cut at its edge
            // (motion audit M15, Dec 2026: "Me with a long n").
            <FitText as="h1" className="jz-scene-wins" data-scene-winner="">
              <LiveWord text={draw ? (joint > 2 || !plan.two ? "Joint winners!" : "A draw") : `${first.name} wins!`} delayMs={skip ? 0 : 120 - (t - plan.winnerName)} play={!skip} />
            </FitText>
          )}
        </div>

        <div className="jz-scene-podium" data-scene-podium>
          {colW > 0 &&
            order.map((pi) => {
              const row = rows[pi]!;
              const isNamed = t >= landsAt(pi);
              const wins = row.position === 1;
              const step = (pi === 0 || (draw && wins) ? 1 : pi + 1) as 1 | 2 | 3;
              const player = cardOf(row);
              return (
                <div key={pi} className="jz-scene-col-pod" style={{ width: colW }} data-scene-place={pi + 1} data-wins={wins && isNamed ? "" : undefined} data-landed={isNamed && !skip && !reduced && pi !== 2 ? "" : undefined}>
                  {/* One burst and one sweep as the winner lands, over a glow that settles. */}
                  {wins && isNamed ? <span className="jz-scene-win-light" data-calm={reduced || saver ? "" : undefined} style={{ "--show-delay": `${lit(landsAt(pi))}ms` } as CSSProperties} aria-hidden="true" /> : null}
                  {t >= drop[pi]! || skip ? (
                    <CardSlot
                      player={player}
                      height={cardH(pi)}
                      step={{ width: colW, edge: colourOf?.(row), you: row.slot === mySlot }}
                      arrive="drop"
                      delayMs={at(drop[pi]!)}
                      blank={!isNamed}
                      nameDrop={isNamed && pi !== 2 && !skip}
                      label={pi === 0 ? "First place, name to come" : "Second place, name to come"}
                      className="jz-scene-card"
                    />
                  ) : (
                    <span className="jz-scene-card-space" style={{ height: cardH(pi) }} />
                  )}
                  <div className="jz-scene-rise" style={line(rise[pi]!)}>
                    <PodiumBlock
                      place={step}
                      panel={
                        <span className="jz-scene-total" data-scene-total>
                          {isNamed ? fmt(shownTotal(row)) : <BoltMark />}
                        </span>
                      }
                    />
                  </div>
                </div>
              );
            })}
        </div>

        {bottom.length ? (
          <div className="rsx jz-scene-rows" data-scene-rows>
            <ColumnHeads final label="Player" gain={round ? `R${round}` : "Gain"} />
            <div className="rs-list rsx-table">
              {bottom.map((row, i) => (
                <div key={row.slot} className="jz-show-line rs-row" style={{ ...line(rowAt(i)), ["--you" as string]: colourOf?.(row) ?? "var(--jz-text-3)" }} data-scene-row={4 + i}>
                  <div className="rsx-row rsx-final-row">
                    <Medal place={row.position} />
                    {nameOf(row)}
                    <span className="rsx-gain">
                      <span>+{fmt(shownRound(row))}</span>
                    </span>
                    <span className="rs-total">{fmt(shownTotal(row))}</span>
                    <span />
                  </div>
                </div>
              ))}
            </div>
            {n > 6 ? (
              <p className="jz-show-line jz-show-note jz-scene-more" style={line(plan.rows)}>
                {n === 7 ? "7th" : `7th–${n}th`} in the full results
              </p>
            ) : null}
          </div>
        ) : null}
        <button type="button" className="jz-scene-skip" data-done={skip || t >= plan.end ? "" : undefined} disabled={skip}>
          Tap to skip
        </button>
      </div>
    </div>
  );
}

/** The bolt on a finalist's block until their card lands. */
const BoltMark = () => (
  <svg className="jz-scene-bolt" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M14 1.5 4 14h6.2L8.6 22.5 20 9.5h-6.6z" fill="currentColor" />
  </svg>
);

/**
 * The championship cup under the light: low, dark for a beat, then lit with its rays, a sweep across it and a glow that
 * settles. Calm (reduced motion, battery saver): the lit cup and its settled glow, no rays, sweep or movement.
 */
function SceneTrophy({ lamp, calm, delay }: { lamp: "low" | "dark" | "lit"; calm: boolean; delay: number }) {
  const mask = trophyRender("championship");
  return (
    <div className="jz-scene-trophy" data-lamp={lamp} data-calm={calm ? "" : undefined} style={{ "--show-delay": `${delay}ms` } as CSSProperties} aria-hidden="true">
      {calm ? null : <span className="jz-scene-rays" />}
      <span className="jz-scene-glow" />
      <span className="jz-scene-cup">
        <Trophy kind="championship" />
        {calm || !mask ? null : (
          <span className="jz-scene-cup-light" style={{ WebkitMaskImage: `url(${mask})`, maskImage: `url(${mask})` }}>
            <span />
          </span>
        )}
      </span>
    </div>
  );
}

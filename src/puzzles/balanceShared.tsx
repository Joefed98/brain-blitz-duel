/**
 * Counterweight on `balanceRev` 6 (docs/gameplay/games/balance.md, balanceShared.ts): a group of scales over one shared
 * tray. The stage keeps the round's log (hangs, moves, weights put back) and draws what replaying it gives, the same
 * replay the server grades. Drawn with Counterweight's own beam, weights, bars and tray.
 */
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";

import { useGoalProgress, useStageGoal } from "@/components/duel/GameFrame";
import { PlayCount } from "@/components/frame/Placement";
import { useBoardFinish } from "@/components/frame/PuzzleFrame";
import { NO_SCROLL_STYLE, useNoTouchScroll } from "@/components/puzzles/noScroll";
import { soundCue } from "@/components/puzzles/numberPolish";
import { RevealBoards, RevealFacts, RevealView, useRevealBoard, type BoardMark, type RevealSide } from "@/components/puzzles/number/RevealParts";
import { BalanceFinish, BalanceRevealScene, BalanceScene, balanceLayout, holeAt, weightAt, type HungWeight, type ScaleView } from "@/components/puzzles/number/balanceLook";
import { inIntroDemo, useSceneSize } from "@/components/puzzles/number/looks";
import { pegDistance, pegIsLeft, scalePegs } from "@/lib/duel/balance";
import {
  balanceGroupPar,
  balanceGroupScales,
  balanceNeedsHung,
  balanceSharedAllows,
  balanceSharedForces,
  balanceSharedLevel,
  balanceSharedPar,
  balanceSpotOf,
  replayBalanceShared,
  type BalanceSharedPuzzle,
  type Spot,
} from "@/lib/duel/balanceShared";
import { useShownState, useStageState } from "@/lib/duel/stageState";
import type { BalanceScale } from "@/lib/duel/types";
import { useReducedMotion } from "@/lib/motion";
import { puzzleReject } from "@/lib/fx/puzzleReject";
import { playLock } from "@/lib/sound";
import { BalanceDemoView } from "./balanceDemoView";
import type { PuzzleRevealProps, PuzzleStageProps } from "./types";

/** How long a confirmed group stays up before the next one, and a note about a refused move. */
const SECURED_MS = 900;
const NOTE_MS = 1700;

/** The group's word: "Pair 1" for two scales. */
const groupWord = (scales: number) => (scales === 2 ? "Pair" : "Group");

/** What a scale shows: its fixed weights and the tray's hung on it, and the two sums. */
function scaleView(scale: BalanceScale, tray: readonly number[], spots: readonly Spot[], index: number, hide: boolean): ScaleView {
  const on = new Map<number, HungWeight>(scale.fixed.map((f) => [f.peg, { value: f.w }]));
  spots.forEach((s, w) => {
    if (s?.scale === index) on.set(s.peg, { value: tray[w]!, w });
  });
  return { pegs: scalePegs(scale), on, hide, ...balanceSharedForces(scale, tray, spots, index) };
}

function heavier(f: { left: number; right: number }): string {
  return f.left === f.right ? "Level" : f.left > f.right ? "Left heavier" : "Right heavier";
}

/** The scene is drawn once its room is known, never first at a stand-in size: it is the heaviest of the Number games to draw. */
const UNMEASURED = { width: 0, height: 0 };
const STAND_IN = { width: 343, height: 440 };

export function BalanceSharedStage({ puzzle, locked, onSubmit, onDraftAnswer, stateKey = "balance" }: PuzzleStageProps) {
  const data = puzzle as BalanceSharedPuzzle;
  const [log, setLog] = useStageState<string>(stateKey, "balanceLog", () => "");
  const run = useMemo(() => replayBalanceShared(data, log), [data, log]);
  const [picked, setPicked] = useShownState<number | null>(stateKey, "picked", null);
  /** The group just confirmed, held on the screen for a moment. */
  const [held, setHeld] = useShownState<number | null>(stateKey, "held", null);
  const [note, setNote] = useShownState<{ text: string; n: number } | null>(stateKey, "note", null);
  const [finish, setFinish] = useState<"win" | "loss" | null>(null);
  /** The weight just hung: it swings on its chain as it lands. */
  const [dropped, setDropped] = useState<number | null>(null);
  const reduced = useReducedMotion();
  const submitted = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const root = useRef<HTMLDivElement | null>(null);
  useNoTouchScroll(root);
  const { ref: arena, size: room } = useSceneSize<HTMLDivElement>(UNMEASURED);
  const measured = room.width > 0;
  const size = measured ? room : STAND_IN;
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);
  useEffect(() => {
    if (!note) return;
    const t = setTimeout(() => setNote(null), NOTE_MS);
    return () => clearTimeout(t);
  }, [note]);
  useEffect(() => {
    onDraftAnswer?.(log);
  }, [log, onDraftAnswer]);

  const total = data.groups.length;
  const all = run.secured === total;
  const g = held ?? Math.min(run.secured, total - 1);
  const group = data.groups[g]!;
  const scales = useMemo(() => balanceGroupScales(data, g), [data, g]);
  const spots = run.spots[g]!;
  const hangs = run.hangs[g]!;
  const word = groupWord(group.scales);
  const secured = g < run.secured;
  const busy = locked || submitted.current || held !== null || all || finish !== null;
  useGoalProgress({ done: run.secured, total, text: total > 1 ? `${word} ${g + 1} of ${total}` : `${scales.length} scales` });
  useStageGoal("balance", `Balance ${scales.length === 2 ? "both" : "all three"} scales from one tray`);

  // Until the shared round-end sequence is live the finish is the frame's own beat; then the registered one replaces it.
  useBoardFinish({
    win: ({ reduced: calm }) => {
      setFinish("win");
      return calm ? 300 : 1200;
    },
    loss: ({ reduced: calm }) => {
      setFinish("loss");
      soundCue("balance.timeUp");
      return calm ? 300 : 900;
    },
  });

  const say = (text: string) => setNote((n) => ({ text, n: (n?.n ?? 0) + 1 }));
  const send = (event: string) => {
    const next = log ? `${log},${event}` : event;
    setLog(next);
    setPicked(null);
    setDropped(Number(event.split(":")[0]));
    const after = replayBalanceShared(data, next);
    if (after.secured === run.secured) return;
    if (after.secured === total) {
      playLock();
      submitted.current = true;
      onSubmit(next);
      return;
    }
    soundCue("balance.stageClear");
    setHeld(run.secured);
    timer.current = setTimeout(() => {
      timer.current = null;
      setHeld(null);
    }, SECURED_MS);
  };
  const tapWeight = (w: number) => {
    if (busy) return;
    if (picked !== w) {
      soundCue(spots[w] ? "balance.pickup" : "balance.select");
      setPicked(w);
      return;
    }
    // Tapped again: a hung weight goes back to the tray, one on the tray is put down.
    if (!spots[w]) return setPicked(null);
    soundCue("balance.lift");
    send(String(w));
  };
  const tapNotch = (scale: number, peg: number) => {
    if (busy || picked === null) return;
    if (!balanceSharedAllows(group, scales, spots, hangs, picked, scale, peg)) {
      puzzleReject();
      say(!spots[picked] && balanceNeedsHung(group, spots) <= 0 ? "One weight stays on the tray" : "No hangs left: slide weights along their own scale");
      return;
    }
    soundCue("balance.drop");
    send(`${picked}:${scale}:${peg}`);
  };
  const tapEmpty = () => {
    if (busy) return;
    soundCue("balance.nudge");
    say("Pick a weight first");
  };
  const tapRack = () => {
    if (busy || picked === null || !spots[picked]) return;
    soundCue("balance.lift");
    send(String(picked));
  };

  const forces = scales.map((s, i) => balanceSharedForces(s, group.tray, spots, i));
  const views = useMemo(() => scales.map((s, i) => scaleView(s, group.tray, spots, i, !!data.hideBalance)), [scales, group, spots, data.hideBalance]);
  const pegs = scales.map(scalePegs);
  const pegKey = pegs.join();
  const layout = useMemo(() => balanceLayout(size.width, size.height, scales.length, pegKey.split(",").map(Number), group.tray.length), [size, scales.length, pegKey, group.tray.length]);
  const rack = useMemo(() => group.tray.map((value, w) => ({ value, hung: !!spots[w] })), [group, spots]);
  const level = forces.filter((f) => f.left === f.right).length;
  const said = finish === "loss" ? `Time ran out, ${level} of ${scales.length} level` : finish === "win" ? "Balanced" : note ? note.text : secured ? `${word} balanced` : "";
  const step = Math.abs(layout.scales[0]!.holeX(1) - layout.scales[0]!.holeX(0));

  if (inIntroDemo(stateKey)) return <BalanceDemoView {...{ data, g, scales, spots, hangs, picked, finish, note, secured, word, size, root, arena, tapWeight, tapNotch, tapEmpty, tapRack }} />;

  // Nothing hung yet: the beams stand where they are drawn, so a phone settling its screen as the round opens never tips them.
  const settled = reduced || !log;

  return (
    <div ref={root} data-polish="balance" data-balance-shared="" data-number-look="" data-balance-look="" data-still={settled ? "" : undefined} data-stage-column="3" className="flex min-h-0 w-full flex-1 flex-col" style={NO_SCROLL_STYLE}>
      <div ref={arena} data-game-arena="balance" style={{ "--arena-max": "none" } as CSSProperties}>
        <PlayCount size="large">
          <b key={note?.n ?? 0} className={note && !reduced ? "nl-refused" : undefined} data-move-limit={group.limit}>{hangs} / {group.limit}</b>
          <span>Par {balanceGroupPar(group)}</span>
        </PlayCount>
        <span className="sr-only" role="status">{said}</span>
        {measured ? <BalanceScene key={g} layout={layout} views={views} tray={rack} picked={picked} dropped={dropped} still={settled} /> : null}
        {scales.map((scale, i) => {
          const f = forces[i]!;
          const at = layout.scales[i]!;
          const view = views[i]!;
          return (
            <div key={`${g}-${i}`} role="group" aria-label={`Scale ${i + 1}, ${data.hideBalance ? heavier(f) : `left ${f.left}, right ${f.right}`}`} data-shared-scale={i} data-level={f.left === f.right ? "" : undefined} className="balance-instrument">
              {i === 0 ? <i data-balance-pivot="" aria-hidden="true" style={{ position: "absolute", left: at.cx, top: at.beamY }} /> : null}
              {Array.from({ length: pegs[i]! }, (_, peg) => {
                const hole = holeAt(at, view, peg);
                const item = view.on.get(peg);
                const free = picked !== null && !item;
                const top = Math.min(hole.y - at.rise(peg) - 14, hole.y - 32);
                return (
                  <button key={peg} type="button" aria-label={`Place at distance ${pegDistance(peg, pegs[i])} on the ${pegIsLeft(peg, pegs[i]) ? "left" : "right"}`} aria-disabled={!free} className="balance-notch nl-hit"
                    style={{ left: hole.x - step / 2, top, width: step, height: hole.y + (item ? 10 : 20) - top }}
                    onClick={() => { if (free) tapNotch(i, peg); else if (!item && picked === null) tapEmpty(); }} />
                );
              })}
              {[...view.on].map(([peg, item]) => {
                if (item.w === undefined) return null;
                const { x, y } = weightAt(at, view, peg);
                const wide = Math.max(at.r * 2, Math.min(44, step));
                const top = y - at.r * 1.9;
                return (
                  <div key={`w${item.w}`} data-bell-tray={item.w} className="contents">
                    <button type="button" aria-label={`Select weight ${item.value}`} className="nl-hit" style={{ left: x - wide / 2, top, width: wide, height: Math.max(44, Math.min(at.r * 3, size.height - 12 - top)) }}
                      onClick={() => tapWeight(item.w!)} />
                  </div>
                );
              })}
            </div>
          );
        })}
        <div data-game-controls="tray" onClick={tapRack} className="bal-rack" role="group" aria-label={group.spare ? "Shared tray. One weight stays on it." : "Shared tray"} style={{ position: "absolute", left: layout.tray.x, top: layout.tray.y, width: layout.tray.w, height: layout.tray.h }}>
          {group.tray.map((value, w) => {
            if (spots[w]) return null;
            const slot = layout.slot(w);
            const wide = group.tray.length > 1 ? Math.min(62, layout.slot(1).x - layout.slot(0).x) : 62;
            return (
              <button key={w} type="button" aria-label={`Select weight ${value}`} data-selected={picked === w} data-tray-cup={w} className="nl-hit" style={{ left: slot.x - layout.tray.x - wide / 2, top: 0, width: wide, height: "100%" }}
                onClick={(event) => {
                  event.stopPropagation();
                  tapWeight(w);
                }} />
            );
          })}
        </div>
        <BalanceFinish layout={layout} views={views} tray={rack} />
      </div>
    </div>
  );
}

export function BalanceSharedReveal({ puzzle, myAnswer, myCorrect, myMsRemaining, timeLimitMs }: PuzzleRevealProps) {
  const data = puzzle as BalanceSharedPuzzle;
  const run = useMemo(() => replayBalanceShared(data, myAnswer ?? ""), [data, myAnswer]);
  const marks: BoardMark[] = data.groups.map((_, i) => (i < run.secured ? "right" : run.spots[i]!.some(Boolean) ? "wrong" : "open"));
  const [index, setIndex] = useRevealBoard(marks);
  const [side, setSide] = useState<RevealSide>("solution");
  const { ref, size } = useSceneSize<HTMLDivElement>(STAND_IN);
  const group = data.groups[index]!;
  const scales = balanceGroupScales(data, index);
  const codes = data.solutions?.[index];
  const mine = run.spots[index]!;
  const canSwitch = marks[index] !== "right" && !!codes;
  const showing: RevealSide = canSwitch ? side : "yours";
  const solution = codes?.map(balanceSpotOf) ?? null;
  const shown = showing === "solution" && solution ? solution : mine;
  // Compare each hanging weight with the revealed position, including the peg.
  const elsewhere = new Set(showing === "solution" && solution && mine.some(Boolean) ? solution.flatMap((s, w) => (s && (mine[w]?.scale !== s.scale || mine[w]?.peg !== s.peg) ? [w] : [])) : []);
  const shownViews = scales.map((scale, i) => scaleView(scale, group.tray, shown, i, false));
  const off = group.tray.filter((_, w) => !shown[w]);
  const word = groupWord(group.scales);
  const elapsed = myCorrect && myMsRemaining !== undefined ? ((timeLimitMs - myMsRemaining) / 1000).toFixed(1) : null;
  const hangs = run.hangs.reduce((a, b) => a + b, 0);
  return (
    <div data-balance-reveal data-polish="balance" className="bal-reveal flex min-h-0 w-full flex-1 flex-col items-center gap-2 py-1">
      <RevealBoards noun={word} marks={marks} index={index} onIndex={(i) => { setIndex(i); setSide("solution"); }}>
        {canSwitch ? <RevealView value={showing} onChange={setSide} /> : null}
        <div ref={ref} className="flex w-full flex-col items-center gap-2" data-reveal-side={showing}>
          <BalanceRevealScene width={Math.min(size.width, 460)} views={shownViews} marks={elsewhere} />
          {shownViews.map((v, i) => <span key={i} className="sr-only">{`Scale ${i + 1}, left ${v.left}, right ${v.right}`}</span>)}
        </div>
        {off.length ? <p className="bal-reveal-note">{showing === "solution" ? "Stays on the tray" : "Still on the tray"}: {off.join(", ")}</p> : null}
        {elsewhere.size ? <p className="bal-reveal-note"><span className="bal-reveal-ring" aria-hidden="true" /> Ringed weights need a move</p> : null}
      </RevealBoards>
      <RevealFacts facts={[
        { label: "Level", value: `${balanceSharedLevel(run)} of ${data.scales.length}`, ...(myCorrect ? { tone: "good" as const } : {}) },
        { label: "Hangs", value: `${hangs}, par ${balanceSharedPar(data)}` },
        elapsed ? { label: "Time", value: `${elapsed} s` } : null,
      ]} />
    </div>
  );
}

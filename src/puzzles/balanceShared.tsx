/**
 * Counterweight on `balanceRev` 6 (docs/gameplay/games/balance.md, balanceShared.ts): a group of scales over one shared
 * tray. The stage keeps the round's log (hangs, moves, weights put back) and draws what replaying it gives, the same
 * replay the server grades. Drawn with Counterweight's own beam, weights, bars and tray.
 */
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";

import { useGoalProgress, useStageGoal } from "@/components/duel/GameFrame";
import { useBoardFinish } from "@/components/frame/PuzzleFrame";
import { useBeforePaint } from "@/components/puzzles/useBeforePaint";
import { NO_SCROLL_STYLE, useNoTouchScroll } from "@/components/puzzles/noScroll";
import { soundCue } from "@/components/puzzles/numberPolish";
import { RevealBoards, RevealFacts, RevealView, useRevealBoard, type BoardMark, type RevealSide } from "@/components/puzzles/number/RevealParts";
import { Button } from "@/components/ui/button";
import { scalePegs } from "@/lib/duel/balance";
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
import { useStageState } from "@/lib/duel/stageState";
import type { BalanceScale } from "@/lib/duel/types";
import { gameFx } from "@/lib/fx/kit";
import { puzzleReject } from "@/lib/fx/puzzleReject";
import { playLock } from "@/lib/sound";
import { BalanceArt, Beam, ForceBars, RoundWeight } from "./balance";
import type { PuzzleRevealProps, PuzzleStageProps } from "./types";

/** How long a confirmed group stays up before the next one, and a note about a refused move. */
const SECURED_MS = 900;
const NOTE_MS = 1700;
/** The beams tip this far at most, so a tilted scale stays clear of the next one. */
const MAX_TILT = 6;

/** The group's word: "Pair 1" for two scales. */
const groupWord = (scales: number) => (scales === 2 ? "Pair" : "Group");

/** One scale with the weights hung on it: the beam only knows its own weights, `ids` says which tray weight each is. */
function ownBeam(scale: BalanceScale, tray: readonly number[], spots: readonly Spot[], index: number) {
  const ids = tray.map((_, w) => w).filter((w) => spots[w]?.scale === index);
  return { ids, scale: { ...scale, tray: ids.map((w) => tray[w]!) }, placement: ids.map((w) => spots[w]!.peg) };
}

function heavier(f: { left: number; right: number }): string {
  return f.left === f.right ? "Level" : f.left > f.right ? "Left heavier" : "Right heavier";
}

function useSize<T extends HTMLElement>() {
  const ref = useRef<T | null>(null);
  const [size, setSize] = useState({ width: 343, height: 440 });
  useBeforePaint(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => setSize({ width: el.clientWidth, height: el.clientHeight });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return { ref, size };
}

export function BalanceSharedStage({ puzzle, locked, onSubmit, onDraftAnswer, stateKey = "balance" }: PuzzleStageProps) {
  const data = puzzle as BalanceSharedPuzzle;
  const [log, setLog] = useStageState<string>(stateKey, "balanceLog", () => "");
  const run = useMemo(() => replayBalanceShared(data, log), [data, log]);
  const [picked, setPicked] = useState<number | null>(null);
  /** The group just confirmed, held on the screen for a moment. */
  const [held, setHeld] = useState<number | null>(null);
  const [note, setNote] = useState<{ text: string; n: number } | null>(null);
  const [finish, setFinish] = useState<"win" | "loss" | null>(null);
  const submitted = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const root = useRef<HTMLDivElement | null>(null);
  useNoTouchScroll(root);
  const { ref: arena, size } = useSize<HTMLDivElement>();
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

  useBoardFinish({
    win: ({ reduced }) => {
      setFinish("win");
      requestAnimationFrame(() => gameFx("win", root.current?.querySelector(".balance-instrument") ?? null, { silent: true }));
      return reduced ? 300 : 1200;
    },
    loss: ({ reduced }) => {
      setFinish("loss");
      soundCue("balance.timeUp");
      requestAnimationFrame(() => gameFx("wrong", root.current?.querySelector(".balance-instrument") ?? null, { silent: true }));
      return reduced ? 300 : 900;
    },
  });

  const say = (text: string) => setNote((n) => ({ text, n: (n?.n ?? 0) + 1 }));
  const send = (event: string) => {
    const next = log ? `${log},${event}` : event;
    setLog(next);
    setPicked(null);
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

  const pegs = Math.max(...scales.map(scalePegs));
  const spacing = Math.max(30, Math.min(50, Math.floor((size.width - 4) / pegs)));
  // Each scale with its bars under it (20 px); three on a small phone get a shorter stand.
  const tall = Math.max(118, Math.min(170, Math.floor(size.height / scales.length) - 26));
  const forces = scales.map((s, i) => balanceSharedForces(s, group.tray, spots, i));
  const level = forces.filter((f) => f.left === f.right).length;
  const need = balanceNeedsHung(group, spots);
  const status = finish === "win" ? "Balanced" : finish === "loss" ? `${level} of ${scales.length} level`
    : secured ? `${word} balanced` : need > 0 ? `${need} to hang` : level === scales.length - 1 ? "One scale is out" : `${level} of ${scales.length} level`;
  // The tray in one row: each weight's own slot, empty while it hangs.
  const cup = Math.min(58, Math.floor((size.width - 12) / group.tray.length));

  return (
    <div ref={root} data-polish="balance" data-redesign="" data-balance-shared="" data-stage-column="3" className="flex min-h-0 w-full flex-1 flex-col items-center gap-1.5" style={NO_SCROLL_STYLE}>
      <BalanceArt />
      <div className="nr-score" data-outcome={finish ?? undefined} role="status" style={{ paddingTop: 0 }}>
        <span>
          {finish === "loss" ? "Time ran out" : note ? note.text : <>{total > 1 ? `${word} ${g + 1}/${total} | ` : ""}Hangs <span data-move-limit={group.limit}>{hangs}/{group.limit}</span> | Par {balanceGroupPar(group)}</>}
        </span>
        <strong style={{ fontSize: 26 }}>{status}</strong>
      </div>
      <div ref={arena} data-game-arena="balance" className="flex min-h-0 w-full flex-1 flex-col items-center justify-evenly" style={{ "--arena-max": "none" } as CSSProperties}>
        {scales.map((scale, i) => {
          const own = ownBeam(scale, group.tray, spots, i);
          const f = forces[i]!;
          return (
            <div key={`${g}-${i}`} role="group" aria-label={`Scale ${i + 1}, ${data.hideBalance ? heavier(f) : `left ${f.left}, right ${f.right}`}`} data-shared-scale={i} data-level={f.left === f.right ? "" : undefined} className="relative flex shrink-0 flex-col items-center">
              <Beam
                scale={own.scale}
                placement={own.placement}
                spacing={spacing}
                selected={picked === null ? null : own.ids.includes(picked) ? own.ids.indexOf(picked) : -1}
                showControls
                solving={finish === "win"}
                round
                maxTilt={MAX_TILT}
                tall={tall}
                onWeightTap={(k) => tapWeight(own.ids[k]!)}
                onPlace={(peg) => tapNotch(i, peg)}
                onEmptyNotch={tapEmpty}
              />
              <div className="relative flex h-5 w-full items-center justify-between text-sm font-extrabold tabular-nums text-[var(--jz-text)]">
                <span className="w-9 text-center">{data.hideBalance ? null : f.left}</span>
                <ForceBars left={f.left} right={f.right} top={2} width={spacing * scalePegs(scale) - 84} cx={(spacing * scalePegs(scale)) / 2} {...(data.hideBalance ? { label: heavier(f) } : {})} />
                <span className="w-9 text-center">{data.hideBalance ? null : f.right}</span>
              </div>
            </div>
          );
        })}
      </div>
      <div data-game-controls="tray" className="w-full shrink-0 pb-2">
        <div onClick={tapRack} className="bal-rack relative flex w-full items-center justify-center" style={{ minHeight: 58 }} role="group" aria-label={group.spare ? "Shared tray. One weight stays on it." : "Shared tray"}>
          {group.tray.map((value, w) =>
            spots[w] ? (
              <span key={w} aria-hidden="true" style={{ width: cup, height: 50 }} />
            ) : (
              <Button key={w} variant="ghost" aria-label={`Select weight ${value}`} data-selected={picked === w} data-tray-cup={w} className="bal-tray-cup p-0" style={{ width: cup, height: 50 }}
                onClick={(event) => {
                  event.stopPropagation();
                  tapWeight(w);
                }}>
                <RoundWeight value={value} fixed={false} width={Math.min(46, cup)} height={48} />
              </Button>
            ),
          )}
        </div>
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
  const { ref, size } = useSize<HTMLDivElement>();
  const group = data.groups[index]!;
  const scales = balanceGroupScales(data, index);
  const codes = data.solutions?.[index];
  const mine = run.spots[index]!;
  const canSwitch = marks[index] !== "right" && !!codes;
  const showing: RevealSide = canSwitch ? side : "yours";
  const solution = codes?.map(balanceSpotOf) ?? null;
  const shown = showing === "solution" && solution ? solution : mine;
  // Weights that belong on another scale than the one you hung them on.
  const elsewhere = new Set(showing === "solution" && solution ? solution.flatMap((s, w) => (mine[w] && mine[w]!.scale !== s?.scale ? [w] : [])) : []);
  const pegs = Math.max(...scales.map(scalePegs));
  const spacing = Math.max(26, Math.min(40, Math.floor((size.width - 12) / pegs)));
  const off = group.tray.filter((_, w) => !shown[w]);
  const word = groupWord(group.scales);
  const elapsed = myCorrect && myMsRemaining !== undefined ? ((timeLimitMs - myMsRemaining) / 1000).toFixed(1) : null;
  const hangs = run.hangs.reduce((a, b) => a + b, 0);
  return (
    <div data-balance-reveal data-polish="balance" className="bal-reveal flex min-h-0 w-full flex-1 flex-col items-center gap-2 py-1">
      <BalanceArt />
      <RevealBoards noun={word} marks={marks} index={index} onIndex={(i) => { setIndex(i); setSide("solution"); }}>
        {canSwitch ? <RevealView value={showing} onChange={setSide} /> : null}
        <div ref={ref} className="flex w-full flex-col items-center gap-2" data-reveal-side={showing}>
          {scales.map((scale, i) => {
            const own = ownBeam(scale, group.tray, shown, i);
            const f = balanceSharedForces(scale, group.tray, shown, i);
            return (
              <div key={i} role="group" aria-label={`Scale ${i + 1}, left ${f.left}, right ${f.right}`} className="flex items-center gap-1 text-xs font-extrabold tabular-nums">
                <span className="w-7 text-right">{f.left}</span>
                <Beam scale={own.scale} placement={own.placement} spacing={Math.min(spacing, Math.floor((size.width - 72) / scalePegs(scale)))} compact round maxTilt={MAX_TILT} marks={new Set(own.ids.flatMap((w, k) => (elsewhere.has(w) ? [k] : [])))} />
                <span className="w-7">{f.right}</span>
              </div>
            );
          })}
        </div>
        {off.length ? <p className="bal-reveal-note">{showing === "solution" ? "Stays on the tray" : "Still on the tray"}: {off.join(", ")}</p> : null}
        {elsewhere.size ? <p className="bal-reveal-note"><span className="bal-reveal-ring" aria-hidden="true" /> You hung this on another scale</p> : null}
      </RevealBoards>
      <RevealFacts facts={[
        { label: "Level", value: `${balanceSharedLevel(run)} of ${data.scales.length}`, ...(myCorrect ? { tone: "good" as const } : {}) },
        { label: "Hangs", value: `${hangs}, par ${balanceSharedPar(data)}` },
        elapsed ? { label: "Time", value: `${elapsed} s` } : null,
      ]} />
    </div>
  );
}

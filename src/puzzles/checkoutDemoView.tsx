/**
 * Checkout's closing wedges as the intro's saved demo was recorded on them (checkoutRev 5 before the December 2026 look).
 * Drawing only: checkoutWedges.tsx keeps the round. It goes when a demo is recorded on today's look.
 */
import { useRef, useState } from "react";

import { PolishStyle } from "@/components/puzzles/numberPolish";
import { useBeforePaint } from "@/components/puzzles/useBeforePaint";
import { checkoutDartLabel, type CheckoutDart } from "@/lib/duel/checkout";
import type { CheckoutClosed, CheckoutThrow } from "@/lib/duel/checkoutWedges";
import type { CheckoutPuzzleData, CheckoutStageData } from "@/lib/duel/types";
import { Board, CHECKOUT_CSS, ROOT_STYLE } from "./checkout";

const signed = (v: number) => (v < 0 ? `−${-v}` : String(v));

/** Every target in order, each with its darts as dots: done, being thrown at, or to come. */
function Targets({ stages, at }: { stages: readonly CheckoutStageData[]; at: number }) {
  return (
    <ol className="flex w-full shrink-0 justify-center gap-1.5" aria-label="Targets, in order" data-checkout-targets>
      {stages.map((s, i) => (
        <li
          key={i}
          data-state={i < at ? "done" : i === at ? "now" : "next"}
          aria-current={i === at ? "step" : undefined}
          aria-label={`${s.target}, ${s.exactDarts ? "exactly " : ""}${s.maxDarts} ${s.maxDarts === 1 ? "dart" : "darts"}${i < at ? ", checked out" : ""}`}
          className={`flex min-w-0 flex-1 flex-col items-center rounded-lg border px-1 py-1 leading-none ${i === at ? "border-[var(--jz-gold)] text-[var(--jz-text)]" : "border-transparent text-[var(--jz-text-2)]"} bg-[var(--jz-surface-2)]`}
        >
          <span className={`text-base font-extrabold tabular-nums ${i < at ? "line-through" : ""}`}>{s.target}</span>
          <span className="text-xs" aria-hidden="true">{i < at ? "✓" : "●".repeat(s.maxDarts)}</span>
        </li>
      ))}
    </ol>
  );
}

export interface CheckoutDemoViewProps {
  data: CheckoutPuzzleData;
  index: number;
  darts: readonly CheckoutThrow[];
  left: number;
  closed: CheckoutClosed;
  /** Targets checked out so far, and whether the last dart is still flying or a target is held on the board. */
  done: number;
  all: boolean;
  fresh: boolean;
  finale: boolean;
  bust: boolean;
  out: boolean;
  stuck: boolean;
  busy: boolean;
  finish: "win" | "loss" | null;
  aim: { dart: CheckoutDart | null; x: number; y: number; text: string } | null;
  onLand: () => void;
  onPoint: (kind: "down" | "move" | "up" | "cancel", x: number, y: number) => void;
  undo: () => void;
  reset: () => void;
}

export function CheckoutDemoView({ data, index, darts, left, closed, done, all, fresh, finale, bust, out, stuck, busy, finish, aim, onLand, onPoint, undo, reset }: CheckoutDemoViewProps) {
  const total = data.stages.length;
  const stage = data.stages[index]!;
  const box = useRef<HTMLDivElement | null>(null);
  const [size, setSize] = useState({ width: 340, height: 320 });
  useBeforePaint(() => {
    const node = box.current;
    if (!node) return;
    const measure = () => setSize({ width: node.clientWidth, height: node.clientHeight });
    const ro = new ResizeObserver(measure);
    ro.observe(node);
    measure();
    return () => ro.disconnect();
  }, []);
  const remaining = stage.maxDarts - darts.length;
  const rule = stage.anyRing ? "Any finish" : "Double out";
  return (
    <div data-play-area data-stage-column="1" data-checkout-root data-co-redesign="" data-redesign="" data-finish={finish ?? undefined} className="flex min-h-0 w-full flex-1 flex-col items-center gap-2 pb-0.5 pt-1" style={ROOT_STYLE}>
      <PolishStyle id="checkout" css={CHECKOUT_CSS} />
      <Targets stages={data.stages} at={all ? total : index} />
      <div className="nr-score" style={{ paddingTop: 0 }} data-outcome={finish ?? undefined} role="status">
        <span>
          {finish ? (finish === "win" ? "Game shot" : "Time ran out") : stuck ? "Out of darts: undo one or reset" : <>{stage.exactDarts ? "Exactly " : ""}{remaining} {remaining === 1 ? "dart" : "darts"} | {rule}</>}
        </span>
        <strong>{finish === "win" ? `${total}/${total} out` : finish === "loss" ? `${left} left` : bust ? "Bust" : out ? "Out" : left}</strong>
        {aim && !finish && <span className="nr-aim">{aim.text}</span>}
      </div>
      <div ref={box} data-game-arena="board" className="co-arena co-arena-redesign flex min-h-0 w-full flex-1 items-center justify-center" style={{ maxHeight: "none" }}>
        <Board
          stage={stage}
          darts={darts}
          closed={closed}
          fresh={fresh ? darts.length - 1 : -1}
          lit={finale && all ? "final" : out ? "stage" : null}
          busted={bust}
          finish={2}
          flight
          onLand={onLand}
          onPoint={onPoint}
          aim={aim}
          glow={out || finish ? null : stage.anyRing ? "any" : 2}
          size={Math.max(180, Math.min(size.width + 4, size.height - 4))}
        />
      </div>
      <div data-checkout-darts aria-live="polite" data-checkout-bust={bust ? "" : undefined} className="co-dart-row flex w-full shrink-0 justify-center gap-2">
        {Array.from({ length: stage.maxDarts }, (_, k) => {
          const d = darts[k];
          if (!d) return <span key={k} className="co-chip" data-empty="">Dart {k + 1}</span>;
          return (
            <span key={k} className="co-chip" data-fin={out && k === darts.length - 1 ? "" : undefined} data-out={bust ? "" : undefined}>
              {checkoutDartLabel(stage, d)} <small>{signed(d.value)}</small>
            </span>
          );
        })}
        <span hidden data-checkout-left>{left}</span>
      </div>
      <div data-game-controls="actions" className="flex w-full shrink-0 gap-2">
        <button type="button" data-nr-key="" className="co-undo h-12 flex-1 rounded-xl" disabled={busy || !darts.length} onClick={undo}>
          Undo dart
        </button>
        <button type="button" data-nr-key="" className="co-next h-12 flex-1 rounded-xl" disabled={busy || (!done && !darts.length)} onClick={reset}>
          Reset round
        </button>
      </div>
    </div>
  );
}

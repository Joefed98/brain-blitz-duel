/**
 * Counterweight's shared tray as the intro's saved demo was recorded on it (balanceRev 6 before the December 2026 look).
 * Drawing only: balanceShared.tsx keeps the round. It goes when a demo is recorded on today's look.
 */
import type { CSSProperties, Ref } from "react";

import { NO_SCROLL_STYLE } from "@/components/puzzles/noScroll";
import { Button } from "@/components/ui/button";
import { scalePegs } from "@/lib/duel/balance";
import { balanceGroupPar, balanceNeedsHung, balanceSharedForces, type BalanceSharedPuzzle, type Spot } from "@/lib/duel/balanceShared";
import type { BalanceScale } from "@/lib/duel/types";
import { BalanceArt, Beam, ForceBars, RoundWeight } from "./balance";

/** The beams tip this far at most, so a tilted scale stays clear of the next one. */
const MAX_TILT = 6;

/** One scale with the weights hung on it: the beam only knows its own weights, `ids` says which tray weight each is. */
function ownBeam(scale: BalanceScale, tray: readonly number[], spots: readonly Spot[], index: number) {
  const ids = tray.map((_, w) => w).filter((w) => spots[w]?.scale === index);
  return { ids, scale: { ...scale, tray: ids.map((w) => tray[w]!) }, placement: ids.map((w) => spots[w]!.peg) };
}

function heavier(f: { left: number; right: number }): string {
  return f.left === f.right ? "Level" : f.left > f.right ? "Left heavier" : "Right heavier";
}

export interface BalanceDemoViewProps {
  data: BalanceSharedPuzzle;
  g: number;
  scales: readonly BalanceScale[];
  spots: readonly Spot[];
  hangs: number;
  picked: number | null;
  finish: "win" | "loss" | null;
  note: { text: string; n: number } | null;
  secured: boolean;
  word: string;
  size: { width: number; height: number };
  root: Ref<HTMLDivElement>;
  arena: Ref<HTMLDivElement>;
  tapWeight: (w: number) => void;
  tapNotch: (scale: number, peg: number) => void;
  tapEmpty: () => void;
  tapRack: () => void;
}

export function BalanceDemoView({ data, g, scales, spots, hangs, picked, finish, note, secured, word, size, root, arena, tapWeight, tapNotch, tapEmpty, tapRack }: BalanceDemoViewProps) {
  const total = data.groups.length;
  const group = data.groups[g]!;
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

/**
 * The full-screen promotion (Stage 7 PR 3, Joe's plan of 30 Nov 2026, gallery "Promotion: full screen"): shown only for a
 * new tier (tierDisplay's tierMove "promoted"), once per match on this device, over the match result. Its picture is the
 * signed forge (24 Dec 2026, components/moments/stage/scenes/rank.tsx): short for a tier already held this season.
 * Continue closes it onto the result underneath; a tap goes to its end, and the next one closes it. The tier word comes from stage 8's tiers.ts (W3a's TIER_NAME); every figure from the server.
 */
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";

import { MomentStage } from "@/components/moments/stage/MomentStage";
import { forgeCues, useStageCues, type StageCue } from "@/components/moments/stage/cues";
import { TIER_LIGHT } from "@/components/moments/stage/engine";
import { demotionScene, divisionUpScene, forgeScene, type ForgeData, type StepData } from "@/components/moments/stage/scenes/rank";
import { Button } from "@/design/components";
import type { TierId } from "@/lib/data/ratings";
import { serverNow } from "@/lib/duel/clock";
import type { RatedPlayer } from "@/lib/rated/backend";
import { ratedSeat, tierEmblem } from "@/lib/rated/momentSeat";
import { demotionLines, divisionBar, ratingText, tierWord, type RankView, type TierMove } from "@/lib/rated/tierDisplay";

const SEEN_KEY = "duelz-tier-moment:v1";
const SEEN_KEEP = 20;

/*
 * Keyboard or not (Joe, 4 Dec 2026): Continue takes focus when the moment opens (screen readers and keyboards land
 * on it), but shows its focus ring only when the last input was a key. Opened after a tap (or with no input yet),
 * the button carries data-quiet-focus until the next key press, which brings the ring back.
 */
let lastInputKeyboard = false;
let modalityInstalled = false;
function installModality(): void {
  if (modalityInstalled || typeof window === "undefined") return;
  modalityInstalled = true;
  window.addEventListener("keydown", () => (lastInputKeyboard = true), { capture: true, passive: true });
  window.addEventListener("pointerdown", () => (lastInputKeyboard = false), { capture: true, passive: true });
}
installModality();

function seenMatches(): string[] {
  try {
    const raw = window.localStorage.getItem(SEEN_KEY);
    const list = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(list) ? list.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

/** Whether this match's promotion is still to be shown on this device (once per match). */
export function promotionDue(matchId: string): boolean {
  if (typeof window === "undefined") return false;
  return !seenMatches().includes(matchId);
}

function markShown(matchId: string): void {
  try {
    const list = [matchId, ...seenMatches().filter((m) => m !== matchId)].slice(0, SEEN_KEEP);
    window.localStorage.setItem(SEEN_KEY, JSON.stringify(list));
  } catch {
    // Storage blocked: the moment may show again on a reload, never more than that.
  }
}

/** Longest a finished moment lets Continue wait for its last frame. */
const MOMENT_MS = { full: 3_600, short: 1_600 } as const;

/**
 * The promotion for `matchId`, when `move` is a new tier and it hasn't shown on this device; nothing otherwise. Marked
 * as shown as soon as it appears, so a reload goes straight to the result.
 */
export function TierMoment({ matchId, move, rank, player, again = false }: { matchId: string; move: TierMove | null | undefined; rank: RankView; player: RatedPlayer; again?: boolean }) {
  /** When it opened; null while it isn't up. */
  const [openedAt, setOpenedAt] = useState<number | null>(null);
  const [done, setDone] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const open = openedAt !== null;

  useEffect(() => {
    if (move?.kind !== "promoted" || !promotionDue(matchId)) return;
    markShown(matchId);
    setOpenedAt(serverNow());
  }, [matchId, move?.kind]);

  useEffect(() => {
    if (!open) return;
    const target = button.current;
    let wake: (() => void) | null = null;
    if (target) {
      if (!lastInputKeyboard) {
        target.setAttribute("data-quiet-focus", "");
        wake = () => target.removeAttribute("data-quiet-focus");
        window.addEventListener("keydown", wake, { capture: true, once: true });
      }
      target.focus({ preventScroll: true });
    }
    return () => {
      if (wake) window.removeEventListener("keydown", wake, { capture: true });
    };
  }, [open]);

  const before = move?.before.tier, after = move?.after.tier;
  const seats = useRef<ForgeData | null>(null);
  if (before && after && !seats.current)
    seats.current = {
      oldEmblem: tierEmblem(before),
      newEmblem: tierEmblem(after),
      oldC: TIER_LIGHT[before]!,
      newC: TIER_LIGHT[after]!,
      tier: tierWord(after),
      line: `${move.after.label}, Joulz Rating ${ratingText(rank.rating)}`,
      before: ratedSeat(0, player, before),
      after: ratedSeat(0, player, after),
    };
  if (!open || move?.kind !== "promoted" || !seats.current) return null;
  const close = () => setOpenedAt(null);
  const length = again ? MOMENT_MS.short : MOMENT_MS.full;
  return (
    <div
      className="rt-moment"
      role="dialog"
      aria-modal="true"
      aria-label={`Promoted to ${move.after.label}`}
      data-tier-moment="promoted"
      // A tap before its end goes to its end; the next one closes it.
      onClick={() => (done ? close() : (setDone(true), setOpenedAt(serverNow() - length)))}
    >
      <ForgeStage tier={move.after.tier} startedAt={openedAt} again={again} data={seats.current} skipped={done} onEnd={() => setDone(true)} />
      <div className="rt-moment-actions" data-shown={done ? "" : undefined}>
        <Button
          ref={button}
          variant="gold"
          size={52}
          block
          onClick={(e) => {
            e.stopPropagation();
            close();
          }}
          data-tier-moment-continue
        >
          Continue
        </Button>
      </div>
    </div>
  );
}

const NO_CUES: readonly StageCue[] = [];
function ForgeStage({ tier, startedAt, again, data, skipped, onEnd }: { tier: TierId; startedAt: number; again: boolean; data: ForgeData; skipped: boolean; onEnd: () => void }) {
  const cues = useMemo(() => forgeCues(again, tier), [again, tier]);
  useStageCues(skipped ? NO_CUES : cues, startedAt);
  return <MomentStage scene={forgeScene} data={data} startedAt={startedAt} short={again} label={`Promoted. ${data.line}`} onEnd={onEnd} />;
}

/** The two small ones, at the top of the result page: up a division, or down a tier (told plainly, never "demoted"). */
export function RankStep({ move, rank, children }: { move: TierMove; rank: RankView; children?: ReactNode }) {
  const [startedAt] = useState(() => serverNow());
  const up = move.kind === "divisionUp";
  const data = useMemo<StepData>(
    () => ({
      emblem: tierEmblem(move.after.tier),
      c: TIER_LIGHT[move.after.tier]!,
      bars: move.after.division ? { III: 1, II: 2, I: 3 }[move.after.division] : 3,
      ...(up ? { title: `Up to ${move.after.label}`, line: divisionBar(rank).next } : { title: demotionLines(move, rank.rating).title, line: demotionLines(move, rank.rating).back }),
    }),
    [move, rank, up],
  );
  return (
    <div className="rt-step" data-rank-step={up ? "up" : "down"}>
      <MomentStage scene={up ? divisionUpScene : demotionScene} data={data} startedAt={startedAt} inline label={`${data.title}. ${data.line}`} />
      {children}
    </div>
  );
}

/**
 * The full-screen promotion (Stage 7 PR 3, Joe's plan of 30 Nov 2026, gallery "Promotion: full screen"): shown only for a
 * new tier (tierDisplay's tierMove "promoted"), once per match on this device, over the match result. StageBackdrop's
 * spotlight behind; the emblem settles up into place, one slow light crosses it, the words fade in. No bounce, no
 * sparks. Reduced motion and Battery saver draw the finished frame. Continue, or a tap anywhere, closes it onto the
 * result underneath. The tier word comes from stage 8's tiers.ts (W3a's TIER_NAME); every figure from the server.
 */
import { useEffect, useRef, useState } from "react";

import { Button, StageBackdrop } from "@/design/components";
import { useBatterySaver } from "@/lib/battery";
import { soundCue } from "@/lib/fx/soundCues";
import { useReducedMotion } from "@/lib/motion";
import { divisionBar, ratingText, tierWord, type RankView, type TierMove } from "@/lib/rated/tierDisplay";

import { RankEmblem } from "./RatedParts";

const SEEN_KEY = "duelz-tier-moment:v1";
const SEEN_KEEP = 20;
/** When the light crosses the emblem (after the emblem has settled), for its sound. */
export const PROMOTE_SWEEP_MS = 700;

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

/**
 * The promotion for `matchId`, when `move` is a new tier and it hasn't shown on this device; nothing otherwise. Marked
 * as shown as soon as it appears, so a reload goes straight to the result.
 */
export function TierMoment({ matchId, move, rank }: { matchId: string; move: TierMove | null | undefined; rank: RankView }) {
  const [open, setOpen] = useState(false);
  const reduced = useReducedMotion();
  const saver = useBatterySaver();
  const still = reduced || saver;
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (move?.kind !== "promoted" || !promotionDue(matchId)) return;
    markShown(matchId);
    setOpen(true);
  }, [matchId, move?.kind]);

  useEffect(() => {
    if (!open) return;
    button.current?.focus();
    soundCue("rated.promote");
    if (still) return;
    const t = window.setTimeout(() => soundCue("rated.promoteSweep"), PROMOTE_SWEEP_MS);
    return () => window.clearTimeout(t);
  }, [open, still]);

  if (!open || move?.kind !== "promoted") return null;
  const close = () => setOpen(false);
  const next = divisionBar(rank).next;
  return (
    <div
      className="rt-moment"
      role="dialog"
      aria-modal="true"
      aria-label={`Promoted to ${move.after.label}`}
      data-tier-moment="promoted"
      data-still={still ? "" : undefined}
      onClick={close}
    >
      <StageBackdrop mode="spotlight" warmth={0.6} rated />
      <div className="rt-moment-body">
        <p className="rt-moment-kicker rt-moment-fade">Promoted</p>
        <div className="rt-moment-emblem rt-moment-settle" data-tier={move.after.tier}>
          <RankEmblem rank={rank} size={176} />
          <span className="rt-moment-sweep" aria-hidden="true">
            <RankEmblem rank={rank} size={176} />
          </span>
        </div>
        <h1 className="jz-display rt-moment-title rt-moment-settle" data-moment-tier>
          {tierWord(move.after.tier)}
        </h1>
        <p className="rt-moment-sub rt-moment-fade" data-one-line>
          {move.after.label}, Joulz Rating {ratingText(rank.rating)}
        </p>
        <p className="rt-moment-next rt-moment-fade" data-one-line>
          {next}
        </p>
      </div>
      <div className="rt-moment-actions rt-moment-fade">
        <Button ref={button} variant="gold" size={58} block onClick={close} data-tier-moment-continue>
          Continue
        </Button>
      </div>
    </div>
  );
}

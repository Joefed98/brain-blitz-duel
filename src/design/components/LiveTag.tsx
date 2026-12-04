/**
 * The LIVE (red) / NEXT (cyan) tag (DESIGN.md section 5), on the small angled cut. Capitals come from
 * CSS (hard rule 6), so the text is written "Live" / "Next". REPLAY (stage 4 PR 4.6) is the instant replay's tone, in
 * the cyan of live (DESIGN.md: cyan is the one cool accent, for live).
 */
const TAG_TEXT = { live: "Live", next: "Next", replay: "Replay" } as const;

export function LiveTag({ kind = "live", className }: { kind?: "live" | "next" | "replay"; className?: string }) {
  return (
    <span data-jz="live-tag" data-kind={kind} className={`jz-live${className ? ` ${className}` : ""}`}>
      {TAG_TEXT[kind]}
    </span>
  );
}

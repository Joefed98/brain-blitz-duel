/** The stones a player still has to throw, under their name: lit ones left, grey ones gone, and the one that is the end's last on white. */
export function Stones({ left, of, last, side }: { left: number; of: number; last: boolean; side: "me" | "them" }) {
  const ink = side === "me" ? "var(--jz-live-you)" : "var(--jz-live-them)";
  return (
    <span className="ccl-stones" role="img" aria-label={`${left} of ${of} stones left${last ? ", with the last stone of the end" : ""}`}>
      {Array.from({ length: of }, (_, i) => {
        const on = i < left;
        const white = last && i === 0;
        return (
          <svg key={i} viewBox="0 0 19 15" data-on={on ? "" : undefined} data-last={white ? "" : undefined} aria-hidden="true">
            <ellipse cx="9.5" cy="9.6" rx={white ? 9.2 : 8} ry={white ? 5.4 : 4.7} fill={white ? "var(--jz-white)" : "var(--ccl-rim)"} />
            <ellipse cx="9.5" cy="9.2" rx="7.6" ry="4" fill={on ? "var(--ccl-granite)" : "var(--ccl-gone)"} />
            <ellipse cx="9.5" cy="8" rx="5.4" ry="2.5" fill={on ? ink : "var(--ccl-gone-top)"} />
            <path d="M6.2 7.4V4.4q0-1.6 1.8-1.6h4.6" fill="none" stroke={on ? ink : "var(--ccl-gone-top)"} strokeWidth="2.6" strokeLinecap="round" />
          </svg>
        );
      })}
    </span>
  );
}

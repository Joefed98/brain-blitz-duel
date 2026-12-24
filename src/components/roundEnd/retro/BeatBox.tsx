/**
 * Tempo's performance box (signed December 2026: docs/design/signed-dec-2026/beat/box): a DJ's deck. The platter carries
 * the score inside its ring of four colours, two level meters carry the parts, and the drawer under them slides out with
 * the result and the button. Every figure comes from `usePerformanceBox()`.
 */
import { usePerformanceBox } from "../performanceBox";
import { BEAT_BOX_INK } from "./boxInk.data";
import { boxCount, useBoxOpen } from "./boxKit";

const { CYAN, PINK, GOLD, GREEN, INK, EDGE, OFF, WHITE, SCREEN, RIM, NIGHT, LAMP, PLATE_EDGE, PLATE_RIM, HUB, GROOVE, GROOVE_DIM, SHADOW } = BEAT_BOX_INK;
const RING = [CYAN, PINK, GOLD, GREEN] as const;
const ROWS = 11;

const cut = (x: number, y: number, w: number, h: number, c: number) =>
  `M${x + c} ${y}H${x + w - c}L${x + w} ${y + c}V${y + h - c}L${x + w - c} ${y + h}H${x + c}L${x} ${y + h - c}V${y + c}Z`;

/** A quarter of the ring from `from` quarters round (clockwise from the right), `share` of it lit. */
function arc(from: number, share: number, r: number, cx: number, cy: number): string {
  const a = (from * Math.PI) / 2;
  const b = a + (Math.PI / 2) * share;
  const at = (t: number) => `${(cx + Math.cos(t) * r).toFixed(2)} ${(cy + Math.sin(t) * r).toFixed(2)}`;
  return `M${at(a)}A${r} ${r} 0 0 1 ${at(b)}`;
}

export function BeatBox() {
  const box = usePerformanceBox();
  const open = useBoxOpen(box);
  const count = boxCount(box);
  const waiting = box.score.value === null;
  // The line's first row is the readout ("200 perfect   0 misses"), the rest the drawer's words (lines.ts); one row has no readout.
  const [readout, said] = box.line.includes("\n") ? (box.line.split("\n") as [string, string]) : [null, box.line];
  const slide = box.still ? "none" : "transform 320ms cubic-bezier(0.2, 0.9, 0.3, 1)";
  return (
    <div className="relative select-none" style={{ width: 322, height: 286, filter: `drop-shadow(0 8px 14px ${SHADOW})` }}>
      {/* The drawer: behind the deck until the count is done. */}
      <div className="absolute" style={{ left: 9, top: 187, width: 322 - 9, height: 99, transform: open ? "none" : "translate(36px, -52px) scaleX(0.83)", transition: slide }}>
        <svg className="absolute inset-0" width={313} height={99} viewBox="0 0 313 99" aria-hidden="true">
          <rect x="18" y="0" width="276" height="36" fill={SCREEN} />
          {(readout === null || !open) && Array.from({ length: 23 }, (_, i) => (
            <rect key={i} x={30 + i * 11} y={14} width="7" height="7" fill={GREEN} opacity={i / 23 < count ? 0.95 : 0.16} />
          ))}
          <path d={cut(0.75, 34, 311, 64, 8)} fill={INK} stroke={RIM} strokeWidth="1.5" />
        </svg>
        {readout !== null && open ? (
          <p className="absolute whitespace-pre text-center" style={{ left: 18, top: 8, width: 276, color: GREEN, fontSize: 14, lineHeight: "20px", fontWeight: 700, letterSpacing: "0.05em", textTransform: "uppercase", fontStretch: "88%", fontVariantNumeric: "tabular-nums" }}>
            {readout}
          </p>
        ) : null}
        <div className="absolute flex items-center justify-between gap-2" style={{ left: 16, right: 10, top: 43, height: 46, opacity: open ? 1 : 0, transition: box.still ? "none" : "opacity 90ms" }} inert={!open}>
          <p className="min-w-0 flex-1 text-center" style={{ color: WHITE, fontSize: said.length > 20 ? 12 : 14, lineHeight: "16px", fontWeight: 700, letterSpacing: "0.02em", textTransform: "uppercase", fontStretch: "88%" }}>
            {said}
          </p>
          <button
            type="button"
            onClick={box.button.onPress}
            className="flex shrink-0 items-center justify-center gap-2"
            style={{ width: 120, height: 46, background: CYAN, color: NIGHT, clipPath: "polygon(5px 0, calc(100% - 5px) 0, 100% 5px, 100% calc(100% - 5px), calc(100% - 5px) 100%, 5px 100%, 0 calc(100% - 5px), 0 5px)", fontSize: 14, fontWeight: 800, textTransform: "uppercase" }}
          >
            <svg width="11" height="16" viewBox="0 0 11 16" aria-hidden="true"><path d="M0 0L11 8L0 16Z" fill={NIGHT} /></svg>
            {box.button.label}
          </button>
        </div>
      </div>

      {/* The deck, drawn over the drawer: it lets a press through to the button. */}
      <svg className="pointer-events-none absolute inset-0" width={322} height={286} viewBox="0 0 322 286" aria-hidden="true">
        <path d="M44 30H140V188H40V150" fill={INK} stroke={EDGE} strokeWidth="2" />
        {[CYAN, PINK, GOLD, GREEN].map((ink, i) => (
          <g key={ink}>
            <rect x={157 + i * 40} y="0" width="32" height="24" fill={LAMP} />
            <rect x={157 + i * 40} y="3" width="32" height="6" fill={ink} opacity="0.9" />
            <rect x={157 + i * 40} y="12" width="32" height="7" fill={ink} opacity="0.8" />
          </g>
        ))}
        <path d={cut(128, 23, 193, 163, 12)} fill={INK} stroke={EDGE} strokeWidth="2" />
        {box.parts.slice(0, 2).map((part, p) => {
          const lit = part.shown !== null && part.max ? Math.round((part.shown / part.max) * ROWS) : 0;
          return Array.from({ length: ROWS }, (_, i) => {
            const row = ROWS - 1 - i;
            return <rect key={`${p}-${i}`} x={158 + p * 80} y={40 + i * 7} width="60" height="5" fill={row < lit ? (row >= ROWS - 2 ? GOLD : p ? PINK : CYAN) : OFF} />;
          });
        })}
        <circle cx="77" cy="103" r="74" fill={INK} stroke={PLATE_EDGE} strokeWidth="5" />
        <circle cx="77" cy="103" r="75.5" fill="none" stroke={PLATE_RIM} strokeWidth="2" />
        <circle cx="77" cy="103" r="67" fill="none" stroke={OFF} strokeWidth="5" />
        {RING.map((ink, i) => {
          const share = Math.max(0, Math.min(1, (waiting ? 0 : Math.max(0.12, count)) * 4 - i));
          return share > 0 ? <path key={ink} d={arc(i, share, 67, 77, 103)} fill="none" stroke={ink} strokeWidth="5" /> : null;
        })}
        <circle cx="77" cy="103" r="57.5" fill={HUB} stroke={GROOVE} strokeWidth="7" />
        <path d={arc(0.2, 1.7, 57.5, 77, 103)} fill="none" stroke={GROOVE_DIM} strokeWidth="7" />
      </svg>
      <p
        className="absolute text-center"
        style={{ left: 22, top: 103 - 30, width: 110, height: 60, lineHeight: "60px", color: WHITE, fontWeight: 800, fontStretch: "75%", fontVariantNumeric: "tabular-nums", fontSize: waiting ? 19 : 54, letterSpacing: waiting ? 0 : "-0.02em" }}
      >
        {waiting ? box.score.text : box.score.text.padStart(3, "0")}
      </p>
      {box.parts.slice(0, 2).map((part, p) => (
        <div key={part.name} className="absolute text-center" style={{ left: 148 + p * 80, top: 119, width: 80 }}>
          <p style={{ color: p ? PINK : CYAN, fontSize: 24, lineHeight: "24px", fontWeight: 800, fontStretch: "88%", fontVariantNumeric: "tabular-nums", minHeight: 24 }}>{part.shown ?? ""}</p>
          <p style={{ color: WHITE, fontSize: 13, lineHeight: "14px", fontWeight: 800, textTransform: "uppercase", paddingInline: 4 }}>{part.name}</p>
        </div>
      ))}
    </div>
  );
}

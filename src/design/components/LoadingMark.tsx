import { LOGO_BOX, LOGO_PATHS } from "@/components/brand/logoGeometry";

/**
 * The one loading mark (the front door, signed by Joe, Dec 2026; DESIGN.md section 5): on a small black disc the slim bolt
 * fills with gold from its foot while a cyan arc turns round it once every 800 ms. Shown wherever the app itself is
 * working or loading; a wait for another PLAYER keeps the stepping dots (components/duel/Dots.tsx: such a wait can last
 * a minute and must draw almost nothing). The disc is black in both themes, so the same mark reads on a dark page, a
 * light one and a gold button. Transforms only; under Reduce motion the arc holds still and the bolt fills in four steps.
 *
 * `size` is the disc in px: 32 as signed, 24 on a line of text, 20 inside a field. Decorative unless given a `label`
 * (a button showing nothing but the mark).
 */
export function LoadingMark({ size = 32, label, className }: { size?: 20 | 24 | 32; label?: string; className?: string }) {
  return (
    <span className={`jz-load${className ? ` ${className}` : ""}`} data-size={size} data-jz="loading" data-skin-off="" {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}>
      <svg className="jz-load-art" viewBox="0 0 32 32" focusable="false">
        <circle className="jz-load-track" cx="16" cy="16" r="13.4" />
        <path className="jz-load-empty" d={LOGO_PATHS.bolt} transform={BOLT_AT} />
      </svg>
      <span className="jz-load-bolt">
        <i />
      </span>
      <svg className="jz-load-art jz-load-arc" viewBox="0 0 32 32" focusable="false">
        <circle cx="16" cy="16" r="13.4" pathLength="360" strokeDasharray="128 232" />
      </svg>
    </span>
  );
}

/** The mark's 26 × 34 box in the disc: the bolt itself 19 of the disc's 32 px tall, centred (components.css cuts the gold to it). */
const K = 19 / 33;
const BOLT_AT = `translate(${16 - (LOGO_BOX.w / 2 + 1) * K} ${16 - (LOGO_BOX.h / 2) * K}) scale(${K})`;

/** The mark with what is loading beside it ("Loading scores"). */
export function LoadingLine({ label, size = 32, className }: { label: string; size?: 24 | 32; className?: string }) {
  return (
    <p className={`jz-load-line${className ? ` ${className}` : ""}`} data-loading-line="">
      <LoadingMark size={size} />
      <span>{label}</span>
    </p>
  );
}

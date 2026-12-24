/**
 * Bonk's rule banner in the signed fairground look: "Now" with the hat to hit, "Next" with the hat that follows and the
 * seconds until it does. Once no switch is left (and at the round's end) "Now" has the whole width.
 */
import { FairArt } from "./FairArt";

/** The switch ahead: whole seconds left, and how full the ring is: the last three seconds run it down (0 to 1, in 48ths). */
export interface FairNext {
  seconds: number;
  left: number;
}
const RING = 2 * Math.PI * 21;

export function FairBanner({ red, flash, next, glow }: { red: boolean; flash: boolean; next: FairNext | null; glow: "win" | null }) {
  const now = red ? "red" : "gold", then = red ? "gold" : "red";
  return (
    <div data-bonk-banner="fair" data-bonk-rule={now} data-slam={flash ? "" : undefined} data-glow={glow ?? undefined} className="bonk-fair-banner">
      <div className={`bonk-fair-now is-${now}`} role="status" aria-label={`Now ${now} hats`}>
        <span aria-hidden="true">Now</span>
        <FairArt figure={now} />
      </div>
      {next ? (
        <div data-bonk-next={then} className={`bonk-fair-next is-${then}`} aria-label={`Next ${then} hats in ${next.seconds} seconds`} role="img">
          <span>Next</span>
          <FairArt figure={then} />
          <span className="bonk-fair-ring">
            <svg viewBox="0 0 46 46" aria-hidden="true">
              <circle cx="23" cy="23" r="21" />
              <circle cx="23" cy="23" r="21" strokeDasharray={`${next.left * RING} ${RING}`} transform="rotate(-90 23 23)" />
            </svg>
            <b>{next.seconds}s</b>
          </span>
        </div>
      ) : null}
    </div>
  );
}

/**
 * Compete's Tournaments section (stage 10 PR 10.4; the gallery's Compete band): the strip of live and coming events
 * for a player tournaments are open to, and the calm "open soon" card for everyone else (Joe's question 22). The
 * rules (order, UK times, what is left out) are src/lib/compete/strip.ts; this only draws them. No gold here: the
 * standing panel's button is the page's one gold action.
 */
import { Icon, LiveTag } from "@/design/components";
import { Trophy } from "@/design/art";
import { CALM_BODY, CALM_TITLE, stripItems } from "@/lib/compete/strip";
import type { TournamentHub } from "@/lib/tournaments/types";

/** The sideways row of event cards; a tap opens the event's page. Nothing when there is no live or coming event. */
export function TournamentsStrip({ hub, onOpen }: { hub: TournamentHub; onOpen: (eventId: string) => void }) {
  const items = stripItems(hub);
  if (items.length === 0) return null;
  return (
    <section aria-label="Live and coming" className="cp-strip-wrap">
      <ul className="cp-strip" data-scroll-x data-compete-strip>
        {items.map((item) => (
          <li key={item.id}>
            <button
              type="button"
              className={`cp-strip-card press${item.live ? " is-live" : ""}`}
              onClick={() => onOpen(item.id)}
              data-compete-strip-item={item.id}
              data-live={item.live ? "" : undefined}
            >
              {item.live ? (
                <span className="cp-strip-tag">
                  <LiveTag />
                </span>
              ) : (
                <span className="cp-strip-when">{item.when}</span>
              )}
              <span className="cp-strip-title" data-wrap-ok>
                {item.title}
              </span>
              <span className="cp-strip-sub" data-wrap-ok>
                {item.live ? item.ends : item.sub}
              </span>
              {item.live ? (
                <span className="cp-strip-sub" data-wrap-ok>
                  {item.sub}
                </span>
              ) : null}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** "All n" beside the section's heading: shows (or hides) the week's schedule under the strip. */
export function ScheduleToggle({ count, open, onToggle }: { count: number; open: boolean; onToggle: () => void }) {
  if (count === 0) return null;
  return (
    <button type="button" className="cp-all press" aria-expanded={open} onClick={onToggle} data-compete-schedule-toggle>
      {open ? "Hide" : `All ${count}`}
      <Icon name={open ? "chevron-down" : "chevron-right"} size={18} className="cp-all-icon" />
      <span className="sr-only"> of this week’s tournaments</span>
    </button>
  );
}

/** While tournaments aren't open to the player: one calm card naming the three (any scheduled public game follows). */
export function TournamentsCalm() {
  return (
    <div className="cp-calm jz-panel" data-compete-calm>
      <span className="cp-calm-art" aria-hidden="true">
        <Trophy kind="gold" size={44} label="" />
      </span>
      <div className="cp-calm-text">
        <h3 className="cp-calm-title">{CALM_TITLE}</h3>
        <p className="cp-calm-body">{CALM_BODY}</p>
      </div>
    </div>
  );
}

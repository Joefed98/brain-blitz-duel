/**
 * Compete's Tournaments section (stage 10 PR 10.4; the gallery's Compete band): the rows of live and coming events
 * for a player tournaments are open to, and the calm "open soon" card for everyone else (Joe's question 22). The
 * rules (order, UK times, what is left out) are src/lib/compete/strip.ts; this only draws them. No gold here: the
 * standing panel's button is the page's one gold action.
 */
import { Icon } from "@/design/components";
import { Trophy } from "@/design/art";
import { CALM_BODY, CALM_TITLE, stripItems, stripRowLine } from "@/lib/compete/strip";
import type { TournamentHub } from "@/lib/tournaments/types";

/** How many events Compete lists before the Schedule row. */
const ROWS_SHOWN = 3;

/**
 * The live and coming events as rows (Joe, 24 Dec 2026: the platform Final), then the Schedule row that opens the week
 * below; a tap on an event opens its page. Nothing when there is no live or coming event.
 */
export function TournamentsStrip({ hub, onOpen, onSchedule, scheduleOpen = false }: { hub: TournamentHub; onOpen: (eventId: string) => void; onSchedule?: (() => void) | undefined; scheduleOpen?: boolean }) {
  const items = stripItems(hub).slice(0, ROWS_SHOWN);
  if (items.length === 0) return null;
  return (
    <section aria-label="Live and coming">
      <ul className="cp-rows jz-panel" data-compete-strip>
        {items.map((item) => (
          <li key={item.id}>
            <button type="button" className="cp-row press" onClick={() => onOpen(item.id)} data-compete-strip-item={item.id} data-live={item.live ? "" : undefined}>
              <span className="cp-row-icon">
                <Icon name={item.live ? "tournaments" : "timer"} size={24} />
              </span>
              <span className="cp-row-text">
                <span className="cp-row-title" data-wrap-ok>
                  {item.title}
                </span>
                <span className="cp-row-sub" data-wrap-ok>
                  {stripRowLine(item)}
                </span>
              </span>
              {item.live ? <span className="cp-row-live">Live</span> : <span className="cp-row-when">{item.when}</span>}
            </button>
          </li>
        ))}
        {onSchedule ? (
          <li>
            <button type="button" className="cp-row press" onClick={onSchedule} aria-expanded={scheduleOpen} data-compete-schedule-row>
              <span className="cp-row-icon">
                <Icon name="calendar" size={24} />
              </span>
              <span className="cp-row-text">
                <span className="cp-row-title">Schedule</span>
                <span className="cp-row-sub">{scheduleOpen ? "Hide the full week" : "See the full week"}</span>
              </span>
              <Icon name={scheduleOpen ? "chevron-down" : "chevron-right"} size={20} />
            </button>
          </li>
        ) : null}
      </ul>
    </section>
  );
}

/** "All n" beside the section's heading: shows (or hides) the week's schedule under the rows. */
export function ScheduleToggle({ count, open, onToggle }: { count: number; open: boolean; onToggle: () => void }) {
  if (count === 0) return null;
  return (
    <button type="button" className="jz-more-link press" aria-expanded={open} onClick={onToggle} data-compete-schedule-toggle>
      <span>{open ? "Hide" : `All ${count}`}</span>
      <Icon name={open ? "chevron-down" : "chevron-right"} size={18} />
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

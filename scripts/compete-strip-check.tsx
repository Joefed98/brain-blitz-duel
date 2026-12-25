/**
 * compete-strip-check (stage 10 PR 10.4, 4 Dec 2026; docs/stage10-tab-pages/README.md): Compete's Tournaments section
 * and the tier's wash. Pure (and server-rendered markup), no browser.
 *
 *   1. The strip's items (src/lib/compete/strip.ts): live first (the soonest to end first), then the rest soonest first;
 *      finished and called-off events left out; the Category Cup and the Championship only while their switches are
 *      on; at most STRIP_MAX; each card's UK time ("8:00 pm", "All day", "Tomorrow", a weekday) and line, across the
 *      clock change; the schedule's count for "All n".
 *   2. With and without tournaments: the hub (with its strip) for an open player once it answers, the public games
 *      while it loads, the calm card for everyone else; the calm card names those that run (the
 *      Category Cup only while its switch is on).
 *   3. The wash: a placed player's tier (Top 500 as Lightning), none in placement or without ranked play.
 *   4. The markup: the strip's cards as buttons in a sideways row (live ones tagged), the calm card's words, the
 *      schedule toggle's count and state, the hub drawing the strip in place of its live cards and the schedule only
 *      when open, and unchanged without a strip; the calm standing's place line.
 *
 *   bun scripts/compete-strip-check.tsx
 */
import { renderToStaticMarkup } from "react-dom/server";

import { FIXED_NOW } from "./fixed-clock";
import { TOURNAMENT_KINDS_ON } from "../src/config/tournamentConfig";
import { entryOptionsFor, prizeLines, scheduledEvent } from "../src/lib/tournaments/rules";
import type { TournamentEventView, TournamentHub } from "../src/lib/tournaments/types";
import {
  CALM_BODY,
  CALM_TITLE,
  calmBody,
  STRIP_MAX,
  dayWord,
  scheduleCount,
  stripEvents,
  stripItem,
  stripItems,
  stripKindShown,
  tournamentsSection,
  washTier,
} from "../src/lib/compete/strip";
import { ScheduleToggle, TournamentsCalm, TournamentsStrip } from "../src/components/compete/TournamentsStrip";
import { bestDailyPlaceLine, calmStandingLine } from "../src/components/compete/StandingPanel";
import { TournamentHubSections } from "../src/components/tournaments/TournamentHub";

let passes = 0;
const failures: string[] = [];
function check(ok: boolean, label: string): void {
  if (ok) passes++;
  else {
    failures.push(label);
    console.log(`FAIL ${label}`);
  }
}

const MIN = 60_000;
const DAY = 86_400_000;
/** An event as the hub sends it, from the schedule's own id (W4b's rules). */
function view(id: string, patch: Partial<TournamentEventView> = {}): TournamentEventView {
  const ev = scheduledEvent(id);
  if (!ev) throw new Error(`no scheduled event ${id}`);
  return {
    id,
    kind: ev.kind,
    title: ev.title,
    pick: ev.pick,
    pickLabel: ev.pick === "mixed" ? "Mixed" : ev.pick,
    startsAt: ev.startsAt,
    endsAt: ev.endsAt,
    entryOpensAt: ev.entryOpensAt,
    entryClosesAt: ev.entryClosesAt,
    status: "scheduled",
    entrants: 0,
    entryOpen: true,
    entryOptions: entryOptionsFor(ev.kind).map((entry) => ({ entry, coins: entry === "coins" ? 50 : 0, affordable: true, held: null })),
    prizes: prizeLines(ev.kind),
    mine: null,
    reminded: false,
    rulesDraft: true,
    cancelledNext: null,
    cancelReason: null,
    rounds: ev.kind === "score_attack" ? 5 : null,
    underReview: false,
    ...patch,
  };
}
function hub(live: TournamentEventView[], week: TournamentEventView[], now = FIXED_NOW): TournamentHub {
  return { open: true, account: true, now, live, next: week.find((e) => e.status === "scheduled") ?? null, week, entries: [], trophies: [] } as TournamentHub;
}

// Mon 26 Oct 2026, 3:00 pm UK (GMT, the day after the clocks went back).
const ARENA_LIVE = view("arena:2026-10-26:1300", { status: "live", entrants: 124, endsAt: FIXED_NOW + 18 * MIN });
const SCORE_ATTACK = view("score_attack:2026-10-26", { status: "live", entrants: 418 });
const ARENA_EVENING = view("arena:2026-10-26:2000", { entrants: 37 });
const ARENA_TOMORROW = view("arena:2026-10-27:1300", { entrants: 6 });
const ARENA_CALLED_OFF = view("arena:2026-10-27:2000", { status: "cancelled" });
const ARENA_FRIDAY = view("arena:2026-10-30:2000");
const ARENA_DONE = view("arena:2026-10-26:1300", { status: "finished" });

/* ------------------------------------------------------------------ 1. the items */
{
  const h = hub([SCORE_ATTACK, ARENA_LIVE], [SCORE_ATTACK, ARENA_LIVE, ARENA_FRIDAY, ARENA_TOMORROW, ARENA_EVENING, ARENA_CALLED_OFF]);
  const ids = stripEvents(h).map((e) => e.id);
  check(
    JSON.stringify(ids) === JSON.stringify([ARENA_LIVE.id, SCORE_ATTACK.id, ARENA_EVENING.id, ARENA_TOMORROW.id, ARENA_FRIDAY.id]),
    `live first (the soonest to end first), then soonest first, the called-off one left out (${ids.join(", ")})`,
  );
  check(new Set(ids).size === ids.length, "an event in both the live list and the week shows once");
  const items = stripItems(h);
  const byId = new Map(items.map((i) => [i.id, i]));
  const live = byId.get(ARENA_LIVE.id)!;
  check(live.live && live.when === null && live.ends === "Ends 3:18 pm" && live.sub === "Mixed, free", `a live card: no time line, "Ends 3:18 pm", its pick and entry (${JSON.stringify(live)})`);
  const sa = byId.get(SCORE_ATTACK.id)!;
  check(sa.live && sa.sub.endsWith("50 coins") && sa.ends === "Ends at midnight", `a live Score Attack: its coin entry, "Ends at midnight" (${sa.sub} | ${sa.ends})`);
  const evening = byId.get(ARENA_EVENING.id)!;
  check(!evening.live && evening.when === "8:00 pm" && evening.sub === "Mixed, free", `tonight's Arena: "8:00 pm" in UK time (${JSON.stringify(evening)})`);
  const tomorrow = byId.get(ARENA_TOMORROW.id)!;
  check(tomorrow.when === "Tomorrow" && tomorrow.sub === "1:00 pm, Mixed, free", `tomorrow's: "Tomorrow", its time leading the line (${JSON.stringify(tomorrow)})`);
  const friday = byId.get(ARENA_FRIDAY.id)!;
  check(friday.when === "Friday" && friday.sub.startsWith("8:00 pm, "), `a later day: the weekday in full (${JSON.stringify(friday)})`);
  const comingSa = stripItem(view("score_attack:2026-10-27"), FIXED_NOW);
  check(comingSa.when === "Tomorrow" && !/pm/.test(comingSa.sub), `a coming Score Attack: all day, no time (${JSON.stringify(comingSa)})`);
  const todaySa = stripItem({ ...SCORE_ATTACK, status: "scheduled" }, FIXED_NOW);
  check(todaySa.when === "All day", `today's Score Attack not yet live reads "All day" (${todaySa.when})`);
  check(stripEvents(hub([], [ARENA_DONE, ARENA_CALLED_OFF])).length === 0, "finished and called-off events never show");
  check(stripItems(hub([], [])).length === 0, "an empty week: no cards");
  // Across the clock change: Sat 24 Oct 2026 was still BST.
  const bst = stripItem(view("arena:2026-10-24:2000"), Date.UTC(2026, 9, 24, 10));
  check(bst.when === "8:00 pm", `UK times through BST (${bst.when})`);
  check(dayWord(FIXED_NOW + 2 * DAY, FIXED_NOW) === "Wednesday" && dayWord(FIXED_NOW, FIXED_NOW) === "Today" && dayWord(FIXED_NOW + DAY, FIXED_NOW) === "Tomorrow", "day words: Today, Tomorrow, then the weekday");
  // At most STRIP_MAX.
  const many = Array.from({ length: 6 }, (_, d) => [view(`arena:2026-10-${27 + d}:1300`), view(`arena:2026-10-${27 + d}:2000`)]).flat();
  check(stripEvents(hub([], many)).length === STRIP_MAX && STRIP_MAX === 6, `at most ${STRIP_MAX} cards`);
  check(scheduleCount(hub([], many)) === many.length && scheduleCount(hub([], [ARENA_CALLED_OFF])) === 1, "All n counts the week's shown rows, called-off ones included");
  // The big events only while their switches are on.
  const cup = view("arena:2026-10-31:2000", { id: "category_cup:2026-10-31:1900", kind: "category_cup", title: "Category Cup" });
  const cupShown = stripEvents(hub([], [cup])).length === 1;
  check(cupShown === Boolean(TOURNAMENT_KINDS_ON.category_cup) && stripKindShown("category_cup") === Boolean(TOURNAMENT_KINDS_ON.category_cup), `the Category Cup shows only while its switch is on (on: ${TOURNAMENT_KINDS_ON.category_cup})`);
  check(stripKindShown("arena") && stripKindShown("score_attack"), "the Arena and Score Attack always show");
}

/* ------------------------------------------------------------------ 2. with and without tournaments */
{
  check(tournamentsSection(true, true) === "hub", "tournaments open and answered: the hub with its strip");
  check(tournamentsSection(true, false) === "public", "tournaments open, the hub loading: the public games alone");
  check(tournamentsSection(false, false) === "calm" && tournamentsSection(false, true) === "calm", "tournaments not open: the calm card");
  check(CALM_TITLE === "Tournaments open soon", `the calm card's title (${CALM_TITLE})`);
  check(/The Arena/.test(CALM_BODY) && /Score Attack/.test(CALM_BODY) && /public game/.test(CALM_BODY), "the calm card names the Arena, Score Attack and the public games");
  // Joe, 25 Dec 2026: the Category Cup is named while its switch is on and absent while it is off.
  check(/Category Cup/.test(CALM_BODY) === Boolean(TOURNAMENT_KINDS_ON.category_cup), `the calm card names the Category Cup only while its switch is on (on: ${TOURNAMENT_KINDS_ON.category_cup})`);
  check(/Category Cup/.test(calmBody(true)) && !/Category Cup/.test(calmBody(false)), "switched on, the calm card names the Category Cup; switched off, it does not");
  check([true, false].every((on) => /The Arena/.test(calmBody(on)) && /Score Attack/.test(calmBody(on)) && /public game/.test(calmBody(on))), "the Arena, Score Attack and the public games are named either way");
}

/* ------------------------------------------------------------------ 3. the wash */
{
  const placed = (tier: string) => ({ state: "placed" as const, rank: { tier } });
  check(washTier(placed("volt")) === "volt" && washTier(placed("storm")) === "storm" && washTier(placed("spark")) === "spark", "a placed player's tier washes the page");
  check(washTier(placed("top500")) === "lightning", "Top 500 wears Lightning's wash");
  check(washTier({ state: "placement" }) === null, "placement: no wash");
  check(washTier(null) === null && washTier(undefined) === null, "ranked play not open: no wash");
  check(washTier(placed("nonsense")) === null, "an unknown tier: no wash");
}

/* ------------------------------------------------------------------ 4. the markup */
{
  const h = hub([ARENA_LIVE, SCORE_ATTACK], [ARENA_LIVE, SCORE_ATTACK, ARENA_EVENING, ARENA_TOMORROW, ARENA_CALLED_OFF]);
  const strip = renderToStaticMarkup(<TournamentsStrip hub={h} onOpen={() => undefined} />);
  check(!/data-scroll-x/.test(strip) && (strip.match(/<button/g) ?? []).length === 3, "the strip: the next three as row buttons, none off the side (the rest are in the schedule)");
  check((strip.match(/data-live=""/g) ?? []).length === 2, "both live events tagged live");
  check(!/…|\.\.\./.test(strip), "no ellipsis in the strip's words");
  check(renderToStaticMarkup(<TournamentsStrip hub={hub([], [ARENA_CALLED_OFF])} onOpen={() => undefined} />) === "", "nothing to show: no strip at all");
  const calm = renderToStaticMarkup(<TournamentsCalm />);
  check(calm.includes(CALM_TITLE) && /data-compete-calm/.test(calm) && !/data-public-/.test(calm), "the calm card: its words, never a public-games mark");
  const closed = renderToStaticMarkup(<ScheduleToggle count={5} open={false} onToggle={() => undefined} />);
  const opened = renderToStaticMarkup(<ScheduleToggle count={5} open onToggle={() => undefined} />);
  check(/All 5/.test(closed) && /aria-expanded="false"/.test(closed) && /Hide/.test(opened) && /aria-expanded="true"/.test(opened), "All n: its count, then Hide, with aria-expanded");
  check(renderToStaticMarkup(<ScheduleToggle count={0} open={false} onToggle={() => undefined} />) === "", "no schedule: no All");
  const noop = () => undefined;
  const plain = renderToStaticMarkup(<TournamentHubSections hub={h} onOpen={noop} onRemind={noop} />);
  check((plain.match(/data-tournament-live=/g) ?? []).length === 2 && (plain.match(/data-tournament-row=/g) ?? []).length === 5, "without a strip the hub is as before: live cards and every row");
  const withStrip = renderToStaticMarkup(<TournamentHubSections hub={h} onOpen={noop} onRemind={noop} strip={<TournamentsStrip hub={h} onOpen={noop} />} scheduleOpen={false} />);
  check(/data-compete-strip/.test(withStrip) && !/data-tournament-live=/.test(withStrip) && !/data-tournament-row=/.test(withStrip), "with the strip: the strip in place of the live cards, the schedule hidden");
  const open = renderToStaticMarkup(<TournamentHubSections hub={h} onOpen={noop} onRemind={noop} strip={<TournamentsStrip hub={h} onOpen={noop} />} scheduleOpen />);
  check((open.match(/data-tournament-row=/g) ?? []).length === 5 && /data-tournament-schedule/.test(open), "All pressed: the week's rows under the strip");
  check(/data-tournament-view="results"/.test(withStrip), "the Your results view stays");
  check(bestDailyPlaceLine(412, 87) === "87th" && bestDailyPlaceLine(null, 3) === "3rd" && bestDailyPlaceLine(null, undefined) === null, "the calm standing: the better of today's two Daily places");
  check(calmStandingLine(null) === "Two Dailies a day: Puzzle and Arcade." && calmStandingLine("Finish today’s Daily to get your place.") === "Finish today’s Daily to get your place.", "the calm standing's line: the board's own reason, else the Dailies");
}

function finish(): void {
  if (failures.length) {
    console.log(`FAIL compete-strip-check: ${failures.length} of ${passes + failures.length} checks failed`);
    process.exit(1);
  }
  console.log(`PASS compete-strip-check: ${passes} checks`);
}
finish();

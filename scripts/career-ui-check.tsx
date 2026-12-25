/**
 * career-ui-check (25 Dec 2026; docs/rated/career.md; happy-dom, a few seconds): what the career page and the match report
 * draw from the server's answer. career-check (PostgreSQL) proves the answer itself; here every figure on the page is the
 * one it was given, and a part with nothing behind it says so or isn't there.
 *
 *  1. Overview: the four figures, the line with one point per stored rating, the peak, recent matches and where each goes.
 *  2. Placement and no matches: dashes, the boxes, no line, no change column, a way to play.
 *  3. Partial history: one stored rating is a dot; a new season keeps the rating and draws no line.
 *  4. Games and Rivals. Hidden and deleted players open nothing.
 *  5. Another player's page has no history, matches or best scores; not available says only that.
 *  6. The report: each game's stored scores, the rating before and after, placement, a match that wasn't rated.
 *  7. The words and the line's arithmetic (career.ts), and no "…" anywhere.
 *
 *   bun scripts/career-ui-check.tsx
 */
const failures: string[] = [];
let checks = 0;
const check = (ok: boolean, message: string) => {
  checks++;
  if (!ok) {
    failures.push(message);
    console.log(`FAIL ${message}`);
  }
};

const { Window } = await import("happy-dom");
const win = new Window({ url: "https://joulz.uk/", width: 390, height: 844 });
for (const key of ["window", "document", "navigator", "HTMLElement", "Element", "Node", "Event", "KeyboardEvent", "PointerEvent", "MouseEvent", "HTMLButtonElement", "HTMLAnchorElement", "HTMLInputElement", "SVGElement", "getComputedStyle", "matchMedia", "requestAnimationFrame", "cancelAnimationFrame", "localStorage", "sessionStorage", "MutationObserver", "CustomEvent", "location", "history", "scrollTo", "DOMParser", "InputEvent"] as const) {
  const value = (win as unknown as Record<string, unknown>)[key];
  const bind = typeof value === "function" && !/^[A-Z]/.test(key);
  Object.defineProperty(globalThis, key, { configurable: true, writable: true, value: bind ? (value as (...a: unknown[]) => unknown).bind(win) : value });
}
Object.defineProperty(win.navigator, "webdriver", { configurable: true, value: true });
(globalThis as { ResizeObserver?: unknown }).ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
(win as unknown as { ResizeObserver: unknown }).ResizeObserver = (globalThis as { ResizeObserver?: unknown }).ResizeObserver;
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
console.error = () => {};
console.warn = () => {};

const React = await import("react");
const { act } = React;
const { createRoot } = await import("react-dom/client");
const { CareerScreen } = await import("../src/components/career/CareerScreen");
const { MatchReport } = await import("../src/components/career/MatchReport");
const { careers, plate, reportFixture } = await import("./career-fixture");
const rules = await import("../src/lib/rated/career");
type Mine = import("../src/lib/rated/career").MyCareer;

const NOW = Date.UTC(2026, 11, 25, 12);
const all = careers(NOW);
const mine = (key: string) => (all[key] as { ok: true; career: Mine }).career;
const host = document.createElement("div");
document.body.append(host);
let root = createRoot(host);
const $ = (sel: string) => host.querySelector(sel) as HTMLElement | null;
const $$ = (sel: string) => [...host.querySelectorAll(sel)] as HTMLElement[];
const text = (sel: string) => $(sel)?.textContent?.trim() ?? "";
const click = async (el: HTMLElement | null | undefined) => act(async () => void el?.click());
let went: string[] = [];
const seen: string[] = [];
const fresh = async (node: React.ReactNode) => {
  await act(async () => root.unmount());
  root = createRoot(host);
  went = [];
  await act(async () => root.render(node));
  seen.push(host.textContent ?? "");
};
const draw = (key: string, play = true) =>
  fresh(
    <CareerScreen answer={all[key]!} nowMs={NOW} onBack={() => went.push("back")} onRetry={() => went.push("retry")} onPlay={play ? () => went.push("play") : undefined} onReport={(id) => went.push(`report:${id}`)} onCareer={(id) => went.push(`career:${id}`)} onBadges={() => went.push("badges")} />,
  );
const figure = (name: string) => text(`[data-career-figure='${name}'] .cr-fig-value`);
const tab = (label: string) => click($$(".cr-seg button").find((b) => b.textContent?.trim() === label));

/* 1. overview */
await draw("full");
const full = mine("full");
check(figure("rating") === "1,482" && figure("peak") === "1,494" && figure("win-rate") === "58%" && figure("matches") === "40", `the four figures (${["rating", "peak", "win-rate", "matches"].map(figure).join()})`);
check(text(".cr-head-right") === "Season 1", "the season's name");
const d = $(".cr-line")?.getAttribute("d") ?? "";
check((d.match(/[ML]/g) ?? []).length === full.points.length, "one point on the line per stored rating");
check(text(".cr-peak-text") === "Peak 1,494" && $$(".cr-step").length >= 2, "the peak and the tier lines");
check($("[data-career-week]")?.dataset["careerWeek"] === "22", "this week's change");
check($$("[data-career-best-game]").length === 4 && text("[data-career-best-game] b") === "194", "four best scores, the highest first");
check($$("[data-career-match]").length === 5, "five recent matches");
await click($("[data-career-match]"));
check(went.join() === "report:m1", `a match opens its report (${went})`);
await click($("[data-career-more='matches']"));
check($$("[data-career-match]").length === 40 && !$("[data-career-more='matches']"), "All 40 shows them all");
await fresh(<CareerScreen answer={{ ok: true, career: { ...full, listed: 90 } }} nowMs={NOW} onBack={() => {}} onRetry={() => {}} onReport={() => {}} onCareer={() => {}} onBadges={() => {}} />);
check(text("[data-career-more='matches']") === "Last 40", "a list that isn't every match says so");

/* 2. placement and nothing yet */
await draw("placing");
check(figure("rating") === "–" && figure("peak") === "–" && figure("won") === "1" && figure("matches") === "2", "placement: dashes, one won of two");
check(!$("[data-career-chart]") && $("[data-career-placement]")?.dataset["careerPlacement"] === "2/5", "placement: the boxes in the line's place");
check($$("[data-pip]").map((p) => p.dataset["pip"]).join() === "won,lost,next,next,next", "placement: each result in its box");
check($$("[data-career-match]").length === 2 && !$("[data-career-match] .cr-move"), "placement: matches with no change column");
check(!$("[data-career-best]"), "placement: best scores wait");
await click($("[data-career-play]"));
check(went.join() === "play", "Find a match");
await draw("none");
check(text(".cr-placement h2") === "5 more matches to your rating" && $$("[data-pip='next']").length === 5 && !$("[data-career-match]") && figure("matches") === "0", "no matches yet: five empty boxes, no empty list");
await tab("Games");
check($$("[data-career-note]").length === 2, "no matches yet: Games says what will show");
await tab("Rivals");
check($$("[data-career-note]").length === 1, "no matches yet: Rivals says what will show");
await draw("none", false);
check(!$("[data-career-play]"), "no Find a match while ranked play isn't open");

/* 3. partial */
await draw("first");
check($("[data-career-chart]")?.dataset["careerChart"] === "1" && !$(".cr-line") && !!$(".cr-end-dot") && !!$(".cr-chart-note"), "one stored rating: a dot, and no line drawn before it");
await draw("season");
check(!$("[data-career-chart]") && !!$("[data-career-new-season]") && figure("rating") === "1,482" && figure("win-rate") === "–", "a new season: the rating kept, no line, no win rate");

/* 4. tabs, hidden players */
await draw("full");
await tab("Games");
check($$("[data-career-category]").length === 11 && $("[data-career-category]")?.dataset["careerCategory"] === "pattern", "eleven categories, the strongest first");
await click($("[data-career-more='best']"));
check($$("[data-career-best-game]").length === full.best.length, "All shows every best score");
await tab("Rivals");
check($$("[data-career-rival]").map((r) => r.dataset["careerRival"]).join() === "7-3,4-6,5-1,3-2,2-2", "rivals: each record");
await click($("[data-career-rival]"));
check(went.join() === "career:p-finn", "a rival opens their career");
await draw("mixed");
const rows = $$("[data-career-match]");
check(rows[0]!.textContent!.includes("Hidden player") && rows[0]!.tagName === "DIV", "a hidden player: no name, nothing to open");
check(rows[1]!.textContent!.includes("Deleted player") && rows[1]!.textContent!.includes("recorded run"), "a deleted player, and a recorded run said so");
check(rows[2]!.textContent!.includes("8 players") && rows[2]!.textContent!.includes("3rd") && rows[2]!.tagName === "DIV", "eight players: the place taken");
check(!!rows[3]!.querySelector("[data-result='level']") && !rows[4]!.querySelector(".cr-move"), "a draw is a draw; no stored change, none shown");

/* 5. another player */
await draw("theirs");
check(!$("[data-career-chart]") && !$("[data-career-match]") && !$("[data-career-best]") && !$(".cr-seg") && !$("[data-career-figure='win-rate']"), "another player: no history, matches, best scores or win rate");
check(figure("rating") === "1,512" && figure("puzzles") === "1,539" && figure("arcade") === "1,403" && $$("[data-career-rival]").length === 1 && $("[data-career-badges]")?.dataset["careerBadges"] === "3", "another player: ratings, your record with them, their card's badges");
await draw("unavailable");
check($("[data-career]")?.dataset["careerReason"] === "unavailable" && !host.textContent!.toLowerCase().includes("block"), "not available gives no reason");
await draw("error");
await click($$("button").find((b) => b.textContent === "Try again"));
check(went.join() === "retry", "a failed read offers Try again");

/* 6. the report */
const report = (kind: string) =>
  fresh(<MatchReport result={reportFixture(kind, NOW)} nowMs={NOW} onBack={() => {}} onNext={() => went.push("next")} onRematch={() => went.push("rematch")} onCareer={(id) => went.push(`career:${id}`)} />);
await report("won");
check(text(".cr-outcome") === "You win" && text(".cr-score") === "2–1", "won, 2–1");
check($$(".cr-game-score").map((e) => e.textContent).join() === "164151,131158,188176", "each game's two stored scores");
check($("[data-report-rating]")?.dataset["reportRating"] === "1490" && $("[data-report-change]")?.dataset["reportChange"] === "8" && host.textContent!.includes("Was 1,482") && host.textContent!.includes("10 to Surge III"), "the rating after, its change and what it was");
check(text(".cr-moment p") === "Chroma Lines, solved in 0:41 to win it by 12", `the best moment (${text(".cr-moment p")})`);
await click($$("[data-report-player]")[1]);
await click($$("[data-report-player]")[0]);
check(went.join() === "career:p-mar,career:null", "each name opens their career");
await click($("[data-report-rematch]"));
check(went.at(-1) === "rematch", "a rematch while it can still be asked for");
await report("lost");
check(text(".cr-outcome") === "You lost" && $("[data-moved]")?.dataset["moved"] === "down" && text(".cr-moment p") === "Hover, won by 27 to force a third game", `lost (${text(".cr-moment p")})`);
await report("placement");
check($("[data-report-placement]")?.dataset["reportPlacement"] === "3/5" && !$("[data-report-rating]") && !$("[data-report-pools]") && host.textContent!.includes("Two more and your rating shows."), "placement: 3 of 5, no rating shown");
await report("recorded");
check(!!$("[data-report-frozen]") && !$("[data-report-rating]") && !$("[data-report-rematch]") && $$("[data-report-player]")[1]!.tagName === "DIV", "not rated: the reason, no rating; a deleted player opens nothing");

/* a leaderboard name's card */
const { CardSheet } = await import("../src/components/leaderboards/BoardList");
const boardRow = { rank: 2, value: 1500, isMe: false, isFriend: false, hidden: false, deleted: false, name: "Thunderstruck_22", colour: 4, playerNumber: 142, tier: "surge", card: plate("jo").card };
await fresh(<CardSheet row={{ ...boardRow, hidden: true, name: null, playerNumber: null, card: undefined } as never} onClose={() => {}} />);
check(!document.querySelector("[data-card-sheet]") && !document.querySelector("[data-card-career]"), "a hidden player's row opens no card, so no Career");
await fresh(<CardSheet row={boardRow as never} onClose={() => {}} />);
check(!!document.querySelector("[data-card-career]"), "a leaderboard name's card has Career");

/* 7. words and arithmetic */
const { careerLine, lastRunLine, whenLine, winRate, placementLines, bestMoment } = rules;
check(winRate(23, 40) === "58%" && winRate(0, 0) === "–" && winRate(1, 3) === "33%", "the win rate");
check(lastRunLine(["win", "win", "loss"]) === "You won the last two" && lastRunLine(["loss"]) === "They won the last one" && lastRunLine(["draw", "win"]) === "You drew the last one", "the last run");
check(whenLine(NOW, NOW) === "Today" && whenLine(NOW - 86_400_000, NOW) === "Yesterday" && whenLine(NOW - 3 * 86_400_000, NOW) === "3 days ago" && whenLine(NOW - 9 * 86_400_000, NOW) === "Last week" && whenLine(NOW - 22 * 86_400_000, NOW) === "3 Dec", "when");
check(placementLines({ played: 2, of: 3 }).title === "1 more match to your rating" && placementLines({ played: 2, of: 3 }).body.endsWith("after the third."), "placement after a season reset: three matches");
check(careerLine([], 334, 168).points.length === 0 && careerLine([1200], 334, 168).path !== "" && careerLine([1200], 334, 168).area === "", "no points, one point");
for (const ratings of [[1200, 1201], [100, 2700], [1500, 1400, 1300], Array.from({ length: 500 }, (_, i) => 1000 + ((i * 37) % 900))]) {
  const line = careerLine(ratings, 334, 168);
  check(line.points.every((p) => p.y >= 0 && p.y <= 168 && p.x >= 0 && p.x <= 278) && line.steps.every((s, i) => i === 0 || line.steps[i - 1]!.y - s.y >= 14), `the line stays inside and its labels apart (${ratings.length} ratings)`);
}
const won = reportFixture("won", NOW);
check(bestMoment({ ...won, games: won.games.map((g) => ({ ...g, myScore: 90, theirScore: 100 })) }) === null, "no game won, no best moment");
check(bestMoment({ ...won, games: [won.games[0]!, won.games[1]!, { type: "flow", myScore: 188, theirScore: 176 }] })?.line === "won by 12 to win the match", "no stored time, no time given");
check(bestMoment({ ...won, games: [won.games[0]!, won.games[1]!, { type: "flow", myScore: 120, theirScore: 100, myTimeMs: 60_000 }] })?.line === "won by 20 to win the match", "an unfinished puzzle isn't called solved");
check(seen.every((s) => !s.includes("…") && !s.includes("NaN") && !s.includes("undefined")), "no …, NaN or undefined on any page");

console.log(`career-ui-check: ${checks - failures.length} passed, ${failures.length} failed`);
if (failures.length) {
  console.log("FAIL");
  process.exit(1);
}
console.log("PASS");
process.exit(0);

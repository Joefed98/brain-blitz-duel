/**
 * fault-hunt-check (2 Jan 2027, docs/fault-hunt-jan2/README.md; display only). No browser, a few seconds. What the fault hunt's players
 * met on journeys no check was guarding. Fails unless:
 *  1. a first visit: the choice ("New here") waits for Home to have started in the browser, and goes straight on anywhere else;
 *  2. a page opened from a link (a challenge, a friend's one game, the Daily's archive, a tournament, the TV) brings no game's own
 *     code with it before its first screen, followed through every static import;
 *  3. a room moment's sounds play once each however often the room redraws it, and the winner's drum roll is not cut by a redraw;
 *  4. the round's results keep the replay's place from their first frame, and give it back when there is no replay;
 *  5. a late panel (Compete's ladder, Happening now, You's ratings) has its last height kept until its answer is in, and no longer;
 *  6. Ranked's radar reads its places on its own canvas, so a page still sliding in can't send it off the screen;
 *  7. a perfect puzzle's moment name is on the screen and clear of the header, wherever the score stands;
 *  8. Prepare to Duel stands the players blank while the room's cards are on their way, never as guests, and not for long;
 *  9. Ranked's next match is one search: a search begun as another is being left keeps its place in the queue.
 *
 *   bun scripts/fault-hunt-check.tsx
 */
import { existsSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { Window } from "happy-dom";

const failures: string[] = [];
let passes = 0;
const check = (ok: boolean, message: string) => {
  if (ok) passes++;
  else failures.push(message);
};
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/* A page. */
const win = new Window({ url: "https://joulz.uk/", width: 390, height: 844 });
Object.defineProperty(win, "matchMedia", { configurable: true, value: (media: string) => ({ matches: false, media, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }) });
for (const key of Object.getOwnPropertyNames(win)) {
  if (key in globalThis && !["navigator", "localStorage", "sessionStorage", "Event", "CustomEvent"].includes(key)) continue;
  try {
    Object.defineProperty(globalThis, key, { configurable: true, writable: true, value: (win as unknown as Record<string, unknown>)[key] });
  } catch {
    /* the runtime's own */
  }
}
Object.assign(globalThis, { window: win, document: win.document, IS_REACT_ACT_ENVIRONMENT: true });

const { act, createElement: h, StrictMode } = await import("react");
const { createRoot } = await import("react-dom/client");
const mount = () => {
  const el = document.createElement("div");
  document.body.appendChild(el);
  const root = createRoot(el);
  return { el, draw: (node: React.ReactNode) => act(async () => root.render(node)), end: () => act(async () => { root.unmount(); el.remove(); }) };
};

/* 1. The first visit. */
{
  const first = await import("../src/lib/firstOpen");
  let went = 0;
  first.whenHomeStarted("/", () => went++);
  check(went === 0, "a first visit to Home goes on to the choice before Home has started: React throws the page away and draws it again");
  first.homeStarted();
  check(went === 1, "Home has started and the choice never comes");
  first.whenHomeStarted("/", () => went++);
  check(went === 2, "Home is already up and the choice waits for it again");
  check(/whenHomeStarted\(/.test(readFileSync("src/routes/__root.tsx", "utf8")) && /homeStarted\(\)/.test(readFileSync("src/routes/index.tsx", "utf8")), "the app no longer waits for Home to start before the choice");
}

/* 2. What a linked page brings before its first screen. */
{
  const scanners = { ts: new Bun.Transpiler({ loader: "ts" }), tsx: new Bun.Transpiler({ loader: "tsx" }) };
  const find = (from: string, spec: string): string | null => {
    const base = spec.startsWith("@/") ? join("src", spec.slice(2)) : spec.startsWith(".") ? join(dirname(from), spec) : null;
    if (!base) return null;
    for (const tail of ["", ".ts", ".tsx", "/index.ts", "/index.tsx"]) if (existsSync(base + tail) && statSync(base + tail).isFile()) return relative(".", base + tail);
    return null;
  };
  const reach = (entry: string): Map<string, string> => {
    const from = new Map<string, string>([[entry, ""]]);
    for (const file of from.keys()) {
      // A server function's own imports stay on the server (the build takes its handler out of the phone's code).
      if (!/\.tsx?$/.test(file) || /\.(functions|server)\.ts$/.test(file)) continue;
      for (const found of scanners[file.endsWith("x") ? "tsx" : "ts"].scanImports(readFileSync(file, "utf8"))) {
        if (found.kind !== "import-statement") continue;
        const next = find(file, found.path);
        if (next && !from.has(next)) from.set(next, file);
      }
    }
    return from;
  };
  for (const page of ["challenge", "c.$code", "daily-archive", "tournament", "tv"]) {
    const all = reach(`src/routes/${page}.tsx`);
    const games = [...all.keys()].filter((f) => /^src\/puzzles\/[^/]+\.tsx$/.test(f));
    const path: string[] = [];
    for (let f = games[0]; f; f = all.get(f)) path.push(f);
    check(games.length === 0, `/${page} brings ${games.length} games' own code before its first screen (a black screen on a slow phone): ${path.slice(0, 6).join(" < ")}`);
  }
}

/* 3. A room moment's sounds, and the winner's. */
{
  const { serverNow } = await import("../src/lib/duel/clock");
  const { useRoomMomentCues } = await import("../src/lib/fx/useRoomMoments");
  const { SOUND_CUE_EVENT } = await import("../src/lib/fx/soundCues");
  const heard: string[] = [];
  window.addEventListener(SOUND_CUE_EVENT, (e) => heard.push((e as CustomEvent<{ cue: string }>).detail.cue));
  const Moment = ({ at }: { at: number; n: number }) => {
    // A new spec on every redraw, as a screen that works its plan out each time hands over.
    useRoomMomentCues({ moment: "winner", effect: "show-winner", phaseMs: 400, parts: [], cues: [{ cue: "room.winner", atMs: 0 }, { cue: "room.winner.lock", atMs: 60 }] } as never, at);
    return null;
  };
  const page = mount();
  const at = serverNow();
  for (let n = 0; n < 12; n++) {
    await page.draw(h(Moment, { at, n }));
    await act(async () => void (await sleep(15)));
  }
  check(heard.filter((c) => c === "room.winner").length === 1, `the winner's sound plays ${heard.filter((c) => c === "room.winner").length} times as the room redraws`);
  check(heard.filter((c) => c === "room.winner.lock").length === 1, `the winner's second sound plays ${heard.filter((c) => c === "room.winner.lock").length} times as the room redraws`);
  heard.length = 0;
  const again = serverNow();
  await page.draw(h(Moment, { at: again, n: 99 }));
  await act(async () => void (await sleep(100)));
  check(heard.length === 2, "the next moment on the same screen is silent");
  await page.end();
  const scene = readFileSync("src/components/moments/show/WinnerScene.tsx", "utf8");
  check(/const planKey = JSON\.stringify\(planNow\);\s*const plan = useMemo\(\(\) => planNow, \[planKey\]\)/.test(scene), "the winner's scene takes the room's new plan on every redraw, which cuts its drum roll off");
}

/* 4. The replay's place. */
{
  const { QueryClient, QueryClientProvider } = await import("@tanstack/react-query");
  const { RoundHighlight } = await import("../src/components/replay/RoundHighlight");
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, queryFn: () => new Promise(() => undefined) } } });
  const show = (type: string, won: boolean, round: number) => h(QueryClientProvider, { client }, h(RoundHighlight, { roomId: "r", round, active: true, players: 2, type, won }));
  client.setQueryDefaults(["round-replay"], { queryFn: () => new Promise(() => undefined) });
  const page = mount();
  await page.draw(show("blockfall", true, 1));
  check(!!page.el.querySelector("[data-replay-place]:not([data-replay-panel])"), "the round's results open with no place for the replay: the scores are pushed down when it comes");
  await page.draw(show("blockfall", false, 2));
  check(page.el.children.length === 0, "a round nobody won keeps a place for a replay that never comes");
  client.setQueryData(["round-replay", "r", 3], { ok: true, data: null });
  await page.draw(show("blockfall", true, 3));
  check(page.el.children.length === 0, "a round with no replay keeps its place for good");
  await page.end();
  const room = readFileSync("src/routes/duel.$code.tsx", "utf8");
  check((room.match(/<RoundHighlight\b/g) ?? []).length === (room.match(/won=\{roundTopSlots\(table\)\.length > 0\}/g) ?? []).length, "a results screen asks for the replay without saying whether the round was won");
}

/* 5. Kept room. */
{
  const kept = await import("../src/lib/keptRoom");
  const Late = ({ waiting, panel }: { waiting: boolean; panel: boolean }) => {
    const room = kept.useKeptRoom("check", "[data-late]", waiting);
    return panel ? h("div", { "data-late": "" }) : room !== null ? h("i", { "data-room": room }) : null;
  };
  let page = mount();
  await page.draw(h(Late, { waiting: true, panel: false }));
  check(page.el.children.length === 0, "a phone that never showed the panel keeps room for it");
  await page.end();
  kept.keepRoom("check", 210.4);
  page = mount();
  await page.draw(h(StrictMode, null, h(Late, { waiting: true, panel: false })));
  check(page.el.querySelector("[data-room]")?.getAttribute("data-room") === "210", "the panel's last height is not kept while its answer is on its way");
  await page.draw(h(StrictMode, null, h(Late, { waiting: false, panel: false })));
  check(page.el.children.length === 0 && kept.roomKept("check") === null, "room is still kept for a panel the server says is not there");
  await page.end();
  for (const [file, id] of [["src/components/compete/StandingPanel.tsx", "ladder"], ["src/components/feed/FeedRows.tsx", "feed"], ["src/components/identity/ProfileCard.tsx", "ratings"]] as const)
    check(readFileSync(file, "utf8").includes(`useKeptRoom("${id}"`), `${file} keeps no room for its late panel`);
}

/* 6. Ranked's radar. */
{
  const { boxOf } = await import("../src/components/rated/SearchRadar");
  const at = (x: number, y: number, w: number, hgt: number) => ({ getBoundingClientRect: () => ({ x, y, width: w, height: hgt }) }) as unknown as Element;
  const still = boxOf(at(185, 420, 20, 20), at(0, 0, 390, 844));
  const sliding = boxOf(at(185 + 390, 420, 20, 20), at(390, 0, 390, 844));
  check(JSON.stringify(still) === JSON.stringify(sliding) && still.x === 185, "the radar is measured on the screen, so a page sliding in draws it off to the side");
}

/* 7. The perfect puzzle's name. */
{
  const { perfectMomentLabel } = await import("../src/lib/fx/signature");
  const words = { left: 0, width: 150 };
  const real = (win as unknown as { HTMLElement: { prototype: HTMLElement } }).HTMLElement.prototype;
  const before = real.getBoundingClientRect;
  real.getBoundingClientRect = function (this: HTMLElement) {
    return (this.dataset["perfectMoment"] === undefined ? { left: 0, top: 0, width: 0, height: 0 } : words) as DOMRect;
  };
  const place = (box: { left: number; top: number; width: number; height: number }) => {
    const score = { getBoundingClientRect: () => ({ ...box, right: box.left + box.width, bottom: box.top + box.height }) } as unknown as HTMLElement;
    perfectMomentLabel(score, "blockparty");
    const label = [...document.querySelectorAll<HTMLElement>("[data-perfect-moment]")].at(-1);
    const layer = label?.parentElement;
    return label && layer ? { x: parseFloat(layer.style.left), top: parseFloat(layer.style.top) + (parseFloat(label.style.top) || 0) } : null;
  };
  // The reveal's strip, at the left under a 64 px header; then a score in the middle of the page.
  const strip = place({ left: 8, top: 70, width: 110, height: 44 });
  check(!!strip && strip.x - words.width / 2 >= 8 && strip.x + words.width / 2 <= 382 && strip.top >= 114, `over the reveal's strip the moment's name stands at ${JSON.stringify(strip)}: across the header or off the edge`);
  const middle = place({ left: 140, top: 300, width: 110, height: 60 });
  check(!!middle && middle.x === 195 && middle.top === 270, `over a score in the middle the moment's name has moved to ${JSON.stringify(middle)}`);
  real.getBoundingClientRect = before;
}

/* 8. The room's cards on their way. */
{
  const cards = await import("../src/lib/identity/useRoomCards");
  const { CardSlot } = await import("../src/components/moments/show/CardSlot");
  let answer: (a: unknown) => void = () => undefined;
  cards.setRoomCardsFetcher(() => new Promise((r) => (answer = r as never)));
  const Seat = ({ room }: { room: string }) => {
    const got = cards.useRoomCards(room, ["s1", "s2"]);
    return h(CardSlot, { player: { kind: "guest", name: "Ross" }, blank: cards.useRoomCardsComing(room, got), play: false });
  };
  const page = mount();
  await page.draw(h(Seat, { room: "r1" }));
  check(!!page.el.querySelector("[data-blank]") && !/Ross/.test(page.el.textContent ?? ""), "before the room's cards arrive a player is drawn as a guest");
  await act(async () => { answer({ cards: {}, hiddenOutside: [] }); await sleep(20); });
  check(!page.el.querySelector("[data-blank]"), "the cards are in and the player is still blank");
  await page.draw(h(Seat, { key: "2", room: "r2" }));
  await act(async () => void (await sleep(cards.ROOM_CARDS_WAIT_MS + 150)));
  check(!page.el.querySelector("[data-blank]"), "with no answer the player stays blank for good");
  await page.end();
  cards.setRoomCardsFetcher(null);
  const { cardWhileComing } = await import("../src/lib/rated/momentSeat");
  const player = (username: string) => ({ username, look: {}, guest: false, deleted: false, badges: [], title: null, rank: null, playerNumber: 2, userId: null });
  const found = { me: player("rina"), them: player("ross") } as never;
  check(cardWhileComing(found, 1, true).name === "rina" && cardWhileComing(found, 2, false).name === "ross" && cardWhileComing(found, 2, false).kind === "card", "a ranked duel's walk-on draws the wrong card while the room's are on their way");
  check(/noteMatch\(match\)/.test(readFileSync("src/routes/rated.tsx", "utf8")) && /looks, seatCard\)/.test(readFileSync("src/routes/duel.$code.tsx", "utf8")), "a ranked duel's walk-on no longer has the cards the search found: both players come on as guests");
  check((readFileSync("src/components/moments/show/ShowPrepare.tsx", "utf8").match(/blank=\{!!\w+\.coming\}/g) ?? []).length === 3 && /coming: cardsComing/.test(readFileSync("src/routes/duel.$code.tsx", "utf8")), "Prepare to Duel no longer waits for the room's cards");
}

/* 9. One search at a time. */
{
  const { afterLastSearch, searchUntilOver } = await import("../src/lib/rated/searchLoop");
  // The server's queue: one place a player, and leaving takes it away whoever asks.
  let place = false;
  let clashes = 0;
  const search = (ctrl: AbortController, polls = 4) =>
    afterLastSearch(async () => {
      await sleep(5);
      if (place) clashes++;
      place = true;
      let n = 0;
      return searchUntilOver<string>(
        {
          poll: async () => (await sleep(3), !place ? { state: "idle" } : ++n >= polls ? { state: "found", match: "m" } : { state: "searching", waitedMs: n * 10, band: 50 }),
          leave: async () => { await sleep(20); place = false; },
          sleep: () => sleep(8),
          now: () => Date.now(),
        },
        () => undefined,
        ctrl.signal,
      );
    }, ctrl.signal);
  const first = new AbortController();
  const one = search(first, 999);
  await sleep(25);
  first.abort();
  const two = search(new AbortController());
  const [was, now] = await Promise.all([one, two]);
  check(was === null && !!now && "match" in now && clashes === 0, `a search begun as the last one is being left ends in ${JSON.stringify(now)} (${clashes} clashes)`);
  const gone = new AbortController();
  gone.abort();
  let ran = false;
  check((await afterLastSearch(async () => (ran = true), gone.signal)) === null && !ran, "a search cancelled before its turn still joins the queue");
  const route = readFileSync("src/routes/rated.tsx", "utf8");
  check(/const again = [^{]*\{\s*started\.current = true;/.test(route), "the next match starts a second search when the page's address changes");
  check(/search: \(pick, format, progress, signal\) => afterLastSearch\(/.test(readFileSync("src/lib/rated/w3Binding.ts", "utf8")), "Ranked's search no longer waits for the one before it");
}

// A one-game challenge's winner reads their whole headline, however long the friend's name is (2 Jan 2027: it ran off both sides).
{
  const css = readFileSync("src/design/show.css", "utf8");
  const rule = /\.jz-one-game-headline :is\(([^)]*)\) \{([^}]*)\}/.exec(css);
  check(!!rule && ["jz-liveword,", "jz-liveword-light", "jz-liveword-pulse"].every((c) => rule[1]!.includes(c)) && /white-space: normal/.test(rule[2]!), "the one-game headline is held on one line again: a long name runs off the screen");
  check(/You \{mine\} – \{info\.score\} \{name\}/.test(readFileSync("src/routes/c.$code.tsx", "utf8")), "the friend's score sits against the number in their name");
}

// The result strip's tier word is never cut: at the smallest size it takes narrower letters (2 Jan 2027: "Supercharge" at 375 px).
{
  const reel = readFileSync("src/components/results/TierReel.tsx", "utf8");
  check(/REEL_MIN_PX = 10;/.test(reel) && /if \(longest \* \(size \/ natural\) > width\)\s*for \(let stretch = [\s\S]{0,160}?fontStretch = /.test(reel), "a tier word too long for the strip at 10 px is cut off again");
}

// The second lap (2 Jan 2027), Joe's three answers. 1: a Mixed challenge deals Number like every other category, in new ones only.
{
  const { CATEGORY_ORDER, MIXED_CATEGORIES, PUZZLE_CATEGORIES, normaliseCategories } = await import("@/lib/duel/categories");
  check(MIXED_CATEGORIES.length === CATEGORY_ORDER.length && MIXED_CATEGORIES.includes("number"), "Mixed leaves a category out");
  check(PUZZLE_CATEGORIES.includes("number") && !PUZZLE_CATEGORIES.includes("arcade"), "Puzzles only is not every puzzle category");
  check(!normaliseCategories(null).includes("number"), "a challenge saved without categories is dealt another way than it was");
}

// 2: the scores under a replay hold still as it folds into its slim bar: its place never gives height back.
{
  const { ReplaySlot } = await import("@/components/replay/RoundHighlight");
  const seen: (() => void)[] = [];
  const RO = globalThis.ResizeObserver;
  globalThis.ResizeObserver = class { constructor(f: () => void) { seen.push(f); } observe() {} unobserve() {} disconnect() {} } as unknown as typeof ResizeObserver;
  const page = mount();
  await page.draw(<ReplaySlot><p>the replay</p></ReplaySlot>);
  const slot = page.el.querySelector<HTMLElement>("[data-replay-slot]")!;
  const tall = async (px: number) => { slot.getBoundingClientRect = () => ({ height: px }) as DOMRect; await act(async () => seen.forEach((f) => f())); };
  await tall(320);
  await tall(56);
  check(slot.style.minHeight === "320px", `the scores jump up as the replay folds (its place is ${slot.style.minHeight || "let go"})`);
  await page.end();
  globalThis.ResizeObserver = RO;
}

// The same on a two-player final board: its rows squashed as the play of the game came, and stretched again as it went.
check(/\.rsx-duel-finish\[data-play-coming\] \.rsx-duel-table \{\s*flex: none;/.test(readFileSync("src/polish-layout/results-final.css", "utf8")) && /data-play-coming=\{playOfTheGame \? "" : undefined\}/.test(readFileSync("src/components/duel/FinalResult.tsx", "utf8")), "the two-player final scores give way to the play of the game again");

// 3: Leave while a round is being played: in the game's menu, asked first, and said to count as unfinished.
{
  const { LeaveRound, LeaveRoundDialog, leaveRoundLine } = await import("@/components/duel/leaveRound");
  const { GameMenu } = await import("@/components/duel/GameMenu");
  let asked = 0;
  const page = mount();
  const open = async (on: boolean) => {
    await page.draw(<LeaveRound.Provider value={on ? () => void asked++ : null}><GameMenu type="snake" /></LeaveRound.Provider>);
    await act(async () => page.el.querySelector<HTMLElement>("button[aria-label='Game menu']")!.click());
    return document.querySelector<HTMLElement>("[data-game-menu-leave]");
  };
  check((await open(false)) === null, "Leave is offered where there is no room to leave");
  await page.end();
  const room = mount();
  await room.draw(<LeaveRound.Provider value={() => void asked++}><GameMenu type="snake" /></LeaveRound.Provider>);
  await act(async () => room.el.querySelector<HTMLElement>("button[aria-label='Game menu']")!.click());
  const leave = document.querySelector<HTMLElement>("[data-game-menu-leave]");
  check(/Leave this game/.test(leave?.textContent ?? ""), "the game's menu has no Leave while a round is being played");
  await act(async () => leave?.click());
  check(asked === 1, "Leave in the game's menu does nothing");
  await room.end();
  let gone = 0;
  const ask = mount();
  await ask.draw(<LeaveRoundDialog line={leaveRoundLine({ unfinished: true, match: null, last: false })} busy={false} onCancel={() => {}} onConfirm={() => void gone++} />);
  check(gone === 0 && /counts as unfinished for you/.test(document.body.textContent ?? "") && /others play on/.test(document.body.textContent ?? ""), "leaving doesn't say what it costs first");
  await ask.end();
  check(/as a loss/.test(leaveRoundLine({ unfinished: true, match: "ranked", last: false })), "a ranked match doesn't say that leaving is a loss");
}

// Touches that were thrown away: two thumbs on plain buttons, in every game (touch-check plays the rest in a real browser).
check(/useTwoThumbTaps\(regionRef, Boolean\(frame && type\), arcade\)/.test(readFileSync("src/components/duel/PhoneShell.tsx", "utf8")), "two overlapping taps on a game's buttons are both lost again");

if (failures.length) {
  console.error(`fault-hunt-check FAIL (${failures.length} of ${failures.length + passes})\n  - ${failures.join("\n  - ")}`);
  process.exit(1);
}
console.log(`fault-hunt-check: ${passes} passed`);
process.exit(0);

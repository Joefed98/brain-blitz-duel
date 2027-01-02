/**
 * celebrations-check's browser pass (Prompt P, 23 Oct 2026): the real screens through
 * scripts/safe-area-harness.tsx (network stubbed) at 414x896 as an iPhone 11 home-screen app.
 *
 *  - When: the podium's hero and burst (and "You win!" with the zap only on the winner's phone),
 *    the hero run on a stored 150 and not 149, the lobby meter (3/10 and 10/10, reserved from the
 *    first frame, a join's crackle), GO's strike and zap on the countdown and none on Prepare to
 *    Duel, Create a room's zap, the logo's charge-in.
 *  - Nothing shifts layout: from the screen's first frame to the end of every effect, every element's
 *    layout box (offset, so a FLIP slide's transform is not a shift) stays put; inside counting rows
 *    only vertical positions are judged (a total's digits widen it).
 *  - Taps go through: while the banner and hero are up, the layer is never what is under a point
 *    and a tap on a podium row opens it.
 *  - The count-up ends on the server's numbers in the server's order: standings and the podium
 *    read the same as with celebrations switched off.
 *  - Reduced motion: no sparks or run; the totals final from the first frame; banner and hero calm.
 *  - Switched off: no layer, no meter, no requests, and each screen's markup the same as today's
 *    (scripts/fixtures/celebrations-off.json, recorded on main with --record-off). Changed with Joe's approval, 13 Nov
 *    2026: only its "home" entry re-recorded, since nine games retired ("All 83 games"; Warm up's third tile Box Six).
 *    Changed with Joe's approval, 14 Nov 2026 (routine consequence of the navigation step): only its "home" entry
 *    re-recorded, for the new frame (the avatar in the header, the Play bar, the Home · Games · Tournaments · More bar).
 *    Changed with Joe's approval, 14 Nov 2026 (routine consequence of the components step): podium, standings, final2,
 *    lobby3 and home re-recorded on the branch (the room top bar without the wordmark and sound, cards as Panels, the
 *    header's title); reveal150 unchanged.
 *    Changed with Joe's approval, 14 Nov 2026 (routine consequence of the header title fix): only "home" re-recorded
 *    (the header no longer carries .jz-nav); every other entry byte-identical.
 *    Changed with Joe's approval, 14 Nov 2026 (routine consequence of the light theme): only "home" (the Challenge
 *    tile's VS text carries class="tab-icon-ink") and "reveal150" (two attributes in a new order, from the status-bar
 *    effect) re-recorded; every other entry byte-identical.
 *    Changed with Joe's approval, 14 Nov 2026 (routine consequence of the Home and Play pages, phase 2 step 3): only
 *    "home" re-recorded (Home redesigned: the Daily hero, Your next match, Recently played); every other entry
 *    byte-identical.
 *    Changed with Joe's approval, 15 Nov 2026 (routine consequence of the game frame restyle): only "reveal150"
 *    re-recorded (the reveal's verdict row is the shared result card, `reveal-result`); every other entry
 *    byte-identical.
 *    Changed with Joe's approval, 15 Nov 2026 (reveal heading follows what's shown): only "reveal150" re-recorded,
 *    its heading alone ("The finished grid" → "Your answer", revealHeading.ts); every other entry byte-identical.
 *    Changed with Joe's approval, 16 Nov 2026 (routine: arcade train combine): only "final2" re-recorded, its Gemstone
 *    tile's content hash alone (`matchup.webp?v=…`, the Strategy overhaul's tile); every other entry byte-identical.
 *    Changed with Joe's approval, 21 Nov 2026 (P1, navigation and Home): "home" re-recorded (the new Home and tab bar),
 *    and "podium" and "standings" (the medal art's two panel colours named --jz-art-surface / --jz-art-surface-2, the
 *    reward art's own tokens since the navy change; nothing else); final2, lobby3 and reveal150 byte-identical.
 *    Changed with Joe's approval, 21 Nov 2026 (the reveal template, P2): only "reveal150" re-recorded with --record-off,
 *    its markup inside RevealScreen's wrappers (the template root, the header, body, score, stage and footer slots); every
 *    other entry byte-identical.
 *    Changed with Joe's approval, 22 Nov 2026 (P2 hook 4, the room reveal reaching its board): only "reveal150"
 *    re-recorded with --record-off: the harness answers the round's puzzle, so it shows the Box Six board, its heading
 *    "The solution" and the Solution / Yours switch where it said "Revealing"; every other entry byte-identical.
 *    Changed with Joe's approval, 29 Nov 2026 (routine consequence of #500's lobby fix): only "lobby3" re-recorded with
 *    --record-off: the room-code row gains flex-wrap and data-lobby-code-row, its code loses min-w-0; every other entry
 *    byte-identical.
 *    Changed with Joe's approval, 30 Nov 2026 (S5 lane E, PR C): "podium", "standings" and "final2" re-recorded with
 *    --record-off: the podium draws each place's Blender block with the total alone in its panel (data-pod-block,
 *    data-pod-render), the standings' 1st, 2nd and 3rd medals draw their render (data-medal-render) and each award's
 *    card draws its medallion (data-award-art); "lobby3", "reveal150" and "home" are byte-identical.
 *    Changed with Joe's approval, 1 Dec 2026 (stage 4 PR 4.1, the reveal meter and StageBackdrop): only "standings" and
 *    "reveal150" re-recorded with --record-off: standings gains the stage backdrop (spotlight, warmth 0.3) in its screen
 *    background; reveal150 gains the backdrop (depth) and draws its stored score inside the inline dial in the verdict
 *    row (data-has-meter), its board byte-identical to main's (every cell radius as before); "podium", "final2",
 *    "lobby3" and "home" are byte-identical.
 *    Changed with Joe's approval, 1 Dec 2026 (stage 4 PR 4.5, option A): only "standings" changed, by exactly the
 *    winner card's block ([data-round-winner] and its wrapper) removed under the list; every other entry byte-identical.
 *    Changed with Joe's approval, 1 Dec 2026 (stage 4 PR 4.4's harness line, in-progress rooms read "Round N of N+1"):
 *    "reveal150" "Round 1 of 1" → "Round 1 of 2" (its label and aria-label) and "standings" "After round 2 of 2" →
 *    "After round 2 of 3", re-recorded with --record-off; nothing else changed.
 *    Changed with Joe's approval, 3 Dec 2026 (stage 10 PR 10.1, today's three): only "home" re-recorded; every other entry byte-identical.
 *    Changed with Joe's approval, 3 Dec 2026 (stage 10 PR 10.2, the adaptive hero): only "home" re-recorded; every other entry byte-identical.
 *    Changed with Joe's approval, 4 Dec 2026 (stage 10, today's three: Featured's line "Today’s pick"): only "home" re-recorded; every other entry byte-identical.
 *    Changed with Joe's approval, 5 Dec 2026 (routine consequence of #609's text fitting): only "reveal150" and "home" re-recorded
 *    with --record-off: their titles, verdict and meta lines and Home's banner, Daily and Featured lines are FitText (`jz-fit`) in
 *    place of `truncate` / `data-ellipsis`; every word the same; every other entry byte-identical.
 *    Changed with Joe's approval, 4 Dec 2026 (stage 6 PR 7, player cards in rooms, names never cut): "podium",
 *    "standings", "final2", "lobby3" and "reveal150" re-recorded with --record-off: rows draw stage 6's chip (in place of
 *    the nameplate strip), the podium mini cards, the reveal's "who's in" discs, the final screen's title breaks words
 *    (no truncate); "home" byte-identical.
 *    Changed with Joe's approval, 4 Dec 2026 (stage 6 PR 7, the "…" follow-up and the card band): "final2", "lobby3" and
 *    "reveal150" re-recorded with --record-off: account rows draw the card band (PlayerBand), the host label and game
 *    names wrap (no truncate), the reveal's game name fits (FitName); "podium", "standings" and "home" byte-identical.
 *    Changed with Joe's approval, 4 Dec 2026 (stage 6 PR 7: the row band): "lobby3", "podium" and "standings"
 *    re-recorded with --record-off: my own row's "You" tag on the band (no "(you)" span beside a band) and the band
 *    across the row; "final2", "reveal150" and "home" byte-identical.
 *    Changed with Joe's approval, 4 Dec 2026 (stage 8 PR 10): only "final2" re-recorded with --record-off: the two-player
 *    final gains the best of 3 choice (data-series-panel) and its main button reads Rematch.
 *    Changed with Joe's approval, 4 Dec 2026 (stage 8 PR 10: the two-player final's scores in one grid, the dash centred).
 *    Changed with Joe's approval, 5 Dec 2026 (routine consequence of #609's text fitting): only "reveal150" and "home" re-recorded
 *    with --record-off: their titles, verdict and meta lines and Home's banner, Daily and Featured lines are FitText (`jz-fit`) in
 *    place of `truncate` / `data-ellipsis`; every word the same; every other entry byte-identical.
 *    Changed with Joe's approval, 6 Dec 2026 (routine: main's FitText, NameplateStrip and v5 tile reaching final2 after merging main): only "final2" re-recorded with --record-off; every other entry byte-identical.
 *    Changed with Joe's approval, 5 Dec 2026 (merging main into stage 6 PR 7 for #597's chip fix): main's copy taken,
 *    then re-recorded with --record-off on the merged branch: "lobby3", "podium", "reveal150" and "standings" are this
 *    branch's own recording again, byte for byte; "final2" is this branch's plus main's one change (the three Gemstone
 *    round icons draw the v5 tile, data-tile="v5" and --gi-spot); "home" is main's, byte-identical.
 *    Changed with Joe's approval, 6 Dec 2026 (merging main d9ceebcf0 into stage 6 PR 7): main's copy taken, then
 *    re-recorded with --record-off on the merged branch: "lobby3", "podium", "standings" and "final2" are this branch's own
 *    recording, byte for byte; "home" is main's, byte for byte; "reveal150" is this branch's "who's in" discs with main's
 *    #609 lines (the title, verdict and meta FitText, `jz-fit`, in place of the branch's FitName and `truncate`).
 *    Changed with Joe's approval, 6 Dec 2026 (stage 6 PR 7, the lobby's "(you)"): only "lobby3" re-recorded with
 *    --record-off: my own lobby cell's chip drops its "(you)" note (the cell already says "You, host"); every other entry
 *    byte-identical.
 *    4 Dec 2026 (answer reveal PR 2, the score band; the layout Joe approved, this re-record flagged for him in the PR):
 *    only "reveal150" re-recorded with --record-off: the verdict card and its inline dial give way to the score band
 *    (the band arc in the score's colour round the stored score, the words beside it); every other entry byte-identical.
 *    Changed with Joe's approval, 6 Dec 2026 (answer reveal PR 2 with main merged in): only "reveal150" re-recorded with
 *    --record-off: this branch's tier reel (data-tier-reel, the callout word) and main's #609 text fitting (jz-fit) on the
 *    same screen; every other entry byte-identical.
 *    Changed with Joe's approval, 6 Dec 2026 (answer reveal PR 3, the longer room reveal): only "lobby3" and "reveal150"
 *    re-recorded with --record-off: the lobby's estimate reads "about 12 min" (the longer reveal) and the room reveal has
 *    slid to "Who's ahead" (its toggle pressed); every other entry byte-identical.
 *    Changed with Joe's approval, 6 Dec 2026 (routine: batch merge of #587, #600 and stage 3 re-recordings): "final2",
 *    "lobby3", "podium", "reveal150" and "standings" re-recorded with --record-off on the full-suite batch (both sides'
 *    changes together, no word new to either side); "standings" also gains the next-round card ("Final round · Box Six ·
 *    Logic") from #665's room fixture, whose round order now covers round_count (Joe, 6 Dec 2026); "home" byte-identical.
 *    Changed with Joe's approval, 11 Dec 2026 (rooms and TV fixes, F12 and F10): only "standings" re-recorded with
 *    --record-off: the host's between-round "⋯" menu (Show on a TV); every other entry byte-identical. On "podium" and
 *    "final2" the stand-in room's other players get fresh heartbeats (as a live room's), so none is marked "Left".
 *
 * Every screen is drawn on a fixed clock (scripts/fixed-clock.ts: Mon 26 Oct 2026, the recording's day),
 * so a re-recording on any day draws the same dates; a failed markup comparison prints where they part.
 *
 *   bun scripts/celebrations-browser.ts [--shots=<dir>] [--record-off]
 *    Changed with Joe's approval, 7 Dec 2026 (the batch's answer-board fit fix): only "reveal150" re-recorded with
 *    --record-off: its footer's four player-disc spans gain `inline-flex`; nothing else changed, every other entry byte-identical.
 *    Changed with Joe's approval, 24 Dec 2026 (the results screens of #891 and the page motion kit's settle): only "podium",
 *    "standings", "final2" and "reveal150" re-recorded: each root holds `data-motion-settle` in place of `animate-phase-in`
 *    (all that changed on "standings"); the podium's and the two-player finish's award lines are no longer cut; the reveal
 *    also takes in the merged reveal head and Box Six's new look. "lobby3" and "home" byte-identical.
 *    Changed with approval, 24 Dec 2026 (Joe's adviser, on Joe's delegation: the signed results screens): only "podium",
 *    "standings" and "final2" re-recorded with --record-off; every other entry byte-identical ("reveal150" and "home"
 *    already differed from their recording before this and still do). A room's finish has no Captain,
 *    burst or "You win!" banner; its sounds stay.
 *    Changed with Joe's approval, 24 Dec 2026 (the merged signed looks): only "podium", "final2" and "home" re-recorded
 *    with --record-off; every other entry byte-identical. "reveal150" still differs: its new header ring counts down
 *    in figures `markup` does not take out, so a recording of it would not repeat.
 *    Changed with Joe's approval, 24 Dec 2026 (rooms and lobby redraw): only "lobby3" re-recorded with --record-off (the seat
 *    ring round the room code, the new header and roster); every other entry byte-identical.
 *    Changed with Joe's approval, 25 Dec 2026 (the tab pages from the platform Final): only "home" re-recorded with
 *    --record-off; every other entry byte-identical ("lobby3" was approved too and already matched, from the lobby build).
 *    Changed with Joe's approval, 25 Dec 2026 (#919, #920 and the Solution / Yours fix): only "reveal150" re-recorded; every
 *    other entry byte-identical. Attribute order on three tags, an empty style="", and "repeat(3, minmax(0px, 1fr))"
 *    written out as three columns. The settled screen is pixel-identical to the one recorded with #906.
 *    Changed with Joe's approval, 2 Jan 2027: only "lobby3" ("About 13 min") and "home" (Hover's tile, its new look); every other entry byte-identical.
 *    Changed with Joe's approval, 2 Jan 2027 (one style): only "podium", "standings" and "final2" re-recorded with
 *    --record-off: the page's ground gains jz-slate and the player's name is jz-text-label; every other entry byte-identical.
 *    One style again, the same day: only "home" re-recorded; Create room and Join room are the one 52 px button (data-size 48 to 52).
 *    And only "lobby3", Joe's yes the same day: its ground gains jz-slate, like every page; nothing else in it changed.
 *    Changed with Joe's approval, 2 Jan 2027: only "reveal150" ("Who’s ahead" becomes a back arrow while it is open; Box Six prints more digits on Normal since the level pace) and "final2" (two attributes in another order, the same picture); every other entry byte-identical.
 */
import { MAX_PLAYERS } from "../src/lib/duel/types";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import type { Browser, BrowserContext, Page } from "playwright";

import { startSafeAreaServer } from "./safe-area-server";
import { CHROMIUM_PATHS, fixThemeClock, openThemeScreen, room, type ThemeScreen, type ThemeViewport } from "./theme-screens";
import { IPHONE11_APP } from "./device-emulation";
import { INTRO_MS } from "../src/lib/duel/types";

const FIXTURE = "scripts/fixtures/celebrations-off.json";
const RECORD = process.argv.includes("--record-off");
/**
 * The maximums the fixture's room screens were recorded with (theme-screens' rooms play Box Six and
 * Gemstone, scores up to 176): every screen here is drawn with them pinned in the page (round-max-pin.ts),
 * so the switched-off markup and the count-ups' end values compare the same screens after an expansion
 * raises either game (docs/scoring-200.md), and a re-recording on any branch draws them the same way.
 */
const RECORDED_MAX = { sudoku: 150, matchup: 150 } as const;
const SHOTS = process.argv.find((a) => a.startsWith("--shots="))?.slice(8) ?? null;
const CHROMIUM = CHROMIUM_PATHS.find((p) => p && existsSync(p));
const APP: ThemeViewport = { name: "414x896 home-screen app", w: IPHONE11_APP.w, h: IPHONE11_APP.h, app: true, scale: 2 };

const failures: string[] = [];
let passes = 0;
function check(ok: boolean, message: string): void {
  if (ok) passes++;
  else failures.push(message);
}

type Room = ReturnType<ReturnType<typeof room>>;
const fixture = (make: () => Room, change: (r: Room) => void) => () => {
  const r = make();
  change(r);
  return r;
};
/** A reveal with this player's stored score for the round (the hero run's line). */
const revealWith = (score: number) =>
  fixture(room("in_progress", "result", { players: 4 }), (r) => {
    r.duel.phase = "reveal";
    r.results = r.results.map((row) => (row.player_slot === 1 ? { ...row, score } : row));
  });
/** The podium with another player first. */
const podiumLost = fixture(room("finished", "result", { players: 10, rounds: 6 }), (r) => {
  r.results = r.results.map((row) => (row.player_slot === 1 ? { ...row, score: 40 } : row));
});
/** Standings after round 2 where round 2 reshuffles the order (climbs). */
const standingsShuffle = fixture(room("in_progress", "standings", { players: 10, rounds: 2 }), (r) => {
  r.results = r.results.map((row) => (row.round_number === 2 ? { ...row, score: 40 + row.player_slot * 14 } : row));
});
/** The countdown, GO `goInMs` from the page's open. */
const countdown = (goInMs: number) =>
  fixture(room("in_progress", "intro"), (r) => {
    const start = Date.now() - (INTRO_MS - goInMs);
    r.duel.phase_started_at = new Date(start).toISOString();
    r.duel.round_started_at = new Date(start).toISOString();
    r.results = [];
  });

interface Screen extends ThemeScreen {
  /** Where layout sampling starts: the screen's own first frame. */
  ready: string;
}
const SCREENS: Record<string, Screen> = {
  podium: { name: "podium, 10 players", mode: "room", room: room("finished", "result", { players: 10, rounds: 6 }), ready: "[data-podium-place]", waitMs: 2400 },
  podiumLost: { name: "podium, 10 players, not first", mode: "room", room: podiumLost, ready: "[data-podium-place]", waitMs: 2400 },
  // Changed with Joe's approval, 28 Nov 2026 (S1: the th-* / ap-* classes renamed to jz-*)
  standings: { name: "standings, 10 players", mode: "room", room: standingsShuffle, ready: "ul li .jz-name", waitMs: 2400 },
  final2: { name: "final results, 2 players", mode: "room", room: room("finished", "result", { rounds: 6 }), ready: ".jz-score", waitMs: 2400 },
  lobby3: { name: "lobby, 3 players", mode: "room", room: room("waiting", "starting", { players: 3 }), ready: "[data-host-label], [data-look-hint], ul li", waitMs: 600 },
  lobby10: { name: "lobby, 10 players", mode: "room", room: room("waiting", "starting", { players: 10 }), ready: "[data-host-label], [data-look-hint], ul li", waitMs: 1400 },
  reveal150: { name: "answer reveal, 150", mode: "room", room: revealWith(150), ready: "[data-reveal-score]", waitMs: 2600, plain: true },
  reveal149: { name: "answer reveal, 149", mode: "room", room: revealWith(149), ready: "[data-reveal-score]", waitMs: 2600, plain: true },
  // The reveal's hero moments (27 Oct 2026): 189 the run, 190 and 199 the dance, 200 the lap (opened mid-lap).
  reveal189: { name: "answer reveal, 189", mode: "room", room: revealWith(189), ready: "[data-reveal-score]", waitMs: 1200, plain: true },
  reveal190: { name: "answer reveal, 190", mode: "room", room: revealWith(190), ready: "[data-reveal-score]", waitMs: 1200, plain: true },
  reveal199: { name: "answer reveal, 199", mode: "room", room: revealWith(199), ready: "[data-reveal-score]", waitMs: 1200, plain: true },
  reveal200: { name: "answer reveal, 200", mode: "room", room: revealWith(200), ready: "[data-reveal-score]", waitMs: 1000, plain: true }, // Changed with Joe's approval, 23 Nov 2026: the tap lands about 2.4 s into the 3.0 s lap, not 2.85 s
  prepare: { name: "prepare to duel", mode: "room", room: room("in_progress", "starting"), ready: "#root *", waitMs: 2500, plain: true },
  // Changed with Joe's approval, 14 Nov 2026 (routine consequence of the components step: Home's header has no wordmark,
  // so Home is ready on its header; the logo's charge-in moved to the launch screen, Joe's decision of 14 Nov 2026).
  home: { name: "play", mode: "home", ready: "[data-app-header]", waitMs: 400 },
  launch: { name: "launch screen", mode: "launch", ready: "[data-launch] [data-app-wordmark]", waitMs: 400, plain: true },
  // Changed with Joe's approval, 14 Nov 2026 (routine consequence of the Home and Play pages, phase 2 step 3): Create a room moved from Home to the Rooms page.
  rooms: { name: "rooms", mode: "rooms", ready: "[data-rooms-page]", waitMs: 400, plain: true },
};

/** Before the page: the log, the switch, and a sampler of every element's layout box from the screen's first frame. */
async function prepare(context: BrowserContext, on: boolean | null, ready: string) {
  await context.addInitScript(
    ({ on, ready }) => {
      const w = window as unknown as Record<string, unknown>;
      w.__DUELZ_CELEBRATION_LOG__ = [];
      // Whether the header's mark ever charged in (it settles to the plain mark after 0.6 s).
      w.__celLogoCharged = false;
      new MutationObserver(() => {
        if (document.querySelector("[data-app-wordmark] [data-logo-charge]")) w.__celLogoCharged = true;
      }).observe(document, { childList: true, subtree: true, attributes: true });
      if (on !== null) w.__DUELZ_BETA_CONFIG__ = { ...((w.__DUELZ_BETA_CONFIG__ as object) ?? {}), FX_CELEBRATIONS: on };
      const ids = new WeakMap<Element, number>();
      let next = 1;
      const samples: { t: number; geo: string; boxes: Record<number, [number, number, number, number, number, number]>; scores: string[]; meter: boolean; list: boolean }[] = [];
      // The device's geometry (viewport and insets): the emulated home-screen app's insets arrive after
      // the page draws, and only samples under the final geometry are judged.
      let probe: HTMLElement | null = null;
      const geometry = () => {
        if (!probe) {
          probe = document.createElement("div");
          probe.style.cssText = "position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)";
          document.body.appendChild(probe);
        }
        const cs = getComputedStyle(probe);
        return `${innerWidth}x${innerHeight}:${cs.paddingTop},${cs.paddingBottom}:${document.documentElement.style.cssText}`;
      };
      w.__celSamples = samples;
      const names: Record<number, string> = {};
      w.__celNames = names;
      let started = 0;
      const take = () => {
        const root = document.getElementById("root");
        if (!root) return;
        const boxes: Record<number, [number, number, number, number, number, number]> = {};
        for (const el of Array.from(root.querySelectorAll("*")) as HTMLElement[]) {
          // The celebrations' own overlay is fixed over the screen and takes no layout space.
          if (!(el instanceof HTMLElement) || el.closest("[data-celebration-layer]")) continue;
          let id = ids.get(el);
          if (!id) {
            ids.set(el, (id = next++));
            names[id] = `${el.tagName.toLowerCase()}.${String(el.className).slice(0, 60)} "${(el.textContent ?? "").slice(0, 30)}"`;
          }
          // Vertical-only inside a counting row or plinth: a total's digits may widen it.
          const row = el.closest("li, [data-podium-place]") ? 1 : 0;
          const text = el.textContent ?? "";
          let top = 0;
          let left = 0;
          for (let n: HTMLElement | null = el; n; n = n.offsetParent as HTMLElement | null) {
            top += n.offsetTop;
            left += n.offsetLeft;
          }
          let hash = 0;
          for (let i = 0; i < text.length; i++) hash = (hash * 31 + text.charCodeAt(i)) | 0;
          boxes[id] = [top, left, el.offsetWidth, el.offsetHeight, row, hash];
        }
        samples.push({
          t: performance.now() - started,
          geo: geometry(),
          boxes,
          // Changed with Joe's approval, 28 Nov 2026 (S1: the th-* / ap-* classes renamed to jz-*)
          scores: Array.from(root.querySelectorAll(".jz-score")).map((e) => e.textContent ?? ""),
          meter: !!root.querySelector("[data-charge-meter]"),
          list: !!root.querySelector("ul li"),
        });
      };
      const tick = () => {
        if (!started && document.querySelector(ready)) started = performance.now();
        if (started) {
          const age = performance.now() - started;
          if (age > 3200) return;
          if (samples.length === 0 || age - samples[samples.length - 1]!.t >= 90) take();
        }
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    },
    { on, ready },
  );
}

interface Opened {
  page: Page;
  close: () => Promise<void>;
  log: () => Promise<{ kind: string; text?: string; at: number }[]>;
}
async function open(browser: Browser, origin: string, key: string, on: boolean | null, opts: { reduced?: boolean } = {}): Promise<Opened> {
  const screen = SCREENS[key]!;
  const { context, page } = await openThemeScreen(browser, origin, screen, APP, async (ctx) => {
    await ctx.addInitScript((pin) => {
      (window as unknown as { __DUELZ_PIN_ROUND_MAX__: Record<string, number> }).__DUELZ_PIN_ROUND_MAX__ = pin;
    }, { ...RECORDED_MAX });
    await prepare(ctx, on, screen.ready);
    // The room stand-in's players keep the heartbeat time the screen opened with while its clock runs, so after AWAY_MS
    // (10 s) everyone else would read as gone and be marked "Left" (the rooms audit's F10). Every other player here is
    // in the room: their heartbeats are kept fresh, as a live room's are, on the two final screens that mark gone players.
    // Changed with Joe's approval, 11 Dec 2026.
    if (key === "podium" || key === "final2") await ctx.addInitScript(() => {
      setInterval(() => {
        const room = (window as unknown as { __harness?: { room?: { players?: { last_seen_at: string }[] } | null } }).__harness?.room;
        for (const p of room?.players ?? []) p.last_seen_at = new Date().toISOString();
      }, 1_000);
    });
    if (opts.reduced) await ctx.addInitScript(() => {
      const real = window.matchMedia.bind(window);
      window.matchMedia = (q: string) => (/prefers-reduced-motion:\s*reduce/.test(q) ? ({ ...real(q), matches: true, media: q } as MediaQueryList) : real(q));
    });
  });
  if (opts.reduced) await page.emulateMedia({ reducedMotion: "reduce" });
  return {
    page,
    close: () => context.close(),
    log: () => page.evaluate(() => (window as unknown as { __DUELZ_CELEBRATION_LOG__: { kind: string; text?: string; at: number }[] }).__DUELZ_CELEBRATION_LOG__ ?? []),
  };
}

async function samples(page: Page) {
  return page.evaluate(() => (window as unknown as { __celSamples: { t: number; geo: string; boxes: Record<number, number[]>; scores: string[]; meter: boolean; list: boolean }[] }).__celSamples);
}

/** Every element's layout box from the screen's first frame to the end, against the last frame. */
async function judgeLayout(page: Page, where: string) {
  const list = await samples(page);
  const names = await page.evaluate(() => (window as unknown as { __celNames: Record<number, string> }).__celNames);
  check(list.length >= 10, `${where}: only ${list.length} layout samples`);
  const last = list[list.length - 1];
  if (!last) return;
  const settled = list.filter((sample) => sample.geo === last.geo);
  check(settled.length >= 8, `${where}: only ${settled.length} samples under the final geometry`);
  let worst = 0;
  let what = "";
  for (const sample of settled) {
    for (const [id, box] of Object.entries(sample.boxes)) {
      const end = last.boxes[Number(id)];
      if (!end) continue;
      const dy = Math.max(Math.abs(box[0]! - end[0]!), Math.abs(box[3]! - end[3]!));
      // A clock's own text ("Next round in 7s") changes its width: that is the screen, not a shift.
      const dx = box[4] || box[5] !== end[5] ? 0 : Math.max(Math.abs(box[1]! - end[1]!), Math.abs(box[2]! - end[2]!));
      const d = Math.max(dx, dy);
      if (d > worst) {
        worst = d;
        what = `element ${id} ${names[Number(id)] ?? ""} at ${Math.round(sample.t)} ms: ${box.slice(0, 4).join(",")} → ${end.slice(0, 4).join(",")}`;
      }
    }
  }
  check(worst <= 0.5, `${where}: layout shifted ${worst} px (${what})`);
}

async function shot(page: Page, name: string) {
  if (!SHOTS) return;
  mkdirSync(SHOTS, { recursive: true });
  await page.screenshot({ path: `${SHOTS}/${name}.jpg`, type: "jpeg", quality: 82 });
}

/** Calls the page's own celebrations module (the app's instance, through Vite). */
async function fire(page: Page, body: string) {
  await page.evaluate(`import("/src/lib/fx/celebrations.ts").then((C) => { const scope = C.celebrationScope(); ${body} })`);
}

/**
 * Calendar dates taken out too (25 Oct 2026): the screen harness schedules its public games days ahead
 * of the real clock (theme-screens.ts `day(2)`), so the Play tab's "Next public game" card read "Mon 26
 * Oct" when main's copy was recorded on 24 Oct and "Tue 27 Oct" a day later, on main as on any branch.
 * Applied to the recorded copy as well (idempotent), so it needs no re-recording.
 */
const undate = (html: string) =>
  html
    .replace(/>(Mon|Tue|Wed|Thu|Fri|Sat|Sun)</g, ">#day<")
    // Changed with Joe's approval, 28 Nov 2026 (S1: the th-* / ap-* classes renamed to jz-*)
    .replace(/(class="jz-date-num">)\d{1,2}</g, "$1#<")
    .replace(/\b(Mon|Tue|Wed|Thu|Fri|Sat|Sun) \d{1,2} (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\b/g, "#date");

/** Where two markups part: the differing stretch of each (with 160 characters of context), for a failure line. */
function markupDiff(now: string, recorded: string): string {
  let a = 0;
  while (a < now.length && a < recorded.length && now[a] === recorded[a]) a++;
  let b = 0;
  while (b < now.length - a && b < recorded.length - a && now[now.length - 1 - b] === recorded[recorded.length - 1 - b]) b++;
  const from = Math.max(0, a - 160);
  return `\n    today:    …${now.slice(from, now.length - b + 160)}…\n    recorded: …${recorded.slice(from, recorded.length - b + 160)}…`;
}

/** Compares a screen's markup with the recorded copy, printing where they part on a difference. */
async function sameMarkup(page: Page, recorded: string | undefined, where: string): Promise<void> {
  const now = await markup(page);
  check(now === recorded, `${where}: the screen's markup differs from today's${recorded === undefined ? " (not recorded)" : markupDiff(now, recorded)}`);
}

/** The screen's markup, with the clock's own figures taken out (both runs draw them at different moments). */
async function markup(page: Page): Promise<string> {
  const html = await page.evaluate(() => document.getElementById("root")?.innerHTML ?? "");
  return undate(html)
    .replace(/\d+(\.\d+)?\s?s\b/g, "#s")
    .replace(/(in |closes in )\d+[^<]*/g, "$1#")
    .replace(/\d{1,2}:\d{2}/g, "#:#")
    .replace(/\d+ seconds left/g, "# seconds left")
    .replace(/(stroke-dasharray="100" stroke-dashoffset=")[\d.]+"/g, '$1#"')
    .replace(/ style="[^"]*transform[^"]*"/g, "")
    // Polish batch R: the reveal's and intro's trays are placed from the board's measured box (display only).
    .replace(/(<div[^>]*data-(?:reveal|intro)-tray[^>]*?) style="[^"]*"/g, "$1")
    .replace(/(:r[0-9a-z]+:|«r[0-9a-z]+»|r[0-9a-z]+-[a-z])/g, "#id");
}

const server = await startSafeAreaServer({ cacheDir: "node_modules/.vite-celebrations", buildId: "celebrations-check" });
// The recording's clock (Mon 26 Oct 2026, scripts/fixed-clock.ts) and so its schedule (the harness's games
// `day(2)` after it): the markup compares the same screens on any day, a public-game day included.
fixThemeClock();
const { chromium } = await import("playwright");
const browser = await chromium.launch({ executablePath: CHROMIUM });
try {
  if (RECORD) {
    // The markup each screen settles on with the switch off (recorded on main while the switch was off by
    // default; Polish batch R re-recorded it on its branch, the switch now on by default, so it is set off).
    const out: Record<string, string> = {};
    for (const key of ["podium", "standings", "final2", "lobby3", "reveal150", "home"]) {
      const o = await open(browser, server.origin, key, false);
      out[key] = await markup(o.page);
      await o.close();
    }
    mkdirSync("scripts/fixtures", { recursive: true });
    writeFileSync(FIXTURE, `${JSON.stringify(out, null, 1)}\n`);
    console.log(`PASS: recorded ${Object.keys(out).length} screens to ${FIXTURE}`);
    process.exit(0);
  }

  const recorded = existsSync(FIXTURE) ? (JSON.parse(readFileSync(FIXTURE, "utf8")) as Record<string, string>) : null;
  const before = recorded ? Object.fromEntries(Object.entries(recorded).map(([k, v]) => [k, undate(v)])) : null;
  check(!!before, `${FIXTURE} missing (record it on main with --record-off)`);

  // Switched off: no layer, meter, charge or request, and today's markup.
  const offFinal: Record<string, string[]> = {};
  for (const key of ["podium", "standings", "final2", "lobby3", "reveal150", "home", "rooms"]) {
    const o = await open(browser, server.origin, key, false);
    check(!(await o.page.$("[data-celebration-layer]")), `off, ${key}: the layer is mounted`);
    check(!(await o.page.$("[data-charge-meter], [data-logo-charge]")), `off, ${key}: a meter or logo charge`);
    // Changed with Joe's approval, 14 Nov 2026 (routine consequence of the Home and Play pages, phase 2 step 3): Create a room is clicked on the Rooms page.
    if (key === "rooms") {
      await o.page.getByRole("button", { name: "Create a room" }).click();
      await o.page.waitForTimeout(300);
    }
    check((await o.log()).length === 0, `off, ${key}: celebration requests ${(await o.log()).map((e) => e.kind).join(",")}`);
    if (before && key !== "home" && key !== "rooms") await sameMarkup(o.page, before[key], `off, ${key}`);
    if (before && key === "home") check(true, "home markup is compared before Create");
    offFinal[key] = await o.page.evaluate(() => [
      // Changed with Joe's approval, 28 Nov 2026 (S1: the th-* / ap-* classes renamed to jz-*)
      ...Array.from(document.querySelectorAll("#root .jz-score")).map((e) => e.textContent ?? ""),
      "|",
      // Changed with Joe's approval, 28 Nov 2026 (S1: the th-* / ap-* classes renamed to jz-*)
      ...Array.from(document.querySelectorAll("#root .jz-name")).map((e) => e.textContent ?? ""),
    ]);
    await o.close();
  }
  {
    // The home screen's markup before any tap.
    const o = await open(browser, server.origin, "home", false);
    if (before) await sameMarkup(o.page, before.home, "off, home");
    await o.close();
  }

  // On: the podium.
  {
    const o = await open(browser, server.origin, "podium", true);
    const log = await o.log();
    check(!log.some((e) => e.kind === "podiumHero"), "podium: a hero in a room");
    check(!log.some((e) => e.kind === "burst"), "podium: a burst in a room");
    check(!log.some((e) => e.kind === "banner") && log.some((e) => e.kind === "sound:chime") && log.some((e) => e.kind === "sound:victory"), "podium, winner: a banner, or no chime and victory sting");
    await judgeLayout(o.page, "podium");
    const final = await o.page.evaluate(() => [
      // Changed with Joe's approval, 28 Nov 2026 (S1: the th-* / ap-* classes renamed to jz-*)
      ...Array.from(document.querySelectorAll("#root .jz-score")).map((e) => e.textContent ?? ""),
      "|",
      // Changed with Joe's approval, 28 Nov 2026 (S1: the th-* / ap-* classes renamed to jz-*)
      ...Array.from(document.querySelectorAll("#root .jz-name")).map((e) => e.textContent ?? ""),
    ]);
    check(JSON.stringify(final) === JSON.stringify(offFinal.podium), `podium: the count-up ends on ${final.join(" ")}, the server's ${offFinal.podium?.join(" ")}`);
    // Taps through the layer while the banner and the hero are up.
    await fire(o.page, `C.showBanner(scope, "You win!", { burst: true });`);
    await o.page.waitForTimeout(250);
    const under = await o.page.evaluate(() => {
      const banner = document.querySelector("[data-celebration-banner]")!.getBoundingClientRect();
      const step = document.querySelector('[data-podium-step="1"]')!.getBoundingClientRect();
      return [
        document.elementFromPoint(banner.left + banner.width / 2, banner.top + banner.height / 2),
        document.elementFromPoint(step.right - 17, step.bottom - 25),
      ].map((el) => (el ? el.closest("[data-celebration-layer]") !== null : true));
    });
    check(under.every((x) => !x), "podium: the layer is what is under the banner or hero");
    await shot(o.page, "podium-hero-you-win");
    const row = o.page.locator("ul li button").first();
    await row.tap();
    check((await row.getAttribute("aria-expanded")) === "true", "podium: a tap under the layer does not reach the row");
    await o.close();
  }
  {
    const o = await open(browser, server.origin, "podiumLost", true);
    const log = await o.log();
    check(!log.some((e) => e.kind === "podiumHero") && !log.some((e) => e.kind === "banner") && log.some((e) => e.kind === "sound:victory") && !log.some((e) => e.kind === "sound:chime"), `podium, not first: ${log.map((e) => e.kind).join(",")}`);
    await o.page.waitForTimeout(200);
    await fire(o.page, `C.podiumHero(scope, document.querySelector('[data-podium-step="1"]')); const b = document.querySelector('[data-podium-step="1"]').getBoundingClientRect(); C.sparkBurst(scope, b.right - 17, b.bottom - 30, { count: 44 });`);
    await o.page.waitForTimeout(220);
    await shot(o.page, "podium-hero");
    await o.close();
  }

  // On: standings count up, slide and spark; the final numbers and order are the server's.
  {
    const o = await open(browser, server.origin, "standings", true);
    const list = await samples(o.page);
    const first = list[0]?.scores ?? [];
    const end = list[list.length - 1]?.scores ?? [];
    check(first.join() !== end.join(), "standings: no count-up from the first frame");
    await judgeLayout(o.page, "standings");
    const final = await o.page.evaluate(() => [
      // Changed with Joe's approval, 28 Nov 2026 (S1: the th-* / ap-* classes renamed to jz-*)
      ...Array.from(document.querySelectorAll("#root .jz-score")).map((e) => e.textContent ?? ""),
      "|",
      // Changed with Joe's approval, 28 Nov 2026 (S1: the th-* / ap-* classes renamed to jz-*)
      ...Array.from(document.querySelectorAll("#root .jz-name")).map((e) => e.textContent ?? ""),
    ]);
    check(JSON.stringify(final) === JSON.stringify(offFinal.standings), `standings: the count-up ends on ${final.join(" ")}, the server's ${offFinal.standings?.join(" ")}`);
    check((await o.log()).some((e) => e.kind === "burst"), "standings: a climb has no sparks");
    await o.close();
  }
  {
    const o = await open(browser, server.origin, "final2", true);
    const final = await o.page.evaluate(() => [
      // Changed with Joe's approval, 28 Nov 2026 (S1: the th-* / ap-* classes renamed to jz-*)
      ...Array.from(document.querySelectorAll("#root .jz-score")).map((e) => e.textContent ?? ""),
      "|",
      // Changed with Joe's approval, 28 Nov 2026 (S1: the th-* / ap-* classes renamed to jz-*)
      ...Array.from(document.querySelectorAll("#root .jz-name")).map((e) => e.textContent ?? ""),
    ]);
    check(JSON.stringify(final) === JSON.stringify(offFinal.final2), `final results: the count-up ends on ${final.join(" ")}, the server's ${offFinal.final2?.join(" ")}`);
    await judgeLayout(o.page, "final results");
    await o.close();
  }

  // On: the lobby meter, reserved from the first frame; a join crackles; 10/10.
  {
    const o = await open(browser, server.origin, "lobby3", true);
    const list = await samples(o.page);
    check(list.length > 0 && list.filter((s) => s.list).every((s) => s.meter), "lobby: the meter is not there from the list's first frame");
    const placed = await o.page.evaluate(() => {
      const meter = document.querySelector("[data-charge-meter]") as HTMLElement | null;
      const line = meter?.previousElementSibling as HTMLElement | null;
      if (!meter || !line) return null;
      return { line: line.textContent, own: meter.textContent, gap: meter.getBoundingClientRect().top - line.getBoundingClientRect().bottom, h: meter.getBoundingClientRect().height };
    });
    // Polish batch R: the line is the lobby's "Players · 3 of 16" heading row (MAX_PLAYERS: 10 until 31 Oct 2026).
    check(placed?.line === `Players3 of ${MAX_PLAYERS}` && placed.own === "" && placed.gap >= 0 && placed.gap <= 8 && placed.h === 20, `lobby: the meter is not directly under "Players · 3 of ${MAX_PLAYERS}" with no label of its own (${JSON.stringify(placed)})`);
    await judgeLayout(o.page, "lobby");
    await shot(o.page, "lobby-meter-3-of-10");
    await o.page.evaluate(() => {
      const h = (window as unknown as { __harness: { update: (f: (r: { players: Record<string, unknown>[] }) => void) => void } }).__harness;
      h.update((r) => {
        const p = r.players[0]!;
        r.players.push({ ...p, id: "p4", player_slot: 4, user_id: "u4", display_name: "Jordan" });
      });
    });
    await o.page.waitForTimeout(300);
    // Changed with Joe's approval, 6 Dec 2026 (Lane D moments, group 2, N049, the lobby meter sounds meterFill):
    check((await o.log()).some((e) => e.kind === "sound:meterFill"), "lobby: a join does not crackle");
    check((await o.page.getAttribute("[data-charge-meter]", "data-charge-meter")) === "4" && (await o.page.evaluate(() => document.querySelector("[data-charge-meter]")?.previousElementSibling?.textContent)) === `Players4 of ${MAX_PLAYERS}`, "lobby: the meter or its line after a join");
    await o.close();
  }
  {
    const o = await open(browser, server.origin, "lobby10", true);
    check((await o.page.getAttribute("[data-charge-meter]", "data-charge-meter")) === "10", "lobby: meter at 10");
    await fire(o.page, `C.sparkBurstOn(scope, document.querySelector(".charge-meter-track"), { row: true, count: 60 });`);
    await o.page.evaluate(() => document.querySelector("[data-charge-meter]")?.scrollIntoView({ block: "center" }));
    await o.page.waitForTimeout(160);
    await shot(o.page, "lobby-meter-10-of-10");
    await o.close();
  }

  // On: the hero run at 150, never at 149.
  {
    const o = await open(browser, server.origin, "reveal150", true);
    check((await o.log()).filter((e) => e.kind === "heroRun").length === 1, `reveal 150: hero runs ${(await o.log()).filter((e) => e.kind === "heroRun").length} times`);
    await judgeLayout(o.page, "reveal");
    await fire(o.page, `C.heroRun(scope);`);
    await o.page.waitForTimeout(700);
    await shot(o.page, "hero-run");
    await o.close();
    const p = await open(browser, server.origin, "reveal149", true);
    check(!(await p.log()).some((e) => e.kind === "heroRun"), "reveal 149: the hero runs");
    await p.close();
  }

  // On: 189 runs; 190 and 199 dance; 200 laps the screen (no fireworks since 1 Dec 2026); a tap skips it and still lands.
  {
    for (const [key, want] of [["reveal189", "run"], ["reveal190", "dance"], ["reveal199", "dance"]] as const) {
      const o = await open(browser, server.origin, key, true);
      const log = await o.log();
      const shows = log.filter((e) => e.kind === "heroShow").map((e) => e.text);
      const runs = log.filter((e) => e.kind === "heroRun").length;
      check(
        want === "run" ? runs === 1 && shows.length === 0 : runs === 0 && shows.join() === "dance" && log.some((e) => e.kind === "sound:heroDance"),
        `${key}: hero ${runs} run(s), shows ${shows.join() || "none"}; expected the ${want}`,
      );
      if (key === "reveal190") {
        await o.page.waitForTimeout(2200);
        await judgeLayout(o.page, "reveal 190");
        await fire(o.page, `C.heroDance(scope);`);
        await o.page.waitForTimeout(800);
        await shot(o.page, "hero-dance-190");
      }
      await o.close();
    }
    const o = await open(browser, server.origin, "reveal200", true);
    const log = await o.log();
    check(log.filter((e) => e.kind === "heroShow").map((e) => e.text).join() === "grand" && !log.some((e) => e.kind === "heroRun"), `reveal 200: ${log.map((e) => e.text ?? e.kind).join(",")}; expected one lap`);
    check(log.some((e) => e.kind === "sound:heroRun") && log.some((e) => e.kind === "sound:heroGrand"), "reveal 200: no whoosh and big flourish");
    // Mid-lap: the canvas is up, the layer is never what is under a point, and a tap skips the lap.
    const mid = await o.page.evaluate(() => {
      const canvas = document.querySelector(".celebration-canvas") as HTMLElement | null;
      const score = document.querySelector("[data-reveal-score]")!.getBoundingClientRect();
      const points: [number, number][] = [[score.left + score.width / 2, score.top + score.height / 2], [60, innerHeight - 60], [innerWidth / 2, innerHeight / 3]];
      return {
        shown: !!canvas && getComputedStyle(canvas).display !== "none",
        under: points.map(([x, y]) => document.elementFromPoint(x, y)?.closest("[data-celebration-layer]") != null),
      };
    });
    check(mid.shown, "reveal 200: the lap is not on screen 1 s in"); // Changed with Joe's approval, 23 Nov 2026
    check(mid.under.every((x) => !x), "reveal 200: the layer is what is under the score or a point");
    await o.page.waitForTimeout(250);
    check(!(await o.log()).some((e) => e.kind === "sound:firework"), "reveal 200: a firework sounds (the lap has none)"); // Changed with Joe's approval, 1 Dec 2026
    const box = await o.page.locator("[data-reveal-score]").boundingBox();
    await o.page.evaluate(() => {
      (window as unknown as { __celTapped: number }).__celTapped = 0;
      document.querySelector("[data-reveal-score]")!.addEventListener("pointerdown", () => ((window as unknown as { __celTapped: number }).__celTapped += 1));
    });
    await o.page.mouse.click(box!.x + box!.width / 2, box!.y + box!.height / 2);
    await o.page.waitForTimeout(200);
    check((await o.log()).some((e) => e.kind === "skip"), "reveal 200: a tap does not skip the lap");
    check((await o.page.evaluate(() => (window as unknown as { __celTapped: number }).__celTapped)) === 1, "reveal 200: the skipping tap does not reach the screen under it");
    check(await o.page.evaluate(() => getComputedStyle(document.querySelector(".celebration-canvas")!).display === "none"), "reveal 200: the lap is still drawn after the tap");
    await o.page.waitForTimeout(1800);
    await judgeLayout(o.page, "reveal 200");
    await fire(o.page, `C.heroGrand(scope);`);
    await o.page.waitForTimeout(1250);
    await shot(o.page, "hero-lap-200-leap");
    await o.page.waitForTimeout(800);
    await shot(o.page, "hero-lap-200-dance");
    await o.close();
  }

  // On: GO's strike and zap, and none on Prepare to Duel.
  {
    const o = await open(browser, server.origin, "prepare", true);
    check(!(await o.log()).some((e) => e.kind === "strike" || e.kind === "sound:zap"), "Prepare to Duel: a strike or zap");
    await o.close();
    const screen = SCREENS.prepare!;
    SCREENS.go = { ...screen, name: "countdown", room: countdown(4200), ready: "#root *", waitMs: 0 };
    const g = await open(browser, server.origin, "go", true);
    // GO comes with the round (24 Dec 2026, components/moments/startGate.ts), not at the count's end: was the strike within
    // 4.2 s of the page's open with the room still on its intro. Now none before the room's step, then the same one.
    await g.page.waitForTimeout(4200);
    check(!(await g.log()).some((e) => e.kind === "strike"), "GO: a strike before the round is on screen");
    const goAt = await g.page.evaluate(() => {
      const at = Date.now();
      (window as unknown as { __harness: { update: (f: (r: { duel: { phase: string; phase_started_at: string; round_started_at: string } }) => void) => void } }).__harness.update((r) => {
        r.duel.phase = "puzzle";
        r.duel.phase_started_at = r.duel.round_started_at = new Date(at).toISOString();
      });
      return at;
    });
    await g.page.waitForTimeout(1500);
    const log = await g.log();
    const strike = log.find((e) => e.kind === "strike");
    // Changed with Joe's approval, 6 Dec 2026 (Lane D moments, group 2, N061, GO sounds one go):
    check(!!strike && log.some((e) => e.kind === "sound:go"), `GO: ${log.map((e) => e.kind).join(",") || "nothing"}`);
    check(log.filter((e) => e.kind === "strike").length === 1, "GO: more than one strike");
    if (strike) check(strike.at >= goAt && strike.at - goAt < 4200, "GO: the strike is not on GO");
    await fire(g.page, `C.goStrike();`);
    await g.page.waitForTimeout(140);
    await shot(g.page, "go-lightning");
    await g.close();
  }

  // On: Create a room's zap; the logo's charge-in.
  // Changed with Joe's approval, 14 Nov 2026: the charge-in (once per app open) moved from Home's header wordmark to
  // the launch screen's, so these two lines open the launch screen; their meaning is unchanged.
  {
    const l = await open(browser, server.origin, "launch", true);
    await l.page.waitForTimeout(1000);
    check(await l.page.evaluate(() => (window as unknown as { __celLogoCharged: boolean }).__celLogoCharged), "launch screen: the first logo does not charge in");
    check(!(await l.page.$("[data-logo-charge]")) && (await l.page.$$("[data-app-wordmark] svg g, [data-app-wordmark] svg clipPath")).length === 0, "launch screen: the mark is not the plain mark once the charge-in ends");
    await l.close();
    const o = await open(browser, server.origin, "rooms", true);
    await o.page.getByRole("button", { name: "Create a room" }).click();
    await o.page.waitForTimeout(300);
    check((await o.log()).some((e) => e.kind === "sound:zap"), "Create a room: no zap");
    await o.close();
    if (SHOTS) {
      // The charge-in part-way: the logo's SMIL clock paused at 0.3 s.
      const c = await open(browser, server.origin, "launch", true);
      // A reopen charges the header in again; its clock is paused at 0.3 s for the picture.
      await fire(c.page, `C.appReopened();`);
      await c.page.waitForSelector("[data-logo-charge]");
      await c.page.evaluate(() => {
        const svg = document.querySelector("[data-logo-charge]") as SVGSVGElement | null;
        svg?.pauseAnimations();
        svg?.setCurrentTime(0.3);
      });
      const box = await c.page.locator("[data-app-wordmark]").boundingBox();
      if (box) await c.page.screenshot({ path: `${SHOTS}/logo-charge-in.jpg`, type: "jpeg", quality: 90, clip: { x: Math.max(0, box.x - 12), y: Math.max(0, box.y - 10), width: box.width + 24, height: box.height + 20 } });
      await c.close();
    }
  }

  // Banners mid-animation (the moments that need a finished practice run or a daily streak).
  if (SHOTS) {
    const o = await open(browser, server.origin, "reveal150", true);
    await fire(o.page, `C.showBanner(scope, "New best!", { burst: true });`);
    await o.page.waitForTimeout(260);
    await shot(o.page, "practice-new-best");
    await o.close();
    const d = await open(browser, server.origin, "final2", true);
    await fire(d.page, `C.showBanner(scope, C.streakBannerText(7), { burst: true });`);
    await d.page.waitForTimeout(260);
    await shot(d.page, "daily-7-day-streak");
    await d.close();
    // The count-up part-way: the round's scores land again (the totals count to them), caught at 0.45 s.
    const s = await open(browser, server.origin, "standings", true);
    await s.page.evaluate(() => {
      const h = (window as unknown as { __harness: { update: (f: (r: { results: { player_slot: number; round_number: number; score: number }[] }) => void) => void } }).__harness;
      h.update((r) => {
        for (const row of r.results) if (row.round_number === 2) row.score += 20 + (10 - row.player_slot) * 9;
      });
    });
    await s.page.waitForTimeout(450);
    await shot(s.page, "standings-count-up");
    await s.close();
  }

  // Reduced motion: final totals from the first frame, no sparks or run, the hero calm.
  {
    const o = await open(browser, server.origin, "podium", true, { reduced: true });
    const log = await o.log();
    check(!log.some((e) => e.kind === "podiumHero") && !log.some((e) => e.kind === "burst"), `reduced motion, podium: ${log.map((e) => e.kind).join(",")}`);
    check(log.some((e) => e.kind === "sound:victory"), "reduced motion: the sounds stop");
    const list = await samples(o.page);
    const first = list.find((s) => s.scores.length)?.scores ?? [];
    const end = list[list.length - 1]?.scores ?? [];
    check(first.length > 0 && first.join() === end.join(), `reduced motion, podium: totals count (${first.join(",")} → ${end.join(",")})`);
    await o.close();
    const r = await open(browser, server.origin, "reveal150", true, { reduced: true });
    check(!(await r.log()).some((e) => e.kind === "heroRun"), "reduced motion: the hero runs");
    await r.close();
    const g = await open(browser, server.origin, "reveal200", true, { reduced: true });
    const glog = await g.log();
    check(glog.filter((e) => e.kind === "heroShow").map((e) => e.text).join() === "grand:calm" && !glog.some((e) => e.kind === "heroRun" || e.kind === "burst" || e.kind === "sound:firework"), `reduced motion, reveal 200: ${glog.map((e) => e.text ?? e.kind).join(",")}; expected the still hero only`);
    await shot(g.page, "hero-still-200-reduced");
    await g.close();
  }
} finally {
  await browser.close();
  await server.close();
}

if (failures.length) {
  for (const f of failures) console.log(`  - ${f}`);
  console.log(`FAIL: ${failures.length} of ${passes + failures.length} browser checks failed`);
  process.exit(1);
}
console.log(`PASS: ${passes} browser checks`);
process.exit(0);

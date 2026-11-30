/**
 * stakes-check (stage 3 PR 3, 30 Nov 2026): the final round's stakes line (src/lib/live/stakes.ts, StakesLine.tsx).
 *
 *   1. Wording: leading, level, chasing within reach, too far behind (more than the final round's maximum), in Total and
 *      Placings rooms; plurals; curly apostrophes; the number is the only gold part.
 *   2. The rival: the player nearest above (or, leading, the nearest behind), the same on every phone whatever order the
 *      rows arrive in; 2 to 16 players; ties; no rivals or no seat gives nothing.
 *   3. Real standings: built from stored results through the round before the last with scoring.ts `standings`.
 *   4. The line in happy-dom: its words for screen readers, the gold number, its place; and its CSS: tokens only, every
 *      keyframe ending visible, a reduced-motion form.
 *   5. Wiring: RoundTitle and RoundIntro draw it only in the final round; the room route passes it where the one rule says.
 *   6. The one rule (Joe, 30 Nov 2026): shown where total or placings points decide, hidden where games won decide, for every
 *      format (ordinary rooms, rated best-of-N and 4- and 8-player matches, Arena, Category Cup, Championship, Score Attack,
 *      the Daily, friend challenges). stakes-db-check proves the server names each live room's kind.
 */
import { readFileSync } from "node:fs";

import { liveRoomFormat, ROOM_FORMATS, stakesFor, stakesMode, stakesParts, stakesShown, stakesText, type StakesRow } from "../src/lib/live/stakes";
import { standings } from "../src/lib/duel/scoring";

let passes = 0;
const failures: string[] = [];
function check(ok: boolean, label: string): void {
  if (ok) passes++;
  else {
    failures.push(label);
    console.log(`  FAIL ${label}`);
  }
}

const row = (slot: number, name: string, total: number, points?: number): StakesRow => ({ slot, name, total, ...(points === undefined ? {} : { points }) });
const text = (rows: StakesRow[], me: number, mode: "total" | "placings" = "total", max = 200) => {
  const s = stakesFor(rows, me, mode, max);
  return s ? stakesText(s) : null;
};

/* ------------------------------------------------------------------ 1. wording */
{
  const room = [row(1, "Ana", 600), row(2, "Sam", 612), row(3, "Bea", 380)];
  check(text(room, 1) === "You need 12 to catch Sam", "chasing within reach: “You need 12 to catch Sam”");
  check(text(room, 2) === "You lead Ana by 12", "leading: “You lead Ana by 12” (the nearest behind)");
  check(text([row(1, "Ana", 500), row(2, "Sam", 500)], 1) === "You’re level with Sam", "level: “You’re level with Sam”, with a curly apostrophe");
  check(text([row(1, "Ana", 300), row(2, "Sam", 530)], 1) === "Sam leads you by 230", "more than the final round can give: “Sam leads you by 230”, no false promise");
  check(text([row(1, "Ana", 300), row(2, "Sam", 450)], 1, "total", 150) === "You need 150 to catch Sam" && text([row(1, "Ana", 300), row(2, "Sam", 451)], 1, "total", 150) === "Sam leads you by 151", "the reach is the final round's own maximum (150 here, 150 in reach, 151 not)");
  const pl = [row(1, "Ana", 600, 10), row(2, "Sam", 500, 13), row(3, "Bea", 700, 9)];
  check(text(pl, 1, "placings") === "You’re 3 points behind Sam", "Placings, chasing: in points, never “need”");
  check(text(pl, 2, "placings") === "You lead Ana by 3 points", "Placings, leading: by points, not by score");
  check(text([row(1, "Ana", 1, 6), row(2, "Sam", 2, 7)], 1, "placings") === "You’re 1 point behind Sam", "one point is singular");
  const parts = stakesParts(stakesFor(room, 1, "total", 200)!);
  check(parts.filter((p) => p.gold).length === 1 && parts.find((p) => p.gold)?.text === "12", "the number is the line's only gold part");
  check(!/'/.test(JSON.stringify(stakesParts(stakesFor([row(1, "A", 1), row(2, "B", 1)], 1, "total", 200)!))), "no straight apostrophes");
}

/* ------------------------------------------------------------------ 2. the rival */
{
  const rows = [row(1, "Ana", 400), row(2, "Sam", 430), row(3, "Bea", 415), row(4, "Kit", 500)];
  check(text(rows, 1) === "You need 15 to catch Bea", "the player nearest above, not the leader");
  const shuffled = [rows[3]!, rows[0]!, rows[2]!, rows[1]!];
  check(text(shuffled, 1) === text(rows, 1) && text(shuffled, 4) === text(rows, 4), "the same rival whatever order the rows arrive in");
  check(text(rows, 4) === "You lead Sam by 70", "the leader is told the gap to 2nd");
  const tied = [row(1, "Ana", 400), row(3, "Bea", 420), row(2, "Sam", 420)];
  check(text(tied, 1) === "You need 20 to catch Sam", "two level above: the lower seat is named, the same on every phone");
  check(text([row(2, "Sam", 500), row(1, "Ana", 500), row(3, "Bea", 480)], 3) === "You need 20 to catch Ana", "a tie above, by seat order");
  check(text([row(1, "Ana", 500), row(2, "Sam", 500), row(3, "Bea", 480)], 1) === "You’re level with Sam", "joint leaders are level");
  check(stakesFor([row(1, "Ana", 500)], 1, "total", 200) === null, "a room of one: no line");
  check(stakesFor([row(1, "Ana", 500), row(2, "Sam", 1)], 9, "total", 200) === null, "not seated: no line");
  const sixteen = Array.from({ length: 16 }, (_, i) => row(i + 1, `P${i + 1}`, 1000 - i * 30));
  check(text(sixteen, 16) === "You need 30 to catch P15" && text(sixteen, 1) === "You lead P2 by 30", "16 players");
}

/* ------------------------------------------------------------------ 3. from real standings */
{
  const players = [1, 2, 3].map((slot) => ({ id: `p${slot}`, duel_id: "d", player_slot: slot, display_name: ["Ana", "Sam", "Bea"][slot - 1]!, user_id: `u${slot}`, status: "active" })) as never[];
  const r = (slot: number, round: number, score: number) => ({ id: `${slot}-${round}`, duel_id: "d", player_slot: slot, round_number: round, score, is_correct: true, ms_remaining: 1000, answer: null, submitted_at: "2026-11-30T00:00:00Z" });
  const results = [r(1, 1, 150), r(2, 1, 160), r(3, 1, 100), r(1, 2, 140), r(2, 2, 142), r(3, 2, 90), r(1, 3, 200), r(2, 3, 0)] as never[];
  const before = standings(players, results, 2);
  check(text(before, 1) === "You need 12 to catch Sam", "built from the stored totals through the round before the last (round 3's scores ignored)");
  check(text(before, 3) === "You need 100 to catch Ana", "the last-placed player chases the player directly above");
}

/* ------------------------------------------------------------------ 4. the line, drawn */
{
  const { Window } = await import("happy-dom");
  const win = new Window();
  Object.assign(globalThis, { window: win, document: win.document, navigator: win.navigator, HTMLElement: win.HTMLElement });
  const React = await import("react");
  const { renderToStaticMarkup } = await import("react-dom/server");
  const { StakesLine } = await import("../src/components/live/StakesLine");
  const html = renderToStaticMarkup(React.createElement(StakesLine, { stakes: stakesFor([row(1, "Ana", 600), row(2, "Sam", 612)], 1, "total", 200)!, place: "title" }));
  check(/role="note" aria-label="You need 12 to catch Sam"/.test(html), "screen readers hear the whole line");
  check(/data-skin-off="" role="note"/.test(html), "it keeps the dark values in the light theme (the title and the 3-2-1 stay dark)");
  check(/<b class="stakes-number">12<\/b>/.test(html), "the number is drawn gold");
  check(/data-stakes="chase"/.test(html) && /data-stakes-place="title"/.test(html), "it carries its kind and place");
  const css = readFileSync("src/components/live/stakesLine.css", "utf8");
  check(!/#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(/.test(css), "the CSS uses tokens only");
  check(!/gradient|text-shadow|box-shadow|filter/.test(css.replace(/\/\*[\s\S]*?\*\//g, "")), "no gradient, glow or shadow (DESIGN.md: none on app chrome)");
  const frames = [...css.matchAll(/@keyframes ([\w-]+) \{([\s\S]*?)\n\}/g)];
  check(frames.length === 4, `four keyframes (${frames.map((f) => f[1]).join(", ")})`);
  check(frames.every(([, , body]) => !/(to|100%)\s*\{[^}]*(opacity:\s*0[;\s]|visibility:\s*hidden)/.test(body!)), "every keyframe ends visible");
  check(/@media \(prefers-reduced-motion: reduce\)[\s\S]*animation: stakes-fade/.test(css), "reduced motion: a plain fade");
  check(/\.stakes-rule \{[^}]*overflow: hidden/.test(css), "the light is clipped by its rule, so it leaves at full opacity");
  check(/animation: stakes-in var\(--jz-slow\)/.test(css), "the arrival uses the motion tokens");
  check(/\.stakes-line \{\s*position: absolute;/.test(css) && /\.round-title-lines:has\(> \.stakes-line\),\s*\.stakes-anchor \{\s*position: relative;/.test(css), "out of the flow, so the title and the 3-2-1 never move (measured by the shots)");
}

/* ------------------------------------------------------------------ 5. wiring */
{
  const title = readFileSync("src/components/duel/RoundTitle.tsx", "utf8");
  const intro = readFileSync("src/components/duel/RoundIntro.tsx", "utf8");
  const route = readFileSync("src/routes/duel.$code.tsx", "utf8");
  check(/\{final && stakes \? <StakesLine stakes=\{stakes\} place="title" \/> : null\}/.test(title), "RoundTitle draws it only in the final round");
  check(/final && stakes \? \([\s\S]*?<div className="stakes-anchor">\s*<StakesLine stakes=\{stakes\} place="intro" \/>\s*<div aria-live="polite">\s*<CountdownCharge/.test(intro), "RoundIntro hangs it over the 3-2-1, only in the final round, outside the live region");
  check(/\) : \(\s*<div className="flex flex-1 items-center justify-center" aria-live="polite">\s*<CountdownCharge secondsLeft=\{secondsLeft\} rich=\{rich\} final=\{final\} \/>/.test(intro), "without a stakes line the 3-2-1's markup is exactly as before");
  check(/const final = !practice && isFinalRound\(round, totalRounds\);/.test(intro), "never in practice (Lane B's own rule)");
  check(/if \(!stakesFinal \|\| mySlot <= 0 \|\| !stakesFormat \|\| !stakesShown\(stakesFormat\)\) return null;/.test(route), "the route draws it only in the final round, for a seated player, where the one rule says (unknown format: hidden)");
  check(/standings\(roomPlayers, results, round - 1, undefined, tieRounds, mode\)/.test(route) && /const mode = stakesMode\(stakesFormat, scoringMode\);/.test(route), "from the standings through the round before the last, in the format's scoring mode");
  check(/useRoomKind\(duel\?\.id \?\? null, String\(duel\?\.tournament_history\?\.length \?\? 0\), duel\?\.status === "in_progress"\)/.test(route), "the room's kind is asked once a game");
  check((route.match(/stakes=\{stakes\}/g) ?? []).length === 3, "passed to both round titles and the intro");
}

/* ------------------------------------------------------------------ 6. the one rule, format by format */
{
  const want: Record<string, boolean> = {
    room: true,
    room_placings: true,
    rated_bo3: false,
    rated_bo5: false,
    rated_bo7: false,
    rated_ffa4: true,
    rated_ffa8: true,
    arena: false,
    category_cup: false,
    championship: false,
    score_attack: true,
    daily: true,
    challenge: true,
  };
  check(JSON.stringify(Object.keys(ROOM_FORMATS).sort()) === JSON.stringify(Object.keys(want).sort()), "every format is listed, and only these");
  for (const [format, shown] of Object.entries(want)) check(stakesShown(format as never) === shown, `${format}: ${shown ? "shown (decided by points)" : "hidden (decided by games won)"}`);
  check(!stakesShown(null) && !stakesShown(undefined), "an unknown format hides it (fails closed)");
  check(liveRoomFormat("room", "total") === "room" && liveRoomFormat("room", "placings") === "room_placings" && liveRoomFormat("arena", "total") === "arena", "a live room's kind with its scoring mode");
  check(liveRoomFormat("bogus", "total") === null && liveRoomFormat(null, "total") === null, "an unknown kind gives no format");
  check(stakesMode("rated_ffa4", "total") === "placings" && stakesMode("rated_ffa8", "total") === "placings" && stakesMode("room", "total") === "total", "rated 4- and 8-player matches count placing points");
  const ffa = [row(1, "Ana", 900, 15), row(2, "Sam", 700, 17), row(3, "Bea", 650, 8), row(4, "Kit", 600, 6)];
  check(text(ffa, 1, stakesMode("rated_ffa4", "total")) === "You’re 2 points behind Sam", "a rated 4-player match: the gap in placing points, not score");
}

console.log(`stakes-check: ${passes} passed, ${failures.length} failed`);
if (failures.length) {
  console.log("FAIL");
  process.exit(1);
}
console.log("PASS");

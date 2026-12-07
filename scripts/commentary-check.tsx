/**
 * commentary-check (Lane D, 29 Nov 2026; docs/sound-cues/commentary.md): the commentator's lines, their moments and how
 * one is chosen, in happy-dom with no audio.
 *
 *  1. The data: 11 moments with 2–3 lines each, ids `voice.cm.<moment>.<n>`, each a voice slot in the manifest with no
 *     recording (set 5 Dec 2026) and the data's length; text that never names a player, never holds a digit and fits a short
 *     recording; commentary.md is the generated one; the lines are in the cue sheet and joe-sound-list.md.
 *  2. The moments: Standings, Podium and the two-player final each pick the right moment from what the screen shows, in
 *     the right order of priority, and none for a screen that has nothing to say.
 *  3. Saying a line: nothing for no moment or with the Announcer voice off; one line from the moment's own lines; never
 *     the line this device played last; once per screen (a claimed key); at most one line every 20 s; the cue point
 *     `commentary.<moment>` announced; a slot with no file queues nothing, and queued through the
 *     voice queue once a file is set.
 *  4. The wiring: Standings, Podium and FinalResult call it as the last `else` after their existing voice lines.
 *
 *   bun scripts/commentary-check.tsx
 */
import { readFileSync } from "node:fs";
import { Window } from "happy-dom";

const failures: string[] = [];
let passes = 0;
function check(ok: boolean, message: string): void {
  if (ok) passes++;
  else failures.push(message);
}

const win = new Window({ url: "https://joulz.uk/" });
for (const key of ["window", "document", "navigator", "HTMLElement", "Element", "Node", "Event", "CustomEvent", "localStorage", "sessionStorage", "location"]) {
  const value = (win as unknown as Record<string, unknown>)[key];
  const bind = typeof value === "function" && !/^[A-Z]/.test(key);
  Object.defineProperty(globalThis, key, { configurable: true, writable: true, value: bind ? (value as (...a: unknown[]) => unknown).bind(win) : value });
}

const { SOUND_MANIFEST } = await import("../src/lib/fx/manifest");
const { SOUND_CUE_EVENT } = await import("../src/lib/fx/soundCues");
const sound = await import("../src/lib/sound");
const data = await import("../src/lib/sound/commentaryLines");
const C = await import("../src/lib/sound/commentary");
const { commentaryDoc } = await import("./sound-lane-d/commentary-doc");

/* ------------------------------------------------------------------ 1. the data */
const manifest = SOUND_MANIFEST as Record<string, { channel: string; frequency: number; ms: number; url: string | null } | undefined>;
const moments = Object.keys(data.COMMENTARY_MOMENTS);
check(moments.length === 12, `12 moments (${moments.length})`); // Changed with Joe's approval, 7 Dec 2026 (stage 9 PR 6: standingsPerfect)
check(data.COMMENTARY_LINES.length === 28, `28 lines (${data.COMMENTARY_LINES.length})`); // Changed with Joe's approval, 7 Dec 2026 (stage 9 PR 6: three perfect-round lines)
const ids = new Set(data.COMMENTARY_LINES.map((l) => l.id));
check(ids.size === data.COMMENTARY_LINES.length, "every line id is unique");
check(new Set(data.COMMENTARY_LINES.map((l) => l.text)).size === data.COMMENTARY_LINES.length, "every line's text is unique");
const cueSheet = readFileSync("docs/sound-cues/cue-sheet.csv", "utf8");
const joeList = readFileSync("docs/sound-cues/joe-sound-list.md", "utf8");
for (const m of moments) {
  const lines = data.COMMENTARY_LINES.filter((l) => l.moment === m);
  check(lines.length >= 2 && lines.length <= 3, `${m}: 2–3 lines (${lines.length})`);
  check(m in data.COMMENTARY_MOMENTS && !!data.COMMENTARY_MOMENTS[m as keyof typeof data.COMMENTARY_MOMENTS].when, `${m}: has its trigger text`);
}
for (const l of data.COMMENTARY_LINES) {
  check(l.id === `voice.cm.${l.moment}.${l.id.split(".").pop()}`, `${l.id}: named for its moment`);
  const e = manifest[l.id];
  // Changed with Joe's approval, 5 Dec 2026 (commentator recordings set)
  // Changed with Joe's approval, 7 Dec 2026 (stage 9 PR 6): a line not yet recorded is a silent slot (url null).
  check(!!e && e.channel === "voice" && e.url === (l.recorded ? `/sounds/${l.id}.mp3` : null) && e.frequency === 0 && e.ms === l.ms, `${l.id}: a voice slot playing its recording (silent until recorded), of the data's length`);
  check(l.text.length <= 48 && l.ms >= 1000 && l.ms <= 3500, `${l.id}: short enough to record (${l.text.length} characters, ${l.ms} ms)`);
  check(!/\d/.test(l.text), `${l.id}: says no number`);
  check(!/\b(you've|you|your)\b/i.test(l.text) || /^standings(Climb|Slip)/.test(l.moment), `${l.id}: speaks to "you" only on the player's own climb and slip`);
  check(/[.!?]$/.test(l.text), `${l.id}: ends like a sentence`);
  check(cueSheet.includes(l.id), `${l.id}: in the cue sheet`);
  check(joeList.includes(`\`${l.id}.mp3\``) && joeList.includes(`\`${l.id}\``), `${l.id}: in joe-sound-list.md`);
}
check(readFileSync("docs/sound-cues/commentary.md", "utf8") === commentaryDoc(), "commentary.md is the generated one (bun scripts/sound-lane-d/commentary-doc.ts)");
check(C.linesOf("standingsTight").length === 3 && C.linesOf("duelClose").length === 2, "linesOf gives a moment's own lines");

/* ------------------------------------------------------------------ 2. the moments */
type Row = { slot: number; position: number; previousPosition: number | null; total: number };
/** Rows for totals (no ties), best first by total; no earlier places unless given. */
const rowsOf = (totals: number[]): Row[] => {
  const order = totals.map((t, i) => ({ t, i })).sort((a, b) => b.t - a.t);
  return totals.map((t, i) => ({ slot: i + 1, total: t, position: 1 + order.findIndex((o) => o.i === i), previousPosition: null }));
};
const seen = new Set<string>();
const note = (m: string | null) => {
  if (m) seen.add(m);
  return m;
};
const stand = (rows: Row[], me: number, round: number, total: number) => note(C.standingsMoment(rows, me, round, total));

check(stand(rowsOf([300, 296, 150, 100]), 3, 3, 6) === "standingsTight", "standings: the top two 4 apart is tight");
check(stand(rowsOf([300, 292, 150]), 3, 2, 6) === "standingsTight", "standings: 8 apart is still tight (from round 2)");
check(stand(rowsOf([300, 291, 150]), 3, 2, 6) === null, "standings: 9 apart is not tight");
check(stand(rowsOf([200, 198, 100]), 3, 1, 6) === null, "standings: nothing in round 1");
check(stand(rowsOf([500, 340, 100]), 3, 3, 6) === "standingsPull", "standings: 160 clear from round 3 is pulling away");
check(stand(rowsOf([500, 381, 100]), 3, 3, 6) === null, "standings: 119 clear is not pulling away");
check(stand(rowsOf([500, 340, 100]), 3, 2, 6) === null, "standings: nothing pulls away before round 3");
check(stand(rowsOf([500, 340, 100]), 3, 6, 6) === null, "standings: nothing after the last round (the podium follows)");
check(stand(rowsOf([500, 480, 100]), 3, 5, 6) === "standingsFinal", "standings: before the last round, the top two within 40 is the final round");
check(stand(rowsOf([500, 460, 100]), 3, 5, 6) === "standingsFinal", "standings: exactly 40 apart is still the final round");
check(stand(rowsOf([500, 450, 100]), 3, 5, 6) === null, "standings: 50 apart before the last round has no line");
check(stand(rowsOf([300, 295, 150]), 3, 5, 6) === "standingsFinal", "standings: the final-round line beats tight");
// The perfect round (stage 9 PR 6): another player's 200 this round comes first; this player's own 200 is the announcer's.
const withRound = (rows: Row[], scores: number[]) => rows.map((r, i) => ({ ...r, roundScore: scores[i] }));
check(stand(withRound(rowsOf([500, 480, 100]), [200, 150, 90]), 3, 5, 6) === "standingsPerfect", "standings: another player's 200 is the perfect round, ahead of the final round");
check(stand(withRound(rowsOf([300, 120, 100]), [120, 200, 90]), 3, 1, 6) === "standingsPerfect", "standings: a perfect round speaks from round 1");
check(stand(withRound(rowsOf([500, 480, 100]), [150, 150, 200]), 3, 5, 6) === "standingsFinal", "standings: this player's own 200 is not the commentator's");
check(stand(withRound(rowsOf([500, 480, 100]), [199, 150, 90]), 3, 5, 6) === "standingsFinal", "standings: 199 is not a perfect round");
check(C.standingsMoment(withRound(rowsOf([300, 120]), [200, 90]), 2, 3, 6) === null, "standings: no perfect round line in a room of two");
const up = [
  { slot: 1, position: 1, previousPosition: 3, total: 400 },
  { slot: 2, position: 2, previousPosition: 1, total: 300 },
  { slot: 3, position: 3, previousPosition: 2, total: 200 },
];
check(stand(up, 1, 3, 6) === "standingsClimb", "standings: rising 2 places is a climb");
check(stand(up, 2, 3, 6) === null, "standings: dropping 1 place is nothing");
check(stand(up, 3, 3, 6) === null, "standings: a player who dropped 1 gets no personal line");
const down = [
  { slot: 1, position: 1, previousPosition: 2, total: 400 },
  { slot: 2, position: 2, previousPosition: 3, total: 300 },
  { slot: 3, position: 3, previousPosition: 1, total: 200 },
];
check(stand(down, 3, 3, 6) === "standingsSlip", "standings: falling 2 places is a slip");
check(stand(down, 2, 3, 6) === null, "standings: rising 1 place is nothing");
check(C.standingsMoment(rowsOf([300, 296]), 1, 3, 6) === null, "standings: two players get no standings line");
check(C.standingsMoment(rowsOf([300, 296, 100]), 1, 3, 2) === null, "standings: a two-round room gets none");

// The podium.
const res = (table: number[][]) => table.flatMap((scores, i) => scores.map((score, r) => ({ player_slot: i + 1, round_number: r + 1, score })));
const podium = (table: number[][]) => {
  const results = res(table);
  const totals = table.map((scores) => scores.reduce((a, b) => a + b, 0));
  return note(C.podiumMoment(rowsOf(totals), results, table[0]!.length));
};
check(podium([[10, 10, 200, 200], [100, 100, 50, 50], [90, 90, 60, 60], [80, 80, 70, 70]]) === "podiumComeback", "podium: last after round 2, then the winner: a comeback");
check(podium([[10, 10, 200, 200], [100, 100, 50, 50], [90, 90, 60, 60]]) === "podiumLastRound", "podium: with 3 players the same finish is a last-round win (a comeback needs 4 or more)");
check(podium([[100, 100, 100, 200], [120, 120, 100, 20], [50, 50, 50, 50]]) === "podiumLastRound", "podium: not first before the last round, then the winner: a last-round win");
check(podium([[200, 200, 200, 200], [100, 100, 100, 100], [50, 50, 50, 50]]) === "podiumDominant", "podium: first throughout and 150+ clear is dominant");
check(podium([[150, 150, 150, 150], [140, 140, 140, 140], [50, 50, 50, 50]]) === null, "podium: a close win from the front has no line");
check(
  C.podiumMoment(
    [
      { slot: 1, position: 1, previousPosition: null, total: 300 },
      { slot: 2, position: 1, previousPosition: null, total: 300 },
      { slot: 3, position: 3, previousPosition: null, total: 100 },
    ],
    res([[150, 150], [150, 150], [50, 50]]),
    2,
  ) === null,
  "podium: a shared first place has none (the draw line speaks)",
);
check(C.podiumMoment(rowsOf([300, 100]), res([[150, 150], [50, 50]]), 4) === null, "podium: two players get none");

// The two-player final.
const duel = (b: [number, number][]) => {
  const me = b.reduce((n, r) => n + r[0], 0);
  const them = b.reduce((n, r) => n + r[1], 0);
  return note(C.duelMoment(b.map(([mine, theirs]) => ({ mine, theirs })), me, them));
};
check(duel([[100, 50], [100, 50], [0, 200]]) === "duelLastRound", "duel: the lead changed hands in the last round");
check(duel([[100, 100], [100, 100], [100, 50]]) === "duelLastRound", "duel: a level score broken in the last round");
check(duel([[100, 95], [100, 95]]) === "duelClose", "duel: 10 apart with no turn is close");
check(duel([[100, 98], [100, 98]]) === null, "duel: 4 apart is the photo finish's, not this");
check(duel([[200, 50], [200, 50]]) === "duelDominant", "duel: 100 or more apart is one-sided");
check(duel([[100, 50], [50, 100]]) === null, "duel: a level finish has none (the draw line speaks)");
check(duel([[100, 70], [100, 70]]) === null, "duel: 60 apart, no turn: nothing");
check(duel([[100, 50]]) === null, "duel: a one-round room has none");
check(duel([[50, 100], [50, 100], [200, 0]]) === "duelLastRound", "duel: the other way round too");
check(
  moments.every((m) => seen.has(m)),
  `every moment is picked by some screen state (missing: ${moments.filter((m) => !seen.has(m)).join(", ") || "none"})`,
);

/* ------------------------------------------------------------------ 3. saying a line */
const cues: string[] = [];
window.addEventListener(SOUND_CUE_EVENT, (e) => cues.push((e as CustomEvent<{ cue: string }>).detail.cue));
let timers = 0;
const realSetTimeout = window.setTimeout.bind(window);
(window as unknown as { setTimeout: unknown }).setTimeout = (...args: Parameters<typeof setTimeout>) => {
  timers++;
  return realSetTimeout(...args);
};
let skew = 0;
const realNow = performance.now.bind(performance);
(performance as unknown as { now: () => number }).now = () => realNow() + skew;
const advance = (ms: number) => void (skew += ms);
const LAST = "duelz-commentary-last:v1";
const local = (globalThis as unknown as { localStorage: Storage }).localStorage;

C.resetCommentaryMemory();
check(C.sayCommentary(null, "k") === null, "no moment: nothing");
check(cues.length === 0, "no moment: no cue point");

// Changed with Joe's approval, 5 Dec 2026 (commentator recordings set).
// The recordings are set (5 Dec 2026): for the silent-slot rule the three lines of this moment have their file taken off, then put back.
const tightUrls = [1, 2, 3].map((n) => manifest[`voice.cm.standingsTight.${n}`]!.url);
for (const n of [1, 2, 3]) manifest[`voice.cm.standingsTight.${n}`]!.url = null;
const first = C.sayCommentary("standingsTight", "k1", 600, () => 0);
check(!!first && C.linesOf("standingsTight").includes(first), "a moment's line comes from the moment's own lines");
check(cues.join(",") === "commentary.standingsTight", "the cue point commentary.<moment> is announced");
check(timers === 0, "a slot with no file queues nothing");
[1, 2, 3].forEach((n, i) => (manifest[`voice.cm.standingsTight.${n}`]!.url = tightUrls[i]!));
check(C.sayCommentary("standingsTight", "k1", 600, () => 0) === null, "the same screen again: no second line");
advance(21_000);
check(C.sayCommentary("standingsTight", "k1", 600, () => 0) === null, "the same screen again later (a reload): still no second line");
check(C.sayCommentary("standingsPull", "k2", 600, () => 0) !== null, "another screen after the gap: a line");
check(C.sayCommentary("standingsFinal", "k3", 600, () => 0) === null, "a second line inside the gap: none");
advance(21_000);
check(C.sayCommentary("standingsFinal", "k3", 600, () => 0) !== null, "after the gap: a line again");

// Never the line played last (even after a reload: the device's last line is stored).
C.resetCommentaryMemory();
local.setItem(LAST, "voice.cm.duelClose.1");
check(C.sayCommentary("duelClose", "a", 600, () => 0) === "voice.cm.duelClose.2", "never the line this device played last (1 → 2)");
C.resetCommentaryMemory();
local.setItem(LAST, "voice.cm.duelClose.2");
check(C.sayCommentary("duelClose", "b", 600, () => 0.99) === "voice.cm.duelClose.1", "never the line this device played last (2 → 1)");
check(local.getItem(LAST) === "voice.cm.duelClose.1", "the line played is remembered on the device");

// The Announcer voice switch.
C.resetCommentaryMemory();
sound.setAnnouncerOn(false);
check(C.sayCommentary("duelDominant", "c", 600, () => 0) === null, "Announcer voice off: nothing");
sound.setAnnouncerOn(true);
check(C.sayCommentary("duelDominant", "c", 600, () => 0) !== null, "Announcer voice on again: a line");

// With a recording set on the slot the line goes through the voice queue.
C.resetCommentaryMemory();
const slot = manifest["voice.cm.podiumDominant.1"]!;
const slotUrl = slot.url;
slot.url = "/sounds/voice.cm.podiumDominant.1.mp3";
timers = 0;
const said = C.sayCommentary("podiumDominant", "d", 1400, () => 0);
slot.url = slotUrl;
check(said === "voice.cm.podiumDominant.1" && timers >= 1, "with a file on the slot the line is queued behind any voice line");

/* ------------------------------------------------------------------ 4. the wiring */
const standings = readFileSync("src/components/duel/Standings.tsx", "utf8");
const podiumSrc = readFileSync("src/components/duel/Podium.tsx", "utf8");
const finalSrc = readFileSync("src/components/duel/FinalResult.tsx", "utf8");
check(/if \(isNewLeader\(rows\)\) queueVoice\("voice\.newLeader", 600\);\s*\/\/[^\n]*\n\s*else sayCommentary\(standingsMoment\(rows, mySlot, round, totalRounds\)/.test(standings), "Standings: the commentator is the else of 'new leader'");
check(/queueEndLine\("voice\.cleanSweep", END_LINE_STING\.podium, firstLine\);\s*\/\/[^\n]*\n\s*else if \(!firstShared\) sayCommentary\(podiumMoment\(rows, results, roundOrder\.length\)/.test(podiumSrc), "Podium: the commentator is the last else after draw, photo finish and clean sweep"); // Changed with Joe's approval, 6 Dec 2026 (Lane D moments, N075 / N080: the end lines go through queueEndLine)
check(/queueEndLine\("voice\.cleanSweep", END_LINE_STING\.final, firstLine\);\s*\/\/[^\n]*\n\s*else if \(outcome !== "draw"\) sayCommentary\(duelMoment\(breakdown, myTotal, opponentTotal\)/.test(finalSrc), "FinalResult: the commentator is the last else after photo finish and clean sweep"); // Changed with Joe's approval, 6 Dec 2026 (Lane D moments, N075 / N080: the end lines go through queueEndLine)
for (const [name, src] of [["Standings", standings], ["Podium", podiumSrc], ["FinalResult", finalSrc]] as const)
  check((src.match(/sayCommentary\(/g) ?? []).length === 1, `${name}: one commentary call`);

if (failures.length) {
  console.error(`FAIL commentary-check: ${failures.length} failed (${passes} passed)`);
  for (const f of failures) console.error(`  - ${f}`);
  process.exit(1);
}
console.log(`PASS commentary-check (${passes} assertions)`);
process.exit(0);

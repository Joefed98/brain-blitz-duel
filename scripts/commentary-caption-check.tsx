/**
 * commentary-caption-check (stage 9 PR 6; lib/sound/commentaryCaption.ts, components/duel/CommentaryCaption.tsx): the
 * commentator's captions and its switch.
 *
 *  1. The words: every Standings and Podium moment's caption from the rows the screen shows, the player it is about
 *     named (as a name part, drawn in their colour), the gap in points on a Placings room, no "…", nothing for the
 *     two-player final or a room of two.
 *  2. Showing one: a line's caption is sent as it starts, recorded or not, held at least 2.4 s or the line's length;
 *     "new leader" captioned under the Commentator switch.
 *  3. The switch: on by default, stored on the device, off silences lines and captions, and the Announcer switch
 *     silences it too.
 *  4. The panel: nothing in the markup until a line plays; then the words, the names in the players' colours; gone
 *     after the hold. Standings and Podium draw it just above their footers.
 *
 *   bun scripts/commentary-caption-check.tsx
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
for (const key of ["window", "document", "navigator", "HTMLElement", "Element", "Node", "Event", "CustomEvent", "localStorage", "sessionStorage", "location", "MutationObserver"]) {
  const value = (win as unknown as Record<string, unknown>)[key];
  const bind = typeof value === "function" && !/^[A-Z]/.test(key);
  Object.defineProperty(globalThis, key, { configurable: true, writable: true, value: bind ? (value as (...a: unknown[]) => unknown).bind(win) : value });
}
(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const sound = await import("../src/lib/sound");
const settings = await import("../src/lib/soundSettings");
const C = await import("../src/lib/sound/commentary");
const K = await import("../src/lib/sound/commentaryCaption");
const { SOUND_MANIFEST } = await import("../src/lib/fx/manifest");

type Part = string | { slot: number; name: string };
const text = (parts: Part[] | null) => (parts ? parts.map((p) => (typeof p === "string" ? p : p.name)).join("") : null);
const namesIn = (parts: Part[] | null) => (parts ?? []).filter((p): p is { slot: number; name: string } => typeof p !== "string").map((p) => p.slot);

/* ------------------------------------------------------------------ 1. the words */
const NAMES = ["Sam", "Isabella Fitzroy", "Jo", "Ali"];
const rowsOf = (totals: number[], extra: Partial<K.CaptionRow>[] = []): K.CaptionRow[] => {
  const order = totals.map((t, i) => ({ t, i })).sort((a, b) => b.t - a.t);
  return totals.map((t, i) => ({
    slot: i + 1,
    name: NAMES[i]!,
    total: t,
    position: 1 + order.findIndex((o) => o.i === i),
    previousPosition: null,
    ...extra[i],
  }));
};
const cap = (m: Parameters<typeof K.captionFor>[0], rows: K.CaptionRow[], mySlot = 3, extra: Partial<Parameters<typeof K.captionFor>[2]> = {}) =>
  K.captionFor(m, rows, { mySlot, perfect: 200, ...extra });

const perfect = cap("standingsPerfect", rowsOf([500, 480, 100], [{ roundScore: 200 }, { roundScore: 120 }, { roundScore: 200 }]));
check(text(perfect) === "Sam scores a perfect 200", `perfect: one other player named (${text(perfect)})`);
check(namesIn(perfect).join() === "1", "perfect: this player's own 200 is not named");
const two = cap("standingsPerfect", rowsOf([500, 480, 100], [{ roundScore: 200 }, { roundScore: 200 }, { roundScore: 50 }]));
check(text(two) === "Sam and Isabella Fitzroy score a perfect 200", `perfect: two players (${text(two)})`);
check(text(cap("standingsTight", rowsOf([300, 296, 150]))) === "Sam leads Isabella Fitzroy by 4", "tight: who leads whom and by how much");
check(text(cap("standingsTight", rowsOf([300, 300, 150]))) === "Sam and Isabella Fitzroy are level at the top", "tight: level at the top");
check(text(cap("standingsPull", rowsOf([500, 340, 100]))) === "Sam is 160 clear", "pull: the leader and the gap");
check(text(cap("standingsFinal", rowsOf([500, 480, 100]))) === "One round left: Sam leads Isabella Fitzroy by 20", "final: one round left");
const climbed = rowsOf([400, 300, 350], [{ previousPosition: 3 }, { previousPosition: 1 }, { previousPosition: 4 }]);
check(text(cap("standingsClimb", climbed)) === "Jo climbs from 4th to 2nd", `climb: this player, from and to (${text(cap("standingsClimb", climbed))})`);
check(namesIn(cap("standingsClimb", climbed)).join() === "3", "climb: names this player");
const slipped = rowsOf([400, 350, 100], [{ previousPosition: 3 }, { previousPosition: 2 }, { previousPosition: 1 }]);
check(text(cap("standingsSlip", slipped)) === "Jo drops from 1st to 3rd", "slip: this player, from and to");
check(text(cap("podiumComeback", rowsOf([600, 500, 400, 300]), 3, { rankAfterRound2: () => 4 })) === "Sam wins from 4th after round 2", "comeback: from where after round 2");
check(text(cap("podiumLastRound", rowsOf([600, 590, 400]))) === "Sam takes it in the last round", "last round: the winner");
check(text(cap("podiumDominant", rowsOf([800, 500, 400]))) === "Sam wins by 300", "dominant: the margin");
check(text(K.captionFor("newLeader", rowsOf([400, 300, 350]), { mySlot: 3 })) === "Sam takes the lead", "new leader: the new leader");
const placings = rowsOf([300, 500, 100], [{ points: 25 }, { points: 20 }, { points: 5 }]).map((r) => ({ ...r, position: r.slot === 1 ? 1 : r.slot === 2 ? 2 : 3 }));
check(text(cap("standingsPull", placings)) === "Sam is 5 points clear", `placings: the gap in placing points (${text(cap("standingsPull", placings))})`);
check(cap("duelDominant", rowsOf([500, 300, 100])) === null && cap("duelLastRound", rowsOf([500, 300, 100])) === null, "two-player final moments: no caption");
check(cap("standingsTight", rowsOf([300, 296])) === null, "a room of two: no caption");
const allText = ["standingsPerfect", "standingsTight", "standingsPull", "standingsFinal", "podiumLastRound", "podiumDominant", "newLeader"]
  .map((m) => text(cap(m as Parameters<typeof K.captionFor>[0], rowsOf([500, 340, 100], [{ roundScore: 200 }]))) ?? "")
  .join(" ");
check(!allText.includes("…") && !allText.includes("..."), "no ellipsis in any caption");

/* ------------------------------------------------------------------ 2. showing one */
const shown: { parts: Part[]; holdMs: number }[] = [];
window.addEventListener(K.COMMENTARY_CAPTION_EVENT, (e) => shown.push((e as CustomEvent).detail));
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
C.resetCommentaryMemory();
sound.setAnnouncerOn(true);
check(settings.readSoundSettings().commentator === true, "the Commentator switch is on by default");
const said = C.sayCommentary("standingsPerfect", "p1", 10, () => 0, (m) => cap(m, rowsOf([500, 480, 100], [{ roundScore: 200 }])));
check(said === "voice.cm.standingsPerfect.1", `a perfect round's line is said (${said})`);
check(SOUND_MANIFEST["voice.cm.standingsPerfect.1"].url === null, "its recording isn't set yet (Duelz v3)");
await wait(40);
check(shown.length === 1 && text(shown[0]!.parts) === "Sam scores a perfect 200", "its caption shows with no recording");
check(shown[0]!.holdMs === Math.max(K.CAPTION_HOLD_MS, SOUND_MANIFEST["voice.cm.standingsPerfect.1"].ms), "held at least 2.4 s or the line's length");
C.captionNewLeader(rowsOf([400, 300, 350]), 3, 10);
await wait(40);
check(shown.length === 2 && text(shown[1]!.parts) === "Sam takes the lead", "the new leader line is captioned");
check(shown[1]!.holdMs >= K.CAPTION_HOLD_MS, "its hold is at least 2.4 s");

/* ------------------------------------------------------------------ 3. the switch */
C.resetCommentaryMemory();
sound.setCommentatorOn(false);
check(JSON.parse(localStorage.getItem("duelz_sound_settings_v2") ?? "{}").commentator === false, "the switch is stored on the device");
check(!sound.isCommentatorOn(), "Commentator off: off");
check(C.sayCommentary("standingsTight", "s1", 10, () => 0, ["x"]) === null, "Commentator off: no line");
C.captionNewLeader(rowsOf([400, 300, 350]), 3, 10);
await wait(40);
check(shown.length === 2, "Commentator off: no captions, new leader's included");
sound.setCommentatorOn(true);
check(sound.isCommentatorOn(), "Commentator on again: on");
sound.setAnnouncerOn(false);
check(!sound.isCommentatorOn(), "the Announcer switch silences the commentator too");
check(C.sayCommentary("standingsTight", "s2", 10, () => 0, ["x"]) === null, "Announcer off: no commentator line");
sound.setAnnouncerOn(true);

/* ------------------------------------------------------------------ 4. the panel */
const React = await import("react");
const { createRoot } = await import("react-dom/client");
const { act } = await import("react");
const { CommentaryCaption } = await import("../src/components/duel/CommentaryCaption");
const host = document.createElement("div");
document.body.appendChild(host);
const root = createRoot(host as unknown as Element);
const looks = new Map([[1, { colour: 4, icon: null }]]);
await act(async () => root.render(React.createElement(CommentaryCaption, { looks })));
check(host.innerHTML === "", "nothing in the markup until a line plays");
await act(async () => {
  window.dispatchEvent(new CustomEvent(K.COMMENTARY_CAPTION_EVENT, { detail: { parts: [{ slot: 1, name: "Sam" }, " is 160 clear"], holdMs: 60 } }));
});
const panel = host.querySelector("[data-commentary-caption]");
check(!!panel && panel.textContent === "Sam is 160 clear", "the caption's words");
check((host.querySelector(".cm-name") as HTMLElement | null)?.getAttribute("style")?.includes("--cm-name: var(--jz-player-4)") === true, "the name in the player's colour");
check(!!host.querySelector(".cm-wave"), "a small waveform beside the words");
await act(async () => wait(400));
check(host.innerHTML === "", "gone after the hold");
await act(async () => root.unmount());

const standings = readFileSync("src/components/duel/Standings.tsx", "utf8");
const podium = readFileSync("src/components/duel/Podium.tsx", "utf8");
check(/<ContinueFooter above=\{<CommentaryCaption looks=\{looks\} \/>\}/.test(standings), "Standings draws the caption above its footer");
check(/<RoomFooter className="mt-auto" above=\{<CommentaryCaption looks=\{looks\} \/>\}>/.test(podium), "Podium draws the caption above its footer");
check(!readFileSync("src/components/duel/FinalResult.tsx", "utf8").includes("CommentaryCaption"), "the two-player final has no caption (rooms of 3 or more)");
check(/if \(isNewLeader\(rows\)\) captionNewLeader\(rows, mySlot\);/.test(standings), "Standings captions the new leader line");

if (failures.length) {
  console.log(`FAIL commentary-caption-check: ${failures.length} failed (${passes} passed)`);
  for (const f of failures) console.log(`  - ${f}`);
  process.exit(1);
}
console.log(`PASS commentary-caption-check: ${passes} passed`);
process.exit(0);

/**
 * ui-sounds-check (Lane D, 29 Nov 2026; docs/sound-cues/ui-sounds.md): the five UI sounds (shared.ui.tap / on / off /
 * confirm / error), their files and the rules of src/lib/sound/uiSounds.ts, in happy-dom with no audio.
 *
 *  1. The files: five slots in the manifest, each file a mono 44.1 kHz MP3 with the gapless tag, 500 ms or less and
 *     7 KB or less (Joe's picks of 5 Dec 2026 replaced the synthesised 150 ms / 4 KB placeholders), quiet (the slot plays it at 55 % or less), in the `core` group; the gallery's figures
 *     (laneDSounds.ts) match the files and the manifest; ui-sounds.md and joe-sound-list.md name every slot and file.
 *  2. Which sound: a plain control taps; a gold button confirms; a switch says on or off by the state it moves to; a
 *     chip that is only selected (aria-pressed) taps; a link taps.
 *  3. Where it is silent: inside game art, in a game's play area, a disabled control, a click from the keyboard,
 *     `data-no-ui-sound`, and anything that isn't a control.
 *  4. Never doubled: a press that makes another effect sound (a sheet's open, Ready's lock, a game's cue) gets no tap
 *     sound; a UI sound itself never counts as that other effect.
 *  5. The error toast sounds once as it appears; an info toast never.
 *
 *   bun scripts/ui-sounds-check.tsx
 */
import { existsSync, readFileSync, statSync } from "node:fs";
import { Window } from "happy-dom";

const failures: string[] = [];
let passes = 0;
function check(ok: boolean, message: string): void {
  if (ok) passes++;
  else failures.push(message);
}

/* ------------------------------------------------------------------ happy-dom */
const win = new Window({ url: "https://joulz.uk/" });
for (const key of ["window", "document", "navigator", "HTMLElement", "Element", "Node", "Event", "CustomEvent", "MouseEvent", "localStorage", "sessionStorage", "location", "MutationObserver"]) {
  const value = (win as unknown as Record<string, unknown>)[key];
  const bind = typeof value === "function" && !/^[A-Z]/.test(key);
  Object.defineProperty(globalThis, key, { configurable: true, writable: true, value: bind ? (value as (...a: unknown[]) => unknown).bind(win) : value });
}
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const { SOUND_MANIFEST } = await import("../src/lib/fx/manifest");
const { readMp3Gapless } = await import("../src/lib/mp3Gapless");
const { soundSlotGroup, noteEffectStart } = await import("../src/lib/sound");
const ui = await import("../src/lib/sound/uiSounds");
const { LANE_D_SOUNDS } = await import("../src/lib/sound/laneDSounds");

/* ------------------------------------------------------------------ 1. the files */
const KINDS = ["tap", "on", "off", "confirm", "error"] as const;
const manifest = SOUND_MANIFEST as Record<string, { url: string | null; ms: number; volume?: number; channel: string; gapMs?: number } | undefined>;
const uiDoc = readFileSync("docs/sound-cues/ui-sounds.md", "utf8");
const joeList = readFileSync("docs/sound-cues/joe-sound-list.md", "utf8");
for (const kind of KINDS) {
  const slot = `shared.ui.${kind}`;
  const entry = manifest[slot];
  check(!!entry && entry.channel === "effects", `${slot}: an effects slot`);
  check(ui.UI_SOUND_SLOTS[kind] === slot, `${slot}: UI_SOUND_SLOTS names it`);
  check(soundSlotGroup(slot) === "core", `${slot}: in the core group (the first tap fetches it)`);
  const file = `public/sounds/${slot}.mp3`;
  check(entry?.url === `/sounds/${slot}.mp3` && existsSync(file), `${slot}: its file is set and in public/sounds`);
  if (!entry || !existsSync(file)) continue;
  const bytes = readFileSync(file);
  const tag = readMp3Gapless(bytes);
  let at = 0;
  while (at < bytes.length - 4 && !(bytes[at] === 0xff && (bytes[at + 1]! & 0xe0) === 0xe0)) at++;
  check(!!tag && tag.sampleRate === 44100, `${slot}: a tagged 44.1 kHz MP3`);
  check(bytes[at + 3]! >> 6 === 3, `${slot}: mono`);
  if (tag) {
    const exactMs = ((tag.frames * tag.frameSamples - tag.delay - tag.padding) / tag.sampleRate) * 1000;
    check(exactMs <= 500, `${slot}: ${Math.round(exactMs)} ms, over 500 ms`);
    check(Math.abs(exactMs - entry.ms) <= 30, `${slot}: manifest ms ${entry.ms} is ${Math.round(exactMs)} ms in the file`);
  }
  check(statSync(file).size <= 7168, `${slot}: ${statSync(file).size} B, over 7 KB`);
  check((entry.volume ?? 1) <= 0.55, `${slot}: plays at ${entry.volume} (quiet: 0.55 or less)`);
  check(!!entry.gapMs && entry.gapMs >= 40, `${slot}: a play cap so mashing never stutters`);
  const gallery = LANE_D_SOUNDS.find((s) => s.slot === slot);
  check(!!gallery && gallery.ms === entry.ms && gallery.bytes === statSync(file).size && gallery.file === `${slot}.mp3`, `${slot}: the gallery's figures match the file and the manifest`);
  check(uiDoc.includes(`\`${slot}\``), `${slot}: in ui-sounds.md`);
  check(joeList.includes(`\`${slot}.mp3\``) && joeList.includes(`\`${slot}\``), `${slot}: in joe-sound-list.md`);
}
check(LANE_D_SOUNDS.filter((s) => s.group === "UI sounds").length === 5, "the gallery lists the five UI sounds");

/* ------------------------------------------------------------------ 2–4. the listener */
const played: string[] = [];
ui.setUiSoundPlayer((kind) => played.push(kind));
ui.installUiSounds();
ui.installUiSounds(); // idempotent: never two listeners

const doc = (globalThis as unknown as { document: Document }).document;
doc.body.innerHTML = `
  <main>
    <button id="plain">Settings</button>
    <button id="gold" data-variant="gold">Create a room</button>
    <button id="switch-off" role="switch" aria-checked="false">Haptics</button>
    <button id="switch-on" role="switch" aria-checked="true">Sound</button>
    <button id="chip" aria-pressed="false">Retro</button>
    <button id="chip-on" aria-pressed="true">Sports</button>
    <a id="link" href="/more">More</a>
    <button id="tab" role="tab">Games</button>
    <button id="disabled" disabled>Nope</button>
    <button id="no" data-no-ui-sound>Quiet</button>
    <div data-no-ui-sound><button id="no-inner">Quiet inner</button></div>
    <div data-game-arena><button id="art">Cell</button></div>
    <div class="game-screen"><div class="board"><button id="play-area">Tile</button></div>
      <div data-game-frame-header><button id="frame-help">?</button></div></div>
    <div id="text">just text</div>
  </main>`;
const byId = (id: string) => doc.getElementById(id)!;
const wait = () => new Promise<void>((resolve) => setTimeout(resolve, 15));
async function tap(id: string, detail = 1): Promise<string[]> {
  played.length = 0;
  byId(id).dispatchEvent(new (globalThis as unknown as { MouseEvent: typeof MouseEvent }).MouseEvent("click", { bubbles: true, detail }));
  await wait();
  return [...played];
}
const sounds = async (id: string, detail?: number) => (await tap(id, detail)).join(",");

check((await sounds("plain")) === "tap", "a plain button taps");
check((await sounds("gold")) === "confirm", "a gold button confirms");
check((await sounds("switch-off")) === "on", "a switch that is off plays on");
check((await sounds("switch-on")) === "off", "a switch that is on plays off");
check((await sounds("chip")) === "tap", "a selected-only chip taps (never on)");
check((await sounds("chip-on")) === "tap", "re-tapping the chosen chip taps (never off)");
check((await sounds("link")) === "tap", "a link taps");
check((await sounds("tab")) === "tap", "a tab taps");
check((await sounds("frame-help")) === "tap", "a game screen's header chrome taps");
for (const [id, why] of [
  ["disabled", "a disabled control"],
  ["no", "data-no-ui-sound"],
  ["no-inner", "inside data-no-ui-sound"],
  ["art", "inside game art"],
  ["play-area", "a game's play area"],
  ["text", "something that isn't a control"],
] as const)
  check((await sounds(id)) === "", `${why} is silent`);
check((await sounds("plain", 0)) === "", "a click from the keyboard or a script (detail 0) is silent");

// 4. Never doubled: a press that starts another effect gets no tap sound.
{
  const button = byId("gold");
  const own = () => noteEffectStart("lock"); // Ready's `lock`, a sheet's open, a game's cue…
  button.addEventListener("click", own);
  check((await sounds("gold")) === "", "a press that plays its own sound gets no UI sound");
  button.removeEventListener("click", own);
  const quietUi = () => noteEffectStart("shared.ui.tap");
  button.addEventListener("click", quietUi);
  check((await sounds("gold")) === "confirm", "a UI sound never counts as another effect");
  button.removeEventListener("click", quietUi);
  noteEffectStart("lock"); // an older effect, before the press
  await wait();
  check((await sounds("plain")) === "tap", "an effect from before the press doesn't silence it");
}

/* ------------------------------------------------------------------ 5. the error toast */
{
  const React = await import("react");
  const { createRoot } = await import("react-dom/client");
  const { Toast } = await import("../src/design/components/Toast");
  const host = doc.createElement("div");
  doc.body.appendChild(host);
  const root = createRoot(host);
  played.length = 0;
  await React.act(async () => root.render(React.createElement(Toast, { tone: "info" }, "Saved")));
  check(played.length === 0, "an info toast is silent");
  await React.act(async () => root.render(React.createElement(Toast, { tone: "error" }, "Couldn’t save")));
  check(played.join(",") === "error", "an error toast plays the error sound once");
  await React.act(async () => root.render(React.createElement(Toast, { tone: "error" }, "Couldn’t save it again")));
  check(played.join(",") === "error", "an error toast re-rendered with new text doesn't sound again");
  await React.act(async () => root.unmount());
}

// The real player, with no audio context (a check, a server): silent and never throws.
ui.setUiSoundPlayer(null);
let threw = false;
try {
  for (const kind of KINDS) ui.playUiSound(kind);
} catch {
  threw = true;
}
check(!threw, "the real player with no audio is silent and never throws");

if (failures.length) {
  console.error(`FAIL ui-sounds-check: ${failures.length} failed (${passes} passed)`);
  for (const f of failures) console.error(`  - ${f}`);
  process.exit(1);
}
console.log(`PASS ui-sounds-check (${passes} assertions)`);
process.exit(0);

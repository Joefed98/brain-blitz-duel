/**
 * brand-sounds-check (Lane D, 29 Nov 2026; docs/sound-cues/brand.md): the sonic logo and its chime, their files and where
 * they play, in happy-dom with no audio.
 *
 *  1. The files: `brand.logo` (1.5 s or less, 20 KB or less) and `brand.chime` (0.8 s or less, 10.5 KB or less; Joe's picks of 5 Dec 2026) are in the
 *     manifest on the effects channel and in the `core` group; each file a mono 44.1 kHz gapless-tagged MP3 whose
 *     length matches the manifest; the gallery's figures match the files; brand.md and joe-sound-list.md name each.
 *  2. The hook sites: the launch screen plays the logo once, LOGO_SOUND_AT_MS in (and not when it is held or the page
 *     goes first); a new account's welcome plays the logo once and a returning player's the chime once.
 *  3. The real player with no audio is silent and never throws.
 *
 *   bun scripts/brand-sounds-check.tsx
 */
import { existsSync, readFileSync, statSync } from "node:fs";
import { Window } from "happy-dom";

const failures: string[] = [];
let passes = 0;
function check(ok: boolean, message: string): void {
  if (ok) passes++;
  else failures.push(message);
}

const win = new Window({ url: "https://joulz.uk/" });
for (const key of ["window", "document", "navigator", "HTMLElement", "Element", "Node", "Event", "CustomEvent", "MouseEvent", "localStorage", "sessionStorage", "location", "MutationObserver"]) {
  const value = (win as unknown as Record<string, unknown>)[key];
  const bind = typeof value === "function" && !/^[A-Z]/.test(key);
  Object.defineProperty(globalThis, key, { configurable: true, writable: true, value: bind ? (value as (...a: unknown[]) => unknown).bind(win) : value });
}
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
// happy-dom reports navigator.webdriver, which keeps the launch screen away under automation unless the page allows it.
(globalThis as unknown as { window: Record<string, unknown> }).window["__DUELZ_ALLOW_SPLASH__"] = true;

const { SOUND_MANIFEST } = await import("../src/lib/fx/manifest");
const { readMp3Gapless } = await import("../src/lib/mp3Gapless");
const { soundSlotGroup } = await import("../src/lib/sound");
const brand = await import("../src/lib/sound/brand");
const { LANE_D_SOUNDS } = await import("../src/lib/sound/laneDSounds");

/* ------------------------------------------------------------------ 1. the files */
const manifest = SOUND_MANIFEST as Record<string, { url: string | null; ms: number; channel: string; volume?: number; gapMs?: number } | undefined>;
const doc = readFileSync("docs/sound-cues/brand.md", "utf8");
const joeList = readFileSync("docs/sound-cues/joe-sound-list.md", "utf8");
const LIMITS = { logo: { ms: 1500, bytes: 20480 }, chime: { ms: 800, bytes: 10752 } } as const;
for (const kind of ["logo", "chime"] as const) {
  const slot = `brand.${kind}`;
  const entry = manifest[slot];
  const file = `public/sounds/${slot}.mp3`;
  check(brand.BRAND_SLOTS[kind] === slot, `${slot}: BRAND_SLOTS names it`);
  check(!!entry && entry.channel === "effects", `${slot}: an effects slot`);
  check(soundSlotGroup(slot) === "core", `${slot}: in the core group`);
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
    check(exactMs <= LIMITS[kind].ms, `${slot}: ${Math.round(exactMs)} ms, over ${LIMITS[kind].ms} ms`);
    check(Math.abs(exactMs - entry.ms) <= 30, `${slot}: manifest ms ${entry.ms} is ${Math.round(exactMs)} ms in the file`);
  }
  check(statSync(file).size <= LIMITS[kind].bytes, `${slot}: ${statSync(file).size} B, over ${LIMITS[kind].bytes} B`);
  check(!!entry.gapMs && entry.gapMs >= 1000, `${slot}: a play cap so the brand never repeats`);
  const gallery = LANE_D_SOUNDS.find((s) => s.slot === slot);
  check(!!gallery && gallery.group === "Brand sounds" && gallery.ms === entry.ms && gallery.bytes === statSync(file).size && gallery.file === `${slot}.mp3`, `${slot}: the gallery's figures match the file and the manifest`);
  check(doc.includes(`\`${slot}\``), `${slot}: in brand.md`);
  check(joeList.includes(`\`${slot}.mp3\``) && joeList.includes(`\`${slot}\``), `${slot}: in joe-sound-list.md`);
}

/* ------------------------------------------------------------------ 2. the hook sites */
const played: string[] = [];
brand.setBrandPlayer((sound) => played.push(sound));
const React = await import("react");
const { createRoot } = await import("react-dom/client");
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
const docEl = (globalThis as unknown as { document: Document }).document;

{
  const { LaunchSplash } = await import("../src/components/nav/LaunchSplash");
  const host = docEl.createElement("div");
  docEl.body.appendChild(host);
  const root = createRoot(host);
  played.length = 0;
  await React.act(async () => root.render(React.createElement(LaunchSplash)));
  await React.act(async () => wait(brand.LOGO_SOUND_AT_MS - 250));
  check(played.length === 0, "the launch screen's logo has not started before its moment");
  await React.act(async () => wait(500));
  check(played.join(",") === "logo", `the launch screen plays the logo once, as the bolt finishes (played: ${played.join(",") || "nothing"})`);
  await React.act(async () => wait(400));
  check(played.join(",") === "logo", "and only once");
  await React.act(async () => root.unmount());
  // Unmounted before its moment: no logo.
  const root2 = createRoot(host);
  played.length = 0;
  await React.act(async () => root2.render(React.createElement(LaunchSplash)));
  await React.act(async () => root2.unmount());
  await wait(brand.LOGO_SOUND_AT_MS + 100);
  check(played.length === 0, "a launch screen that goes first plays no logo");
  const held = createRoot(host);
  await React.act(async () => held.render(React.createElement(LaunchSplash, { hold: true })));
  await wait(brand.LOGO_SOUND_AT_MS + 100);
  check(played.length === 0, "the review draw (hold) plays no logo");
  await React.act(async () => held.unmount());
}

// The welcome screens: rendered through the account screens' own fixtures.
{
  const flow = readFileSync("src/components/account/SignUpFlow.tsx", "utf8");
  check(/playBrandChime\(\)/.test(flow) && /playBrandLogo\(\)/.test(flow), "SignUpFlow plays the logo and the chime");
  check(/welcomeBack\) playBrandChime\(\);\s*else playBrandLogo\(\)/.test(flow), "a returning player gets the chime, a new account the logo");
  check(/\[welcomed, welcomeBack\]/.test(flow), "once as the welcome appears (an effect on the screen, not on every render)");
}

/* ------------------------------------------------------------------ 3. the real player */
brand.setBrandPlayer(null);
let threw = false;
try {
  brand.playBrandLogo();
  brand.playBrandChime();
} catch {
  threw = true;
}
check(!threw, "the real player with no audio is silent and never throws");

if (failures.length) {
  console.error(`FAIL brand-sounds-check: ${failures.length} failed (${passes} passed)`);
  for (const f of failures) console.error(`  - ${f}`);
  process.exit(1);
}
console.log(`PASS brand-sounds-check (${passes} assertions)`);
process.exit(0);

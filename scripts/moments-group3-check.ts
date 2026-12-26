/**
 * moments-group3-check (Lane D, 5 Dec 2026; docs/sound-cues/moments-group3.md, docs/sound-picks-dec-2026/moments.md): the 21
 * slots Joe's picks gave the app-chrome moments (sheets, shop, friends, sign-up, onboarding, notifications, offline, the error
 * screen), proved without a browser.
 *
 *  1. Each slot is in the manifest (via src/lib/fx/moments/group3.ts) on the effects channel with `frequency` 0 and its own
 *     file `/sounds/<slot>.mp3`; the file exists, is a mono 44.1 kHz gapless-tagged MP3 and its exact length equals `ms`;
 *     the slot sits in the `core` group and is named in docs/sound-cues/moments-group3.md.
 *  2. Each slot is played from the one place its moment is drawn (a source assertion on that file), and from nowhere else.
 *  3. The one-sound-a-moment rules in source: the room settings sheet and the save-progress prompt's sheet are `quiet`,
 *     the Sheet plays on open and, unless another effect has just started, on close; the shop's purchase sounds play
 *     before the sheet closes; the offline sound never plays over a game screen.
 *
 *   bun scripts/moments-group3-check.ts
 */
import { existsSync, readFileSync } from "node:fs";
import { GROUP3_MOMENTS } from "../src/lib/fx/moments/group3";
import { SOUND_MANIFEST } from "../src/lib/fx/manifest";
import { readMp3Gapless } from "../src/lib/mp3Gapless";
import { soundSlotGroup } from "../src/lib/sound";

const failures: string[] = [];
let passes = 0;
function check(ok: boolean, message: string): void {
  if (ok) passes++;
  else failures.push(message);
}
const read = (file: string) => readFileSync(file, "utf8");

/** Every slot and the files that may play it. */
const SITES: Record<string, string[]> = {
  "moment.ui.sheet": ["src/design/components/Sheet.tsx"],
  "moment.ui.copied": ["src/components/share/ShareResultButton.tsx"],
  "moment.ui.error": [
    "src/components/shop/ShopConfirm.tsx",
    "src/components/shop/BundleSheet.tsx",
    "src/components/shop/CoinPacks.tsx",
    "src/components/pass/PassScreen.tsx",
    "src/components/account/SignUpFlow.tsx",
    "src/components/account/AccountSettings.tsx",
  ],
  "moment.friends.notice": ["src/components/friends/FriendsScreens.tsx"],
  "moment.shop.backInShop": ["src/components/shop/ShopBackNotice.tsx"],
  "moment.account.codeSent": ["src/components/account/SignUpFlow.tsx"],
  "moment.account.savePrompt": ["src/components/account/SaveProgress.tsx"],
  "moment.onboarding.swipe": ["src/components/welcome/useWelcome.tsx"],
  "moment.customise.title": ["src/routes/customise.tsx"],
  "moment.customise.saved": ["src/routes/customise.tsx"],
  "moment.customise.refused": ["src/routes/customise.tsx"],
  "moment.pass.premium": ["src/components/pass/PassScreen.tsx"],
  "moment.pass.joules": ["src/components/pass/JoulesLine.tsx"],
  "moment.shop.itemBought": ["src/components/shop/ShopFront.tsx"],
  "moment.shop.bundleBought": ["src/components/shop/ShopFront.tsx"],
  "moment.shop.coinPack": ["src/components/shop/ShopFront.tsx"],
  "moment.plus.perk": ["src/components/plus/PlusPart.tsx"],
  "moment.tournament.entered": ["src/components/tournaments/TournamentEvent.tsx"],
  "moment.push.ask": ["src/components/push/NotificationAsk.tsx"],
  "moment.offline.change": ["src/lib/offline/install.ts"],
  "moment.error.screen": ["src/components/app/AppErrorScreen.tsx"],
};

const manifest = SOUND_MANIFEST as Record<string, { channel: string; frequency: number; ms: number; url: string | null } | undefined>;
const doc = read("docs/sound-cues/moments-group3.md");
const slots = Object.keys(GROUP3_MOMENTS);
check(slots.length === Object.keys(SITES).length, `group3.ts has ${slots.length} slots, the check lists ${Object.keys(SITES).length}`);

/* ------------------------------------------------------------------ 1. the files */
for (const slot of slots) {
  const entry = manifest[slot];
  const file = `public/sounds/${slot}.mp3`;
  check(!!entry && entry.channel === "effects" && entry.frequency === 0, `${slot}: an effects slot with frequency 0 in the manifest`);
  check(entry?.url === `/sounds/${slot}.mp3`, `${slot}: its own file is set`);
  check(existsSync(file), `${slot}: ${file} exists`);
  check(soundSlotGroup(slot) === "core", `${slot}: in the core group`);
  check(doc.includes(`\`${slot}\``), `${slot}: in moments-group3.md`);
  if (!entry || !existsSync(file)) continue;
  const bytes = readFileSync(file);
  const tag = readMp3Gapless(bytes);
  check(!!tag && tag.sampleRate === 44100, `${slot}: a gapless-tagged 44.1 kHz MP3`);
  let at = 0;
  while (at < bytes.length - 4 && !(bytes[at] === 0xff && (bytes[at + 1]! & 0xe0) === 0xe0)) at++;
  check(bytes[at + 3]! >> 6 === 3, `${slot}: mono`);
  if (tag) {
    const exact = ((tag.frames * tag.frameSamples - tag.delay - tag.padding) / tag.sampleRate) * 1000;
    check(Math.abs(exact - entry.ms) < 1, `${slot}: manifest ms ${entry.ms} is ${exact.toFixed(1)} ms in the file`);
  }
}

/* ------------------------------------------------------------------ 2. where each plays */
const allSources = new Map<string, string>();
for (const files of Object.values(SITES)) for (const f of files) if (!allSources.has(f)) allSources.set(f, read(f));
for (const [slot, files] of Object.entries(SITES)) {
  for (const file of files) check(allSources.get(file)!.includes(`"${slot}"`), `${slot}: played from ${file}`);
  // Nowhere else in src (the manifest file apart).
  const { execSync } = await import("node:child_process");
  const hits = execSync(`grep -rlF '"${slot}"' src --include=*.ts --include=*.tsx || true`, { encoding: "utf8" })
    .split("\n")
    .filter((f) => f && f !== "src/lib/fx/moments/group3.ts");
  const extra = hits.filter((f) => !files.includes(f));
  check(extra.length === 0, `${slot}: also named in ${extra.join(", ")}`);
}

/* ------------------------------------------------------------------ 3. one sound a moment */
const sheet = allSources.get("src/design/components/Sheet.tsx")!;
check(/quiet\?: boolean/.test(sheet) && /if \(quiet \|\| !open\) return;/.test(sheet), "Sheet: a `quiet` prop that skips both sounds");
check(/effectStartedSince\(effectNow\(\) - \d+\)/.test(sheet), "Sheet: the close is quiet when another effect has just started");
check(/<Sheet[\s\S]{0,260}?\bquiet\b/.test(read("src/components/duel/RoomSettingsSheet.tsx")), "RoomSettingsSheet: quiet (the room settings moment has its own sound)");
const save = allSources.get("src/components/account/SaveProgress.tsx")!;
check(/quiet\s*\/>/.test(save) && /quiet=\{quiet\}/.test(save), "SaveProgress: the prompt's sheet is quiet; the guest's own offer keeps the sheet sound");
const shop = allSources.get("src/components/shop/ShopFront.tsx")!;
const idx = (needle: string) => shop.indexOf(needle);
check(idx('playCueSlot("moment.shop.bundleBought")') < idx("setBundleOpen(false);\n    await reload()"), "ShopFront: the bundle's sound plays before its sheet closes");
check(/await reload\(\);[^]{0,260}?playCueSlot\("moment\.shop\.itemBought"\);\s*return null;/.test(shop), "ShopFront: the item sound plays as the confirm sheet is handed back");
check(/\[data-game-stage\], \[data-arcade-play\]/.test(allSources.get("src/lib/offline/install.ts")!), "install.ts: the offline sound never plays over a game screen");
check(/gapMs: 1000/.test(read("src/lib/fx/moments/group3.ts").split("\n").find((l) => l.includes('"moment.offline.change"')) ?? ""), "moment.offline.change: a play cap");
// A hook of our own: only plays for a truthy value.
const hook = read("src/lib/sound/momentCue.ts");
check(/if \(value\) playCueSlot\(slot\)/.test(hook), "useCueWhen plays only for a truthy value");

if (failures.length) {
  console.error(`FAIL moments-group3-check: ${failures.length} failed, ${passes} passed`);
  for (const f of failures) console.error("  - " + f);
  process.exit(1);
}
console.log(`moments-group3-check: ${passes} checks passed`);

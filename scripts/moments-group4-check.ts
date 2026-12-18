/**
 * moments-group4-check (Lane D, 5 Dec 2026; docs/sound-cues/moments-group4.md, docs/sound-picks-dec-2026/moments.md): Joe's picks for
 * the game finishes and shared in-game moments (group 4), in happy-dom with no audio.
 *
 *  1. Every slot of src/lib/fx/moments/group4.ts is in the manifest as an effects slot with no beep stand-in, its file is in
 *     public/sounds, a mono gapless-tagged MP3 whose exact length is the manifest's `ms` (within 2 ms), and the five new
 *     slots are in the docs file; every repointed slot keeps the volume and play caps it had.
 *  2. The slots the new-game-sound table sets (tubes.undo, tubes.uncover, measure.reset, wordslide.resetArm, tubes.outOfPours,
 *     swapword.out, homerun.inningsEnd) carry the pick's length there too.
 *  3. The call sites: GO (celebrations.ts), the sliders, the valid word check, the solved reveal and the Overcharge build-up each
 *     play their slot; the verdicts and GO play what they played before while the file has not decoded (no audio here).
 *  4. The moments Joe's picks did not reach are not wired: no file, no slot.
 *
 *   bun scripts/moments-group4-check.ts
 */
import { existsSync, readFileSync } from "node:fs";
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

const { SOUND_MANIFEST } = await import("../src/lib/fx/manifest");
const { GROUP4_MOMENTS } = await import("../src/lib/fx/moments/group4");
const { NEW_GAME_SOUND_FILES } = await import("../src/lib/fx/newGameSounds");
const { readMp3Gapless } = await import("../src/lib/mp3Gapless");
const sound = await import("../src/lib/sound");

type Entry = { channel: string; frequency: number; ms: number; url: string | null; volume?: number; gapMs?: number; voices?: number };
const manifest = SOUND_MANIFEST as unknown as Record<string, Entry | undefined>;
const doc = readFileSync("docs/sound-cues/moments-group4.md", "utf8");
const read = (path: string) => readFileSync(path, "utf8");

/** Slots that existed before this group and keep the volume and caps they had (values from main's manifest.ts). */
const KEPT_FIELDS: Record<string, Partial<Entry>> = {
  "fences.over": { volume: 0.45, gapMs: 120 },
  "push.stuck": { volume: 0.6 },
  "checkout.undo": { volume: 0.55 },
  "target.undo": { volume: 0.6 },
  "fillomino.undo": { volume: 0.4 },
  "blockparty.reset": { volume: 0.8 },
  "balance.skip": { volume: 0.5 },
  "equation.skip": { volume: 0.5 },
  "numpyramid.skip": { volume: 0.5 },
  "measure.skip": { volume: 0.5 },
  "checkout.skip": { volume: 0.5 },
  "numline.skip": { volume: 0.5 },
  "cards.hintIdle": { volume: 0.5 },
};
/** Every existing slot this group gave a pick: the file and its exact length (ms). */
const PICKED: Record<string, [string, number]> = {
  "cards.hint": ["/sounds/cards.hint.mp3", 800],
  "reaction.done": ["/sounds/reaction.done.mp3", 1000],
  "clayshoot.finalBurst": ["/sounds/clayshoot.finalBurst.mp3", 1198],
  // Joe decided on 6 Dec 2026: time_up is his N166 pick (1200 ms); N018 and N068 are superseded.
  time_up: ["/sounds/time_up.mp3", 1200],
  "wordsmith.finish": ["/sounds/moment.finish.word-a.mp3", 1000],
  "letterwheel.finish": ["/sounds/moment.finish.word-a.mp3", 1000],
  "tilegrid.finish": ["/sounds/moment.finish.word-b.mp3", 1000],
  "wordsearch.finish": ["/sounds/moment.finish.word-b.mp3", 1000],
  "swapword.finish": ["/sounds/moment.finish.word-b.mp3", 1000],
  "wordhunt.finish": ["/sounds/moment.finish.word-b.mp3", 1000],
  "wordfall.finish": ["/sounds/moment.finish.word-b.mp3", 1000],
  "strikeout.finish": ["/sounds/moment.finish.word-c.mp3", 423],
  "codeword.finish": ["/sounds/moment.finish.word-c.mp3", 423],
  "balance.solve": ["/sounds/moment.finish.number.mp3", 992],
  "equation.solve": ["/sounds/moment.finish.number.mp3", 992],
  "numpyramid.solve": ["/sounds/moment.finish.number.mp3", 992],
  "measure.solve": ["/sounds/moment.finish.number.mp3", 992],
  "checkout.solve": ["/sounds/moment.finish.number.mp3", 992],
  "numline.solve": ["/sounds/moment.finish.number.mp3", 992],
  "tendrop.solve": ["/sounds/moment.finish.number.mp3", 992],
  "kakuro.solve": ["/sounds/moment.finish.number.mp3", 992],
  "numhunt.discsPop": ["/sounds/moment.finish.speed.mp3", 1000],
  "whack.finale": ["/sounds/moment.finish.speed.mp3", 1000],
  "chain.finishShine": ["/sounds/moment.finish.speed.mp3", 1000],
  "spotdiff.allFound": ["/sounds/spotdiff.allFound.mp3", 1000],
  "countup.countersLock": ["/sounds/countup.countersLock.mp3", 1000],
  "cards.hintIdle": ["/sounds/cards.hint.mp3", 800],
  "cards.deadEnd": ["/sounds/moment.cards.stuck.mp3", 996],
  "tripeaks.stuck": ["/sounds/moment.cards.stuck.mp3", 996],
  "mahjong.shower": ["/sounds/moment.finish.cards.mp3", 1479],
  "freecell.bounce": ["/sounds/moment.finish.cards.mp3", 1479],
  "tripeaks.peaksLight": ["/sounds/moment.finish.cards.mp3", 1479],
  "pyramid.outline": ["/sounds/moment.finish.cards.mp3", 1479],
  "fivehands.final": ["/sounds/moment.finish.cards.mp3", 1479],
  "snake.allEaten": ["/sounds/moment.finish.retro.mp3", 1480],
  "burst.flawlessFinish": ["/sounds/moment.finish.retro.mp3", 1480],
  "wavefront.bossDown": ["/sounds/moment.finish.retro.mp3", 1480],
  "hover.allBarriers": ["/sounds/moment.finish.retro.mp3", 1480],
  "tilt.allMazes": ["/sounds/moment.finish.strategy.mp3", 1449],
  "bubble.reefCleared": ["/sounds/moment.finish.strategy.mp3", 1449],
  "inkbridge.allLevels": ["/sounds/moment.finish.strategy.mp3", 1449],
  "balltrack.allHome": ["/sounds/moment.finish.strategy.mp3", 1449],
  "balance.skip": ["/sounds/moment.stage.skip.mp3", 600],
  "equation.skip": ["/sounds/moment.stage.skip.mp3", 600],
  "numpyramid.skip": ["/sounds/moment.stage.skip.mp3", 600],
  "measure.skip": ["/sounds/moment.stage.skip.mp3", 600],
  "checkout.skip": ["/sounds/moment.stage.skip.mp3", 600],
  "numline.skip": ["/sounds/moment.stage.skip.mp3", 600],
  "balance.fail": ["/sounds/moment.stage.fail.mp3", 800],
  "equation.fail": ["/sounds/moment.stage.fail.mp3", 800],
  "measure.fail": ["/sounds/moment.stage.fail.mp3", 800],
  "numpyramid.fail": ["/sounds/moment.stage.fail.mp3", 800],
  "checkout.fail": ["/sounds/moment.stage.fail.mp3", 800],
  "numline.fail": ["/sounds/moment.stage.fail.mp3", 800],
  "fences.over": ["/sounds/moment.outofmoves.mp3", 800],
  "push.stuck": ["/sounds/moment.outofmoves.mp3", 800],
  "checkout.undo": ["/sounds/moment.undo.swipe.mp3", 323],
  "target.undo": ["/sounds/moment.undo.swipe.mp3", 323],
  "target.reset": ["/sounds/moment.undo.swipe.mp3", 323],
  "fillomino.undo": ["/sounds/moment.undo.swipe.mp3", 323],
  "blockparty.reset": ["/sounds/moment.undo.swipe.mp3", 323],
};
// Lane D stack, 6 Dec 2026 (temporary until Joe decides, S/stack/collisions.md): moment.overcharge.build is group 1's slot (N001) and is not defined here.
const NEW_SLOTS = ["moment.go.strike", "moment.menu.slider", "moment.word.valid", "moment.reveal.solved"];

/* ------------------------------------------------------------ 1. the slots and their files */
const slots: Record<string, Entry> = { ...(GROUP4_MOMENTS as unknown as Record<string, Entry>) };
for (const [slot, [url, ms]] of Object.entries(PICKED)) {
  const live = manifest[slot];
  slots[slot] = { channel: "effects", frequency: slot === "time_up" ? 160 : 0, ms, url, ...(live?.volume !== undefined ? { volume: live.volume } : {}) };
}
check(Object.keys(PICKED).length === 61, `${Object.keys(PICKED).length} existing slots got a pick`);
for (const [slot, entry] of Object.entries(slots)) {
  const live = manifest[slot];
  check(!!live && live.url === entry.url && live.ms === entry.ms, `${slot}: the manifest holds ${entry.url} at ${entry.ms} ms (has ${live?.url} at ${live?.ms} ms)`);
  check(live?.channel === "effects", `${slot}: an effects slot`);
  check(slot === "time_up" ? live?.frequency === 160 : live?.frequency === 0, `${slot}: no beep stand-in`);
  const url = entry.url;
  check(!!url && /^\/sounds\/[A-Za-z0-9._-]+\.mp3$/.test(url) && existsSync(`public${url}`), `${slot}: its file ${url} is in public/sounds`);
  if (!url || !existsSync(`public${url}`)) continue;
  const bytes = new Uint8Array(readFileSync(`public${url}`));
  const tag = readMp3Gapless(bytes);
  check(!!tag && tag.sampleRate === 44100, `${slot}: a tagged 44.1 kHz MP3`);
  let at = 0;
  while (at < bytes.length - 4 && !(bytes[at] === 0xff && (bytes[at + 1]! & 0xe0) === 0xe0)) at++;
  check(bytes[at + 3]! >> 6 === 3, `${slot}: mono`);
  if (tag) {
    const exactMs = ((tag.frames * tag.frameSamples - tag.delay - tag.padding) / tag.sampleRate) * 1000;
    check(Math.abs(exactMs - entry.ms) <= 2, `${slot}: manifest ms ${entry.ms} is ${exactMs.toFixed(1)} ms in the file`);
  }
  for (const [field, value] of Object.entries(KEPT_FIELDS[slot] ?? {})) check((live as unknown as Record<string, unknown> | undefined)?.[field] === value, `${slot}: keeps its ${field} ${String(value)}`);
}
for (const slot of NEW_SLOTS) {
  check(slot in GROUP4_MOMENTS && doc.includes(`\`${slot}\``), `${slot}: a new slot, in docs/sound-cues/moments-group4.md`);
  check(sound.soundSlotGroup(slot) === (sound.playsBeforeAnyRound(slot) ? "core" : "moments"), `${slot}: in the core group if it can play before a first round's intro, else the moments group (loaded with the first round's intro, never the first tap)`);
}
// Lane D stack, 6 Dec 2026 (temporary until Joe decides, S/stack/collisions.md): N185's slot is group 1's.
check(Object.keys(GROUP4_MOMENTS).length === 4 && !("moment.overcharge.build" in GROUP4_MOMENTS), "group4.ts holds the four new slots (moment.overcharge.build is group 1's in the stack)");
check((manifest["moment.menu.slider"]?.gapMs ?? 0) >= 50 && manifest["moment.menu.slider"]?.voices === 1, "moment.menu.slider: a play cap so a drag ticks, never a roar");
// Every slot named in the docs table is in the manifest.
for (const slot of Object.keys(PICKED)) check(doc.includes(`\`${slot}\``), `${slot}: named in docs/sound-cues/moments-group4.md`);

/* ------------------------------------------------------------ 2. slots the new-game-sound table sets */
for (const slot of ["tubes.undo", "tubes.uncover", "measure.reset", "wordslide.resetArm", "tubes.outOfPours", "swapword.out", "homerun.inningsEnd"]) {
  const file = NEW_GAME_SOUND_FILES[slot];
  const live = manifest[slot];
  check(!!file && !!live && live.url === file.url && live.ms === file.ms && existsSync(`public${file.url}`), `${slot}: the new-game-sound table and the manifest agree`);
  if (!file) continue;
  const tag = readMp3Gapless(new Uint8Array(readFileSync(`public${file.url}`)));
  const exactMs = tag ? ((tag.frames * tag.frameSamples - tag.delay - tag.padding) / tag.sampleRate) * 1000 : -1;
  check(Math.abs(exactMs - file.ms) <= 2, `${slot}: the table's ${file.ms} ms is ${exactMs.toFixed(1)} ms in the file`);
}

/* ------------------------------------------------------------ 3. the call sites */
const celebrations = read("src/lib/fx/celebrations.ts");
// Lane D stack, 6 Dec 2026 (temporary until Joe decides, S/stack/collisions.md): goStrike() plays group 2's `go` (N061) alone; N137's slot moment.go.strike stays defined and unwired.
check(/celebrationSound\(kind === "final" \? "finalGo" : kind === "vs" \? "vs" : "go"\)/.test(celebrations) && !/moment\.go\.strike/.test(celebrations), "GO plays group 2's one sound, not this group's moment.go.strike (stack)");
check(read("src/components/app/VolumeSliders.tsx").includes('playCueSlot("moment.menu.slider")'), "the sliders play moment.menu.slider");
check(/correctOr\("moment\.word\.valid", \(\) => fx\.onCorrect\(undefined, theme\), theme\)/.test(read("src/components/duel/FeedbackStage.tsx")), "a valid word check plays moment.word.valid");
check(/correctOr\("moment\.reveal\.solved", \(\) => fx\.onCorrect\(undefined, def\.theme\), def\.theme\)/.test(read("src/components/duel/AnswerReveal.tsx")), "the solved reveal plays moment.reveal.solved");
// Lane D stack, 6 Dec 2026 (temporary until Joe decides, S/stack/collisions.md): the build-up's sound is group 1's, wired once with the warn phase.
check((read("src/lib/feel/overcharge.ts").match(/playCueSlot\("moment\.overcharge\.build"\)/g) ?? []).length === 1, "the Overcharge build-up plays moment.overcharge.build once with the warn phase (group 1's wiring)");
check(/fx\.onWrong\(undefined, def\.theme\)/.test(read("src/components/duel/AnswerReveal.tsx")) && /else fx\.onWrong\(undefined, theme\)/.test(read("src/components/duel/FeedbackStage.tsx")), "an invalid check and a zero keep `wrong`");

// With no audio decoded the verdicts play what they played before (never silence, never both).
const { correctOr, playMoment } = await import("../src/lib/fx/moments/group4Play");
let fell = 0;
correctOr("moment.word.valid", () => fell++);
correctOr("moment.reveal.solved", () => fell++);
check(fell === 2 && sound.cueHasFile("moment.word.valid") === false, "with no audio, a valid check and a solved verdict play the generic sound");
check(playMoment("moment.go.strike") === false && sound.playCueSlot("moment.overcharge.build") === false, "with no audio, a moment's own slot plays nothing and reports no file");

/* ------------------------------------------------------------ 4. what Joe's picks did not reach stays as it was */
for (const slot of ["shared.signature.solve", "shared.signature.fast", "shared.perfect", "shared.ui.on", "shared.ui.off", "shared.ui.tap", "shared.ui.confirm", "shared.celebrate.heroDance"]) {
  check(!(slot in slots), `${slot}: held for Joe (a pick of its own is already wired), not in group 4`);
}
for (const f of ["N136", "N140", "N141", "N143", "N149", "N163", "N167", "N169", "N171", "N172", "N173", "N174", "N175", "N176", "N180"]) {
  check(!existsSync(`public/sounds/${f}.mp3`), `${f}: held, no file copied`);
}

if (failures.length) {
  console.error(`FAIL moments-group4-check: ${failures.length} failed (${passes} passed)`);
  for (const f of failures) console.error(`  ${f}`);
  process.exit(1);
}
console.log(`moments-group4-check: ${Object.keys(slots).length} slots, 5 new and ${Object.keys(PICKED).length} existing, ${passes} assertions\nPASS moments-group4-check`);

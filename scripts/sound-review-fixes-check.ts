/**
 * sound-review-fixes-check (15 Nov 2026, the November game reviews' sound findings; docs/sound-cues/review-nov-2026.md).
 *
 *  1. ONE sound on solve: a puzzle's own solve or finish cue (`<game>.solve` / `.finish`) that plays from its file
 *     leaves out the generic `correct` / `lock` / `complete` of the same moment, whichever comes first (Hanoi, Box Six,
 *     Colour Flood… played both); a solve cue without a file keeps the generic sound (Safe Cracker's `safe.solve`).
 *  2. Every wrong-move shake sounds the quiet `wrong`, once: puzzleReject (the shared shake, and the paint that catches
 *     every game's own `animate-shake`, which passed `sound = false` and so left Shikaku, Tents, Trail, Gridlock and
 *     Tessellate silent) plays `wrong` at REJECT_WRONG_VOLUME; with the game's own `wrong` before or after it, one
 *     plays; a shake marked `[data-quiet-shake]` stays silent; Tenfall's refused tile plays it in place of the tick.
 *  3. Missing sounds: every effect slot a live game plays that had no file of its own (url null, so a library stand-in
 *     or nothing) has a new file behind NEW_GAME_SOUNDS (src/config/soundConfig.ts), or a reason in EXEMPT. The files:
 *     mono MPEG-1 Layer III at 44.1 kHz with a readable gapless tag, small, levelled near their length's library
 *     median with true peaks at -1 dBFS or under, each slot loading with its own game (never on the first tap).
 *     With the switch off (the default) the manifest is exactly as written and the cues play what they did; with it
 *     on (applyNewGameSounds, as manifest.ts does) every new slot plays its file, puzzle cues in place of the shared
 *     sound of the moment (`move`, Ballpark's tick + place + move, Double Take's `correct`), arcade moments in place
 *     of their library sound, loops as loops; and the one-sound rule then uses the new files.
 *
 *   bun scripts/sound-review-fixes-check.ts
 */
import { readdirSync, readFileSync, statSync, existsSync } from "node:fs";
import { join } from "node:path";
import { NEW_GAME_SOUNDS } from "../src/config/soundConfig";
import { SOUND_MANIFEST } from "../src/lib/fx/manifest";
import { NEW_GAME_SOUND_FILES, NEW_GAME_SOUND_RECORDINGS, NEW_GAME_SOUND_REPLACES, applyNewGameSounds } from "../src/lib/fx/newGameSounds";
import { SOUND_CUE_EVENT } from "../src/lib/fx/soundCues";
import { PUZZLE_TYPES, RETIRED_TYPES, puzzleInfo } from "../src/lib/duel/catalogue";
import { readMp3Gapless, MP3_DECODER_DELAY } from "../src/lib/mp3Gapless";
import type { PuzzleType } from "../src/lib/duel/types";
import { RETIRED_ARCADE_GAMES } from "../src/lib/arcade/arcadeFxGames.renderer";

const failures: string[] = [];
let passes = 0;
function check(ok: boolean, message: string): void {
  if (ok) passes++;
  else failures.push(message);
}

type Entry = { channel: string; url: string | null; ms: number; loop?: boolean; frequency: number };
const manifest = SOUND_MANIFEST as unknown as Record<string, Entry>;
const newUrls = new Set(Object.values(NEW_GAME_SOUND_FILES).map((f) => f.url));
const prefixOf = (slot: string) => /^([a-z0-9]+)[._]/.exec(slot)?.[1] ?? "";
const games = new Set<string>(PUZZLE_TYPES);
/** Retired after their new sounds were made (Dec 2026): Operator, Brimful, Eagle Eye, Cryptogrid, Slider, Home Run and Top Bins keep their files. */
const RETIRED_WITH_SOUNDS = new Set(["equation", "measure", "symscan", "codeword", "wordslide", "homerun", "freekick"]);
const live = (g: string) => games.has(g) && !RETIRED_TYPES.has(g as PuzzleType);
// Comebacks build 2 (18 Dec 2026, for Joe's yes): Ball Tracker is a Logic puzzle now, but its arcade engine (btRev 7–10,
// still replayed) keeps its arcade slots: a game in RETIRED_ARCADE_GAMES counts as arcade here.
const isArcade = (slot: string) => puzzleInfo(prefixOf(slot) as PuzzleType).category === "arcade" || (RETIRED_ARCADE_GAMES as readonly string[]).includes(prefixOf(slot));

/* ---------------------------------------------------------------- 3a. the switch and the manifest as written */

// Changed with Joe's approval, 18 Nov 2026 (new sounds switched on): the switch is on; this said "must default to
// false" until then.
check(NEW_GAME_SOUNDS === true, "NEW_GAME_SOUNDS must be on (src/config/soundConfig.ts)");
for (const slot of Object.keys(NEW_GAME_SOUND_FILES)) {
  const e = manifest[slot];
  check(!!e, `${slot}: a new sound for a slot the manifest doesn't have`);
  if (!e) continue;
  // Off: the entry is exactly as manifest.ts writes it (no file); on: its new file.
  // Safe Cracker's and Gridlock's solve slots play the game's existing recording with the switch off (15 Nov 2026);
  // their new files are placeholders for when it is on.
  const LIVE_RECORDING: Record<string, string> = { "safe.solve": "/sounds/pz_safe_open.mp3", "unblock.solve": "/sounds/pz_car_escape.mp3" };
  if (!NEW_GAME_SOUNDS) check(e.url === (LIVE_RECORDING[slot] ?? null), `${slot}: with NEW_GAME_SOUNDS off the manifest must keep its entry (${LIVE_RECORDING[slot] ?? "url null"}; has ${e.url})`);
  check(e.channel === "effects" && e.frequency === 0, `${slot}: an effects slot that never beeps`);
  check(Boolean(e.loop) === NEW_GAME_SOUND_FILES[slot]!.loop, `${slot}: the recording's loop flag must match the slot's`);
  check(live(prefixOf(slot)) || RETIRED_WITH_SOUNDS.has(prefixOf(slot)), `${slot}: not a live (unretired) game's slot`);
}
// No manifest URL names a new file unless the switch is on (one file per recording, the slot's own).
for (const [id, e] of Object.entries(manifest))
  if (e.url && newUrls.has(e.url)) check(NEW_GAME_SOUNDS && !!NEW_GAME_SOUND_FILES[id], `${id}: points at a new file outside the switch`);

/* ---------------------------------------------------------------- 3b. the files */

const ONE_SHOT_MAX_BYTES = 18_500; // Changed with Joe's approval, 6 Dec 2026: Joe's N184 pick (1.48 s, 18,494 B) is homerun.inningsEnd.mp3 (Lane D moments, group 4)
const LOOP_MAX_BYTES = 32_000;
const recordedSlots = new Set<string>();
for (const r of NEW_GAME_SOUND_RECORDINGS) {
  const path = `public/sounds/${r.file}`;
  check(existsSync(path), `${path}: missing (python3 -I scripts/sound-review-nov-2026/make.py)`);
  if (!existsSync(path)) continue;
  const bytes = new Uint8Array(readFileSync(path));
  check(bytes.length === r.bytes, `${r.file}: ${bytes.length} bytes, the data file says ${r.bytes} (re-run make.py)`);
  check(bytes.length <= (r.loop ? LOOP_MAX_BYTES : ONE_SHOT_MAX_BYTES), `${r.file}: ${bytes.length} bytes, over the size aim`);
  const tag = readMp3Gapless(bytes);
  check(!!tag && tag.sampleRate === 44100 && tag.frameSamples === 1152, `${r.file}: not a tagged 44.1 kHz MPEG-1 Layer III file`);
  // Mono: the first frame's channel mode is 3.
  let at = 0;
  while (at < bytes.length - 4 && !(bytes[at] === 0xff && (bytes[at + 1]! & 0xe0) === 0xe0)) at++;
  check(bytes[at + 3]! >> 6 === 3, `${r.file}: must be mono`);
  if (tag) {
    const exactMs = ((tag.frames * tag.frameSamples - tag.delay - tag.padding - MP3_DECODER_DELAY) / tag.sampleRate) * 1000;
    check(Math.abs(exactMs - r.ms) <= 27, `${r.file}: ms ${r.ms} is not the file's exact length (${exactMs.toFixed(0)})`);
  }
  check(r.truePeak <= -1, `${r.file}: true peak ${r.truePeak} dBFS, over -1`);
  // Levelled to the library median for its length (docs/sound-cues/levels-nov-2026.md): never over it by more than
  // 1 dB, and short of it only as the house allows for a sharp attack (at most 4.5 dB).
  check(r.lufs <= r.target + 1 && r.lufs >= r.target - 4.5, `${r.file}: ${r.lufs} LUFS against its target ${r.target}`);
  check(r.what.length > 10, `${r.file}: say what it sounds like`);
  for (const slot of r.slots) {
    check(!recordedSlots.has(slot), `${slot}: in two recordings`);
    recordedSlots.add(slot);
  }
  // One file per recording: a file for one slot is named after it.
  if (r.slots.length === 1) check(r.file === `${r.slots[0]}.mp3`, `${r.file}: a one-slot file is named after its slot`);
}
// Every new file in public/sounds is in the data (nothing made and left unlisted).
const makeSource = readFileSync("scripts/sound-review-nov-2026/make.py", "utf8");
const recipeFiles = [...makeSource.matchAll(/^@sound\("([^"]+)"/gm)].map((m) => `${m[1]}.mp3`);
check(recipeFiles.length === NEW_GAME_SOUND_RECORDINGS.length, `make.py has ${recipeFiles.length} recipes, the data ${NEW_GAME_SOUND_RECORDINGS.length} recordings`);
for (const f of recipeFiles) check(NEW_GAME_SOUND_RECORDINGS.some((r) => r.file === f), `${f}: a recipe with no recording in the data`);

/* ---------------------------------------------------------------- 3c. every played key without a file is covered */

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.(ts|tsx)$/.test(name)) out.push(p);
  }
  return out;
}
const SKIP = /fx\/manifest\.ts$|fx\/newGameSounds(\.data)?\.ts$|design\/SoundsGallery\.tsx$/;
const text = walk("src")
  .filter((f) => !SKIP.test(f))
  .map((f) => readFileSync(f, "utf8"))
  .join("\n");
const solveTemplate = new Set([...text.matchAll(/useSolveFx\(\s*"([a-z0-9]+)"/g)].map((m) => `${m[1]}.solve`));
const played = (id: string) => text.includes(`"${id}"`) || text.includes(`'${id}'`) || solveTemplate.has(id);
/** The Action overhaul's slots waiting for Joe's recordings: listed one a line in docs/sound-cues/action-elevenlabs.md. */
const ACTION_ELEVENLABS = "waits for Joe's ElevenLabs recording (docs/sound-cues/action-elevenlabs.md); silent until its file is set";
const CARDS_BOARD_AWAITING = "a Cards & Board overhaul slot awaiting Joe's recording; plays the earlier sound until then (overCue)";
/** Played keys with no file of their own that keep it so, and why. */
const ATTENTION_ELEVENLABS = "waits for Joe's recording (docs/sound-cues/attention-elevenlabs.md); plays its library stand-in until then";
/**
 * Changed with Joe's approval, 21 Dec 2026 (routine consequence of adding the new games and comebacks, Dec 2026): the cues of the
 * games listed below (the new puzzles Cups, Snap, Trio, Word Thief, Round Trip, True Colours, Landing Lights, Codebreaker, Blueprint,
 * Untangle, Crowns and Common Ground; the new arcade games Storm, Charge & Bank, Circuit Duel, Puck Rush, Vertigo, Outpost, The
 * Divide and The Reactor; Swish, Flightpath and Swerve back) are played with their manifest url set to null, so they are silent
 * until a recording is set (CLAUDE.md "any new game": sound cues `url: null` until a file exists). Each cue leaves this list when its
 * file lands, and the loop below fails if one stays after it has a file.
 */
const NEW_PUZZLE_CUES = [
  "codebreaker.locked", "codebreaker.unlock",
  "cups.loss", "cups.win",
  "queens.loss", "queens.win",
  "snap.fail", "snap.finish",
  "trio.fail", "trio.finish",
  "truecolours.loss", "truecolours.win",
  "untangle.untangled",
  "wordthief.finish",
  "bintoss.allBaskets", "bintoss.hoopGlow", "bintoss.perfect", "bintoss.finish",
  "bullseye.perfect",
  "commonground.loss", "commonground.win",
  "outpost.fall",
  "puckrush.buzzer",
  "reactor.held", "reactor.meltdown",
  "roundtrip.loss", "roundtrip.win",
  "swerve.cleanRun", "swerve.hullBreached",
  "chargebank.buzzer",
  "circuit.dead", "circuit.stillLive",
  "divide.lost", "divide.won",
  "storm.outlasted", "storm.struck",
];
const NEW_PUZZLE_CUES_PENDING = "a new puzzle game's cue waits for its recording (url null: silent until its file is set)";
// One Bolt and Hit Me (27 Dec 2026; pre-approved: follows from adding the games): every cue url null, a library sound in its place.
const DEC27_CUES = [
  ...["launch", "zap", "crack", "wall", "post", "steel", "strike", "fizzle", "wired", "blow", "hall", "won", "lost"].map((c) => `onebolt.${c}`),
  ...["deal", "jam", "fire", "twentyOne", "allGuns", "kill", "dent", "shield", "block", "land", "pack", "won", "lost"].map((c) => `hitme.${c}`),
];
const DEC27_CUES_PENDING = "waits for its recording; plays its library stand-in until then (docs/sound-cues/onebolt.md, hitme.md)";
/** All-Rounder (2 Jan 2027; pre-approved: follows from adding the game): every cue url null, a library sound in its place (docs/sound-cues/allrounder.md). */
const ROUNDER_CUES = [
  "gun", "falseStart", "step", "trip", "line", "push", "leap", "through", "land", "foul", "plant", "clear", "down", "turn", "away", "net", "dizzy", "peg", "spring", "points", "next", "clap", "won", "lost",
].map((c) => `allrounder.${c}`);
/** Roofbound's lava sprint (flipRev 19, 1 Jan 2027): its new slots with no recording yet (docs/sound-cues/roofbound.md). */
const ROOFBOUND_RACE_CUES = ["flip.leap", "flip.dash", "flip.smash", "flip.stumble"];
/** Past Lives and Return to Sender (27 Dec 2026): every slot waits for its recording and plays the library sound its cue table names
 *  (docs/sound-cues/pastlives.md, sender.md); each entry fails here once its url is set, so it is removed with the file. */
const PAST_SENDER_CUES = [
  ...["cell", "life", "ghost", "touch", "lastShield", "lived", "over"].map((k) => `pastlives.${k}`),
  // "hold" left the list on 1 Jan 2027 (it borrows Vertigo's hum now); senderRev 3's "lap", "blink", "strip", "chain" and "full" joined it.
  ...["fire", "open", "catch", "yours", "lift", "snap", "burst", "hit", "armour", "sunk", "returnedSunk", "dome", "domeDown", "wave", "saved", "lost", "lap", "blink", "strip", "chain", "full"].map((k) => `sender.${k}`),
];
/**
 * Changed with Joe's approval, 27 Dec 2026: Who Blows First, One Match, Tight Fit and Stampede wait for their recordings. Each cue leaves
 * this list when its file lands, and the loop below fails if one stays after it has a file.
 */
const DEC27_WAITING_CUES = [
  "blowfirst.beat", "blowfirst.cut", "blowfirst.call", "blowfirst.named", "blowfirst.wrong", "blowfirst.blast", "blowfirst.finish", "blowfirst.fail",
  "onematch.turn", "onematch.light", "onematch.blast", "onematch.lot", "onematch.short", "onematch.out",
  "tightfit.turn", "tightfit.charge", "tightfit.pass", "tightfit.neat", "tightfit.crash",
  "stampede.gate", "stampede.perfect", "stampede.men", "stampede.saw", "stampede.mob", "stampede.climb", "stampede.fan", "stampede.pack", "stampede.win", "stampede.short",
];
/** Swerve's race (swerveRev 6, 31 Dec 2026): its new slots, played by shared sounds until Joe's recordings (docs/sound-cues/swerve.md). */
const SWERVE_RACE_CUES = ["swerve.burn", "swerve.boost", "swerve.roll", "swerve.rollPaid", "swerve.flip", "swerve.flipPaid", "swerve.crash", "swerve.back", "swerve.line"];
/** Circuit Duel circuitRev 3 (1 Jan 2027; follows from the new stamp): its four new cues wait for their recordings. Each leaves this list when its file lands. */
const CIRCUIT3_WAITING_CUES = ["circuit.gold", "circuit.armed", "circuit.split", "circuit.loop"];
/** Grappler's race through the forest (swingRev 24, 2 Jan 2027): its new slots, the same (docs/sound-cues/swing.md). */
const GRAPPLER_RACE_CUES = ["swing.pull", "swing.overTop", "swing.goldOpen", "swing.fling", "swing.kick", "swing.leap", "swing.plant", "swing.knock"];
const EXEMPT: Record<string, string> = {
  // The Attention and Pattern redesigns (Dec 2026): slots written up for Joe's recordings (docs/sound-cues/attention-elevenlabs.md,
  // pattern-elevenlabs.md, stage12-elevenlabs.md); each entry fails here once its url is set, so it is removed with the file.
  "bomb.caseSafe": "waits for its recording; plays bomb.solve until then",
  "bomb.blast": "waits for its recording; plays pz_bomb_explode until then",
  "blockparty.finish": "waits for its recording (silent until its file is set)",
  // The Divide divideRev 3 (1 Jan 2027, follows from the new stamp): six new slots (docs/sound-cues/arcade.md).
  "divide.lit": "waits for its recording; plays arc_retro_blip until then",
  "divide.burn": "waits for its recording; plays arc_laser_beam until then",
  "divide.saved": "waits for its recording; plays arc_retro_coin until then",
  "divide.cage": "waits for its recording; plays arc_latch until then",
  "divide.charged": "waits for its recording; plays arc_retro_note until then",
  "divide.bolt": "waits for its recording; plays arc_blaster until then",
  // Lane D sound wiring (Joe's picks, 5 Dec 2026): the thirteen slots below got files, so they leave this list (a routine
  // consequence, as gravity.tilt did on 15 Nov 2026): hover.gate, hover.star, hover.thrust, breaker.powerUp, breaker.fireballLit,
  // breaker.laser, breaker.multiball, rally.hit, rally.edgeSave, burst.shot, burst.hit, burst.powerUp and pyramid.undo.
  // Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Pattern overhaul): gravity.tilt now has a
  // file of its own (the library's marble roll, looped while the balls move), so it no longer needs an exemption.
  "clayshoot.shatter": "Pull!'s clay plays its own pz_clay_hit recording",
  // Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Speed overhaul): clayshoot.goldShatter has its
  // own file now (docs/sound-cues/speed-overhaul.md), so it is no longer a played slot without one.
  "clayshoot.goldSparkle": "the tail of clayshoot.finalBurst is still sounding (silent by design)",
  "equation.advance": "a stage moment: keeps the shared stage_complete (one sound for every stage game, a decision for Joe)",
  // Changed with Joe's approval, 16 Nov 2026 (follows approved overhaul): numline.line is no longer
  // played; Ballpark's stage moment plays its own numline.stageClear (NumberStage), so its exemption is retired.

  // Joe's sound wiring (18 Nov 2026) removed every exemption here whose slot now plays his recording; these stay without
  // one: hover.thrust and bastion.weakTing (Joe kept main's sound), the Moon Climb and Roofbound slots with no take.
  // Changed with Joe's approval, 18 Nov 2026 (new sounds switched on): Hover's gate and gold star keep the library
  // sound they play live (playSlotOr's stand-in); Joe kept main's sound, so neither has a file.
  // Changed with Joe's approval, 19 Nov 2026: the 33 arcade slots Joe brought back to their library sound (no file).
  "balltrack.marbleHome": "Joe kept the library sound (19 Nov 2026)",
  "breaker.ballLost": "Joe kept the library sound (19 Nov 2026)",
  "breaker.brickHit": "Joe kept the library sound (19 Nov 2026)",
  "breaker.paddle": "Joe kept the library sound (19 Nov 2026)",
  "bubble.load": "Joe kept the library sound (19 Nov 2026)",
  "bubble.pop": "Joe kept the library sound (19 Nov 2026)",
  "curling.countTick": "Joe kept the library sound (19 Nov 2026)",
  "burst.lifeLost": "Joe kept the library sound (19 Nov 2026)",
  "matchup.chestHome": "Joe kept the library sound (19 Nov 2026)",
  "swing.crash": "Joe kept the library sound (19 Nov 2026)",
  "swing.grapple": "Joe kept the library sound (19 Nov 2026)",
  "swing.rockLand": "Joe kept the library sound (19 Nov 2026)",
  "swing.rockShake": "Joe kept the library sound (19 Nov 2026)",
  "skyline.drop": "Joe kept the library sound (19 Nov 2026)",
  "orbit.crash": "Joe kept the library sound (19 Nov 2026)",
  "orbit.launch": "Joe kept the library sound (19 Nov 2026)",
  "inkbridge.bump": "Joe kept the library sound (19 Nov 2026)",
  "inkbridge.pot": "Joe kept the library sound (19 Nov 2026)",
  "flip.crash": "Joe kept the library sound (19 Nov 2026)",
  "flip.flipDown": "Joe kept the library sound (19 Nov 2026)",
  "flip.flipUp": "Joe kept the library sound (19 Nov 2026)",
  "tilt.cup": "Joe kept the library sound (19 Nov 2026)",
  "tilt.gate": "Joe kept the library sound (19 Nov 2026)",
  // Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Action overhaul): Iron Wall's new slots wait
  // for Joe's ElevenLabs files (each entry fails here once its url is set, so it is removed with the file).
  "bastion.weakTing": ACTION_ELEVENLABS,
  // Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Action overhaul): the other five Action games'
  // new slots wait for Joe's ElevenLabs files the same way (docs/sound-cues/action-elevenlabs.md).
  "ricochet.flowBreak": ACTION_ELEVENLABS,
  // Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Action overhaul): the stage-2 effects' slots,
  // now fired, wait for Joe's files the same way.
  "ricochet.scrollTally": ACTION_ELEVENLABS,
  ...Object.fromEntries(ROOFBOUND_RACE_CUES.map((id) => [id, "waits for its recording; plays a shared sound until then"])),
  ...Object.fromEntries(PAST_SENDER_CUES.map((id) => [id, "waits for its recording; plays its library sound until then"])),
  ...Object.fromEntries(NEW_PUZZLE_CUES.map((id) => [id, NEW_PUZZLE_CUES_PENDING])),
  ...Object.fromEntries(DEC27_CUES.map((id) => [id, DEC27_CUES_PENDING])),
  ...Object.fromEntries(ROUNDER_CUES.map((id) => [id, "waits for its recording; plays its library stand-in until then (docs/sound-cues/allrounder.md)"])),
  ...Object.fromEntries([...SWERVE_RACE_CUES, ...GRAPPLER_RACE_CUES].map((id) => [id, "waits for its recording; plays a shared sound until then"])),
  // Vertigo's rolling race (vertigoRev 4, 31 Dec 2026): its new moments play a library sound until their recordings come.
  ...Object.fromEntries(["shot", "square", "spin", "bite", "hook", "run"].map((id) => [`vertigo.${id}`, "waits for its recording; plays its library sound until then"])),
  ...Object.fromEntries(CIRCUIT3_WAITING_CUES.map((id) => [id, "waits for its recording; plays its library sound until then"])),
  ...Object.fromEntries(DEC27_WAITING_CUES.map((id) => [id, "a new game's cue waits for its recording (url null until its file is set)"])),
};
const needed: string[] = [];
for (const [id, e] of Object.entries(manifest)) {
  if (e.channel !== "effects") continue;
  const noFile = e.url === null || newUrls.has(e.url);
  if (!noFile || !live(prefixOf(id)) || !played(id)) continue;
  needed.push(id);
  check(!!NEW_GAME_SOUND_FILES[id] || !!EXEMPT[id], `${id}: a live game plays it and it has no file of its own (add a recipe to make.py or a reason to EXEMPT)`);
}
for (const id of Object.keys(EXEMPT)) {
  check(!!manifest[id] && manifest[id]!.url === null && played(id), `EXEMPT ${id}: no longer a played slot without a file`);
  check(!NEW_GAME_SOUND_FILES[id], `EXEMPT ${id}: also has a new file`);
}
for (const slot of Object.keys(NEW_GAME_SOUND_FILES)) check(played(slot), `${slot}: a new file for a slot nothing plays`);
check(needed.length >= 90, `only ${needed.length} played slots without a file found: the enumeration lost its way`);

/* ---------------------------------------------------------------- 3d. puzzle cues name what they replace */

/** Changed with Joe's approval, 19 Nov 2026: plays alongside the shared sound: Joe, 19 Nov 2026 (an empty REPLACES list). */
const PLAYS_ALONGSIDE: ReadonlySet<string> = new Set(["numline.place", "codeword.wrong", "wordhunt.points", "push.push", "tilegrid.bonus", "wordsearch.drag", "letterwheel.spin", "wordslide.lock", "wordslide.unlock", "strikeout.strike"]);

const gameSounds = readFileSync("src/lib/fx/gameSounds.ts", "utf8");
for (const slot of Object.keys(NEW_GAME_SOUND_FILES)) {
  if (isArcade(slot)) {
    // Arcade moments go through their slot (sfx / ensureSlotLoop / retroStart / toy*): the file replaces the library.
    check(new RegExp(`\\("${slot.replace(".", "\\.")}"`).test(gameSounds), `${slot}: an arcade slot gameSounds.ts never plays`);
    check(!NEW_GAME_SOUND_REPLACES[slot], `${slot}: an arcade slot needs no REPLACES (its file replaces the library sound)`);
  // Changed with Joe's approval, 19 Nov 2026: an empty list only for the ten cues Joe set to play alongside their shared
  // sound (PLAYS_ALONGSIDE); any other puzzle cue must still name what it replaces.
  } else check(!!NEW_GAME_SOUND_REPLACES[slot]?.length || /^[a-z0-9]+\.(solve|finish)$/.test(slot) || (PLAYS_ALONGSIDE.has(slot) && NEW_GAME_SOUND_REPLACES[slot]?.length === 0), `${slot}: a puzzle cue must say which shared sound it replaces (a solve cue replaces the generic solve sounds)`);
}
for (const slot of Object.keys(NEW_GAME_SOUND_REPLACES)) check(!!NEW_GAME_SOUND_FILES[slot], `REPLACES ${slot}: no new file`);

/* ---------------------------------------------------------------- 2 (static). the shake paths */

const rejections = readFileSync("src/components/puzzles/usePuzzleRejections.ts", "utf8");
check(/animate-shake[\s\S]*puzzleReject\(node/.test(rejections), "usePuzzleRejections no longer sends every game's own shake through puzzleReject");
const rejectSrc = readFileSync("src/lib/fx/puzzleReject.ts", "utf8");
check(/playRejectWrong\(\)/.test(rejectSrc) && !/shared\.reject/.test(rejectSrc.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, "")), "puzzleReject must sound the quiet wrong, never shared.reject");
const tenDrop = readFileSync("src/puzzles/tenDrop.tsx", "utf8");
check(/seenRefused = s\.refused;[\s\S]{0,200}playRejectWrong\(\)/.test(tenDrop), "Tenfall's refused tile must play the quiet wrong");

/* ---------------------------------------------------------------- behavioural (stubbed Web Audio) */

interface FakeBuffer { duration: number; length: number; numberOfChannels: number; sampleRate: number; url: string; getChannelData: () => Float32Array }
interface Started { url: string; loop: boolean; volume: number; stopped: boolean }
const started: Started[] = [];
const param = () => {
  const p = {
    value: 1,
    setValueAtTime(v: number) { p.value = v; },
    linearRampToValueAtTime(v: number) { p.value = v; },
    exponentialRampToValueAtTime() {},
    setTargetAtTime() {},
    cancelScheduledValues() {},
  };
  return p;
};
const node = () => ({ connect(next: unknown) { return next ?? node(); }, disconnect() {} });
class FakeContext {
  state = "running";
  currentTime = 0;
  sampleRate = 48000;
  destination = node();
  createGain() {
    return { ...node(), gain: param() };
  }
  createBiquadFilter() { return { ...node(), frequency: param(), type: "" }; }
  createOscillator() { return { ...node(), frequency: param(), type: "", start() {}, stop() {} }; }
  createBuffer(_c: number, length: number, sampleRate: number) {
    return { duration: length / sampleRate, length, numberOfChannels: 1, sampleRate, url: "", getChannelData: () => new Float32Array(length) };
  }
  createBufferSource() {
    let gainNode: { gain: { value: number } } | null = null;
    let record: Started | null = null;
    const source = {
      buffer: null as FakeBuffer | null,
      loop: false,
      loopStart: 0,
      loopEnd: 0,
      playbackRate: param(),
      onended: null,
      connect(next: { gain?: { value: number } }) { if (next?.gain) gainNode = next as { gain: { value: number } }; return next; },
      disconnect() {},
      start() {
        if (source.buffer?.url) {
          record = { url: source.buffer.url, loop: source.loop, volume: gainNode?.gain.value ?? 1, stopped: false };
          started.push(record);
        }
      },
      stop() { if (record) record.stopped = true; },
    };
    return source;
  }
  decodeAudioData(bytes: ArrayBuffer): Promise<FakeBuffer> {
    const url = new TextDecoder().decode(bytes);
    const data = new Float32Array(4800).fill(0.5);
    return Promise.resolve({ duration: 0.1, length: 4800, numberOfChannels: 1, sampleRate: 48000, url, getChannelData: () => data });
  }
  resume() { return Promise.resolve(); }
  suspend() { return Promise.resolve(); }
  addEventListener() {}
}
const target = new EventTarget();
const storage = new Map<string, string>();
Object.assign(globalThis, {
  window: Object.assign(target, {
    AudioContext: FakeContext,
    location: { search: "" },
    localStorage: {
      getItem: (k: string) => storage.get(k) ?? null,
      setItem: (k: string, v: string) => storage.set(k, v),
      removeItem: (k: string) => storage.delete(k),
    },
    setTimeout,
    clearTimeout,
  }),
  document: { visibilityState: "visible", addEventListener() {}, removeEventListener() {}, querySelector: () => null },
  fetch: async (url: string) => ({ ok: true, status: 200, arrayBuffer: async () => new TextEncoder().encode(url).buffer }),
});
const realWarn = console.warn;
console.warn = () => {};

// Changed with Joe's approval, 18 Nov 2026 (new sounds switched on): the parts below test the switch-off state first,
// then apply the switch (applyNewGameSounds, as manifest.ts does at load). With the switch on at load the manifest
// already carries the new files, so it is set back to its entries as written before sound.ts loads: each switch slot
// url null, or the recording it plays with the switch off (Safe Cracker's solve). The same assertions then keep
// testing the off state.
if (NEW_GAME_SOUNDS) {
  const WRITTEN_URL: Record<string, string> = { "safe.solve": "/sounds/pz_safe_open.mp3", "unblock.solve": "/sounds/pz_car_escape.mp3" };
  for (const slot of Object.keys(NEW_GAME_SOUND_FILES)) if (manifest[slot]) manifest[slot]!.url = WRITTEN_URL[slot] ?? null;
}
const sound = await import("../src/lib/sound");
const { puzzleReject } = await import("../src/lib/fx/puzzleReject");
const settle = () => new Promise((resolve) => setTimeout(resolve, 15));
async function loadEverything(): Promise<void> {
  sound.loadAllSounds();
  const want = Object.keys(manifest).filter((id) => manifest[id]!.url && manifest[id]!.channel !== "music");
  for (let i = 0; i < 400; i++) {
    const d = sound.soundDiagnostics();
    if (want.every((id) => d.loaded.includes(id) || d.failed.includes(id))) return;
    await settle();
  }
}
sound.unlockAudio();
await loadEverything();
sound.installSoundCueBridge();
const dispatch = (cue: string) => target.dispatchEvent(new CustomEvent(SOUND_CUE_EVENT, { detail: { cue } }));
const take = () => started.splice(0, started.length);
const heard = (got: Started[]) => got.filter((s) => !s.stopped).map((s) => s.url);
const fresh = async () => {
  await new Promise((resolve) => setTimeout(resolve, sound.MOMENT_MS + 30));
  sound.resetMomentHolds();
  sound.resetPlayCaps();
  take();
};
const url = (id: string) => manifest[id]!.url;

// 1. One sound on solve (switch off: the existing solve files).
check(sound.isOwnSolveCue("tower.solve") && sound.isOwnSolveCue("codeword.finish"), "tower.solve / codeword.finish are puzzles' own solve cues");
check(!sound.isOwnSolveCue("racing.finish") && !sound.isOwnSolveCue("lightup.clear"), "an arcade finish or a cell clear is no solve cue");
for (const [cue, generic] of [["tower.solve", "correct"], ["sudoku.solve", "correct"], ["flood.solve", "lock"], ["nonogram.solve", "lock"], ["kakuro.solve", "correct"], ["safe.solve", "lock"], ["unblock.solve", "correct"]] as const) {
  check(!!url(cue), `${cue}: has a file (its own solve sound)`);
  await fresh();
  dispatch(cue);
  sound.playSound(generic as never);
  check(JSON.stringify(heard(take())) === JSON.stringify([url(cue)]), `${cue} then ${generic}: only the game's own solve sound plays`);
  await fresh();
  sound.playSound(generic as never);
  sound.playLock();
  dispatch(cue);
  check(JSON.stringify(heard(take())) === JSON.stringify([url(cue)]), `${generic} + lock then ${cue}: the generic ones are faded out, the game's own plays`);
}
// Safe Cracker's opening and Gridlock's drive-out (15 Nov 2026, Joe: one sound on opening): their recordings play through
// the solve cue's slot, never straight from the game, so they stand in for the generic sounds of that moment.
check(url("safe.solve") === "/sounds/pz_safe_open.mp3" && url("unblock.solve") === "/sounds/pz_car_escape.mp3", "safe.solve / unblock.solve play the opening and drive-out recordings (switch off)");
check(!/playSound\("pz_safe_open"\)/.test(readFileSync("src/puzzles/safeCracker.tsx", "utf8")), "Safe Cracker no longer plays pz_safe_open beside its solve cue");
check(!/playSound\("pz_car_escape"\)/.test(readFileSync("src/components/puzzles/UnblockPuzzle.tsx", "utf8")), "Gridlock no longer plays pz_car_escape beside its solve cue");
await fresh();
sound.playCorrect();
check(heard(take()).length === 1, "a correct with no solve cue around it plays as before");

// 2. Every shake sounds the quiet wrong, once.
const el = (quiet = false) => ({
  setAttribute() {},
  removeAttribute() {},
  animate() {},
  closest: (sel: string) => (quiet && sel === "[data-quiet-shake]" ? {} : null),
});
await fresh();
puzzleReject(el() as never, false);
let got = take();
check(heard(got).length === 1 && got[0]!.url === url("wrong") && Math.abs(got[0]!.volume - sound.REJECT_WRONG_VOLUME) < 1e-9,
  "a shake passed sound=false (every game's own animate-shake) plays the quiet wrong");
await fresh();
puzzleReject(el() as never);
check(JSON.stringify(heard(take())) === JSON.stringify([url("wrong")]), "puzzleReject plays wrong, never shared.reject");
await fresh();
sound.playWrong();
puzzleReject(el() as never, false);
check(heard(take()).length === 1, "the game's wrong then its shake: one wrong");
await fresh();
puzzleReject(el() as never);
sound.playWrong();
got = take();
check(heard(got).length === 1 && got[0]!.volume === sound.REJECT_WRONG_VOLUME, "the shake then the game's wrong: one (quiet) wrong");
await fresh();
puzzleReject(el(true) as never);
check(heard(take()).length === 0, "a shake inside [data-quiet-shake] stays silent");
await fresh();
sound.playWrong();
sound.playWrong();
// (A second play of a slot restarts it, as before: both start.)
check(take().length === 2, "two of a game's own wrongs are untouched");
await fresh();
sound.playRejectWrong();
await new Promise((resolve) => setTimeout(resolve, sound.WRONG_ONCE_MS + 30));
sound.playRejectWrong();
check(take().length === 2, "two shakes apart each sound");

// 2b. The paint that catches every game's own CSS shake (usePuzzleRejections, mounted by PhoneShell on puzzle screens):
// Shikaku's board, Tents' and Trail's squares and Safe Cracker's door take `animate-shake`; each new shake sounds the
// quiet wrong once (Safe Cracker's own playWrong first: still one).
{
  const { Window } = await import("happy-dom");
  const React = await import("react");
  const { createRoot } = await import("react-dom/client");
  const { act } = await import("react");
  const { usePuzzleRejections } = await import("../src/components/puzzles/usePuzzleRejections");
  const hd = new Window();
  Object.assign(globalThis, { MutationObserver: hd.MutationObserver, IS_REACT_ACT_ENVIRONMENT: true });
  const container = hd.document.createElement("div");
  hd.document.body.appendChild(container);
  function Stage() {
    const ref = React.useRef<HTMLDivElement | null>(null);
    usePuzzleRejections(ref, true, "shikaku");
    return React.createElement("div", { ref }, React.createElement("div", { "data-game-stage": "" },
      React.createElement("div", { id: "board", className: "logic-square" }),
      React.createElement("div", { id: "cell", className: "camp-cell" })));
  }
  const root = createRoot(container as unknown as Element);
  await act(async () => root.render(React.createElement(Stage)));
  const tick = () => new Promise((resolve) => setTimeout(resolve, 5));
  const board = container.querySelector("#board")!;
  const cell = container.querySelector("#cell")!;
  await fresh();
  board.className = "logic-square animate-shake";
  await tick();
  got = take();
  check(heard(got).length === 1 && got[0]!.url === url("wrong") && got[0]!.volume === sound.REJECT_WRONG_VOLUME,
    "a game's own CSS shake (Shikaku's board) sounds the quiet wrong");
  await fresh();
  sound.playWrong();
  cell.className = "camp-cell animate-shake";
  await tick();
  check(heard(take()).length === 1, "a game that plays wrong and shakes (Safe Cracker): one wrong");
  // (puzzleReject paints one target at most every 340 ms.)
  await new Promise((resolve) => setTimeout(resolve, 360));
  await fresh();
  cell.className = "camp-cell";
  await tick();
  cell.className = "camp-cell animate-shake";
  await tick();
  check(heard(take()).length === 1, "the next shake of the same square sounds again, once");
  await act(async () => root.unmount());
}

// 3, switch off: a new slot's cue changes nothing (no file; the move tick plays as before).
await fresh();
dispatch("sudoku.place");
sound.playSound("move");
check(JSON.stringify(heard(take())) === JSON.stringify([url("move")]), "switch off: sudoku.place plays nothing new, move as before");
await fresh();
// (Breaker's paddle, which Joe kept on its library sound, stands in for Hover's gate, which now has a file.)
sound.playSlotOr("breaker.paddle", "arc_retro_blip", 1);
check(JSON.stringify(heard(take())) === JSON.stringify([url("arc_retro_blip")]), "switch off: Breaker's paddle keeps its library blip");

// 3, switch on: as manifest.ts does with NEW_GAME_SOUNDS true.
const firstTapBefore = sound.firstTapSoundUrls().sort();
applyNewGameSounds(manifest as unknown as Record<string, { url: string | null; ms: number }>);
check(JSON.stringify(sound.firstTapSoundUrls().sort()) === JSON.stringify(firstTapBefore), "switch on: the first tap's sounds are unchanged (new files load with their games)");
for (const slot of Object.keys(NEW_GAME_SOUND_FILES)) {
  check(sound.soundSlotGame(slot) === prefixOf(slot), `${slot}: loads with its game, not on the first tap`);
  check(sound.gameSoundSlots(prefixOf(slot)).includes(slot as never), `${slot}: in its game's sounds once the switch is on`);
}
await loadEverything();
for (const [slot, replaces] of Object.entries(NEW_GAME_SOUND_REPLACES)) {
  const file = NEW_GAME_SOUND_FILES[slot]!.url;
  await fresh();
  dispatch(slot);
  for (const r of replaces) sound.playSound(r as never);
  check(JSON.stringify(heard(take())) === JSON.stringify([file]), `switch on: ${slot} plays its file and leaves out ${replaces.join(" + ")}`);
  await fresh();
  for (const r of replaces) sound.playSound(r as never);
  dispatch(slot);
  check(JSON.stringify(heard(take())) === JSON.stringify([file]), `switch on: ${replaces.join(" + ")} then ${slot}: only its file is heard`);
}
for (const slot of Object.keys(NEW_GAME_SOUND_FILES).filter(isArcade)) {
  const file = NEW_GAME_SOUND_FILES[slot]!;
  await fresh();
  if (file.loop) {
    sound.ensureSlotLoop(slot as never, "arc_marble_roll", 0.3);
    got = take();
    check(got.length === 1 && got[0]!.url === file.url && got[0]!.loop, `switch on: ${slot} loops its own file`);
    sound.stopSlotLoop(slot as never, "arc_marble_roll", 0);
  } else {
    sound.playSlotOr(slot as never, "arc_retro_note", 1);
    check(JSON.stringify(heard(take())) === JSON.stringify([file.url]), `switch on: ${slot} plays its file in place of the library sound`);
  }
}
await fresh();
dispatch("sudoku.place");
sound.playSound("move");
await new Promise((resolve) => setTimeout(resolve, sound.MOMENT_MS + 40));
sound.playSound("move");
check(heard(take()).length === 2, "switch on: a move after the moment has passed plays again");

console.warn = realWarn;
if (failures.length) {
  console.log(`sound-review-fixes-check: FAIL (${failures.length} failed, ${passes} passed)`);
  for (const f of failures.slice(0, 80)) console.log(`  FAIL ${f}`);
  process.exit(1);
}
console.log(`sound-review-fixes-check: ${passes} checks passed (${needed.length} played slots without a file: ${Object.keys(NEW_GAME_SOUND_FILES).length} new, ${Object.keys(EXEMPT).length} exempt)`);

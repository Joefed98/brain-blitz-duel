/**
 * identity-art-check (S5 PR A, 28 Nov 2026): the rendered avatars' files, as cosmetics-art-check section 4 now
 * checks only which files an avatar's markup uses.
 *
 * 1. Every avatar id has every one of its files (the tint and Neon Glow layers, six finishes, ten gems), 280 px,
 *    within the size budget, and each file's content hash is the one the app puts on its URL.
 * 2. Every wrapper points at its image: the plain avatar at its three tint layers, each finish at its render (Neon
 *    Glow at its three layers), each gem at its render, all with the file's hash; nothing else is pointed at.
 * 3. The tinted composite (the base, the player's colour multiplied in the mask, the gloss screened on top), worked
 *    out here from the three files, matches the stored reference: Chromium drawing the app's own markup for four
 *    colours (scripts/fixtures/identity-art-reference.json.gz, `bun scripts/identity-art-record.ts`), compared in
 *    10 × 10 px blocks.
 *
 * No browser; ~10 s.
 */
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";

import { loadImage } from "@napi-rs/canvas";

import { AVATAR_ART, AVATAR_ART_BYTES } from "../src/design/identity/avatarArt.data";
import { AVATAR_ART_DIR, AVATARS, avatarMarkup, avatarStops } from "../src/design/identity/avatars";
import { GEMS } from "../src/design/identity/playerCardArt.data";
import { BLOCK, PX, REFERENCE_COLOURS, REFERENCE_PATH, blocksOf, composite } from "./identity-art-lib";
// Changed with Joe's approval, 28 Nov 2026 (S5 PR B): the badge and emblem renders.
import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
import { Emblem } from "../src/design/art";
import { BADGE_ART, EMBLEM_ART, REWARD_ART_BYTES } from "../src/design/art/rewardArt.data";
import { BADGE_ART_DIR, EMBLEM_ART_DIR, top500EmblemUrl } from "../src/design/art/rewardArt";
import { BADGES, badgeArtUrl } from "../src/lib/badges/catalogue";
// Changed with Joe's approval, 29 Nov 2026 (S5 PR C): the trophy, medal, podium, award and Captain Joulz renders.
import { Captain, MedalArt, PodiumBlock, Trophy } from "../src/design/art";
import { MEDAL_BOX, TROPHY_BOX } from "../src/design/art/markup";
import { PODIUM_ART_DIR, podiumRender } from "../src/design/art/podiumArt";
import { AWARD_ART_DIR, CAPTAIN_RENDER_DIR, MEDAL_ART_DIR, TROPHY_ART_DIR, awardRender, captainRender, medalRender, trophyRender } from "../src/design/art/trophyArt";
import { AWARD_ART, CAPTAIN_RENDER_ART, MEDAL_ART, PODIUM_ART, PODIUM_ART_SIZE, TROPHY_ART, TROPHY_ART_BYTES } from "../src/design/art/trophyArt.data";

let passes = 0;
const failures: string[] = [];
function check(ok: boolean, label: string): void {
  if (ok) passes++;
  else failures.push(label);
}

/** Every file a rendered avatar has. */
const FINISH_FILES: Record<string, string[]> = {
  "avatar-finish.chrome": ["chrome"],
  "avatar-finish.carbon": ["carbon"],
  "avatar-finish.comic-ink": ["comic-ink"],
  "avatar-finish.holographic": ["holographic"],
  "avatar-finish.wireframe": ["wireframe"],
  "avatar-finish.lightning-core": ["lightning-core"],
  "avatar-finish.neon-glow": ["neon-base", "neon-gloss", "neon-mask"],
};
const GEM_IDS = GEMS.map((g) => g.id);
const VARIANTS = [
  "tint-base",
  "tint-gloss",
  "tint-mask",
  ...Object.values(FINISH_FILES).flat(),
  ...GEM_IDS.map((g) => `gem-${g}`),
].sort();
/** The size budget: 24 KB a file (the largest is ~21.5 KB), 9 MB for the set. */
const FILE_BUDGET = 24 * 1024;
const TOTAL_BUDGET = 9 * 1024 * 1024;

/* 1. the files */
check(GEM_IDS.length === 10, `ten gems (${GEM_IDS.length})`);
check(VARIANTS.length === 22, `22 files an avatar (${VARIANTS.length})`);
check(AVATARS.length === 32 && AVATARS.every((a) => AVATAR_ART[a.id]), `every one of the ${AVATARS.length} avatars is rendered`);
check(Object.keys(AVATAR_ART).every((id) => AVATARS.some((a) => a.id === id)), "no renders for an avatar that doesn't exist");
let total = 0;
let largest = 0;
for (const a of AVATARS) {
  const table = AVATAR_ART[a.id] ?? {};
  check(JSON.stringify(Object.keys(table).sort()) === JSON.stringify(VARIANTS), `${a.id}: exactly its 22 files listed`);
  const dir = join("public", AVATAR_ART_DIR, a.id);
  const onDisk = existsSync(dir) ? readdirSync(dir).sort() : [];
  check(JSON.stringify(onDisk) === JSON.stringify(VARIANTS.map((v) => `${v}.webp`)), `${a.id}: exactly its 22 files on disk`);
  for (const v of VARIANTS) {
    const file = join(dir, `${v}.webp`);
    if (!existsSync(file)) {
      check(false, `${a.id}/${v}: missing`);
      continue;
    }
    const bytes = readFileSync(file);
    total += bytes.length;
    largest = Math.max(largest, bytes.length);
    check(bytes.length <= FILE_BUDGET, `${a.id}/${v}: ${bytes.length} bytes, within ${FILE_BUDGET}`);
    check(createHash("sha256").update(bytes).digest("hex").slice(0, 10) === table[v], `${a.id}/${v}: its hash is the URL's`);
    check(bytes.subarray(0, 4).toString() === "RIFF" && bytes.subarray(8, 12).toString() === "WEBP", `${a.id}/${v}: a WebP`);
    const im = await loadImage(bytes);
    check(im.width === PX && im.height === PX, `${a.id}/${v}: ${PX} px (${im.width}×${im.height})`);
  }
}
check(total === AVATAR_ART_BYTES, `the data file's total (${AVATAR_ART_BYTES}) is the files' (${total})`);
check(total <= TOTAL_BUDGET, `the set is ${(total / 1024 / 1024).toFixed(2)} MB, within ${TOTAL_BUDGET / 1024 / 1024} MB`);
const allFiles = readdirSync(join("public", AVATAR_ART_DIR)).flatMap((d) =>
  statSync(join("public", AVATAR_ART_DIR, d)).isDirectory() ? readdirSync(join("public", AVATAR_ART_DIR, d)) : [d],
);
check(allFiles.length === 32 * 22, `public${AVATAR_ART_DIR} holds the 704 files and nothing else (${allFiles.length})`);

/* 2. each wrapper points at its image */
const url = (id: string, v: string) => `${AVATAR_ART_DIR}/${id}/${v}.webp?v=${AVATAR_ART[id][v]}`;
const hrefs = (markup: string) => [...markup.matchAll(/<image href="([^"]+)"/g)].map((m) => m[1]).sort();
const same = (a: string[], b: string[]) => JSON.stringify(a) === JSON.stringify([...b].sort());
let wrappers = 0;
for (const a of AVATARS) {
  const look = { id: a.id, colour: 7, gem: null };
  const plain = avatarMarkup(look, "w-");
  const tint = ["tint-base", "tint-gloss", "tint-mask"].map((v) => url(a.id, v));
  if (same(hrefs(plain), tint) && plain.includes(`data-avatar-layers="${a.id}"`)) wrappers++;
  else check(false, `${a.id}: the plain avatar points at its three tint layers`);
  for (const [finish, files] of Object.entries(FINISH_FILES)) {
    const m = avatarMarkup({ ...look, finish }, "w-");
    if (same(hrefs(m), files.map((v) => url(a.id, v)))) wrappers++;
    else check(false, `${a.id}: ${finish} points at ${files.join(", ")}`);
  }
  for (const gem of GEM_IDS) {
    const m = avatarMarkup({ ...look, gem }, "w-");
    if (same(hrefs(m), [url(a.id, `gem-${gem}`)]) && m.includes(`data-gem="${gem}"`)) wrappers++;
    else check(false, `${a.id}: gem ${gem} points at gem-${gem}`);
  }
  // A finish takes the gem's place.
  const both = avatarMarkup({ ...look, gem: GEM_IDS[0], finish: "avatar-finish.chrome" }, "w-");
  if (same(hrefs(both), [url(a.id, "chrome")])) wrappers++;
  else check(false, `${a.id}: a finish takes a gem's place`);
}
check(wrappers === 32 * (1 + 7 + 10 + 1), `every wrapper points at its image (${wrappers} of ${32 * 19})`);

/* 3. the tinted composite against the stored reference */
const ref = JSON.parse(gunzipSync(readFileSync(REFERENCE_PATH)).toString()) as {
  size: number;
  colours: number[];
  avatars: Record<string, Record<string, string>>;
};
check(ref.size === PX / BLOCK && JSON.stringify(ref.colours) === JSON.stringify(REFERENCE_COLOURS), "the reference's shape");
/** Allowed: a mean block difference of 1.5 and no block more than 12 off on any channel (0–255). */
const MAX_MEAN = 1.5;
const MAX_BLOCK = 12;
let worstMean = 0;
let worstBlock = 0;
let matched = 0;
for (const a of AVATARS) {
  for (const colour of REFERENCE_COLOURS) {
    const stored = ref.avatars[a.id]?.[String(colour)];
    if (!stored) {
      check(false, `${a.id} colour ${colour}: in the reference`);
      continue;
    }
    const want = Buffer.from(stored, "base64");
    const [, m1] = avatarStops({ id: a.id, colour, gem: null });
    const file = (v: string) => join("public", AVATAR_ART_DIR, a.id, `${v}.webp`);
    const got = await blocksOf(await composite(file("tint-base"), file("tint-mask"), file("tint-gloss"), m1));
    let sum = 0;
    let max = 0;
    for (let i = 0; i < got.length; i++) {
      const d = Math.abs(got[i] - want[i]);
      sum += d;
      max = Math.max(max, d);
    }
    const mean = sum / got.length;
    worstMean = Math.max(worstMean, mean);
    worstBlock = Math.max(worstBlock, max);
    if (want.length === got.length && mean <= MAX_MEAN && max <= MAX_BLOCK) matched++;
    else check(false, `${a.id} colour ${colour}: composite mean ${mean.toFixed(2)}, worst block ${max}`);
  }
}
check(matched === 32 * REFERENCE_COLOURS.length, `every tinted composite matches the reference (${matched} of ${32 * REFERENCE_COLOURS.length})`);
// The composite really is tinted: two colours differ inside the mask.
const f = (v: string) => join("public", AVATAR_ART_DIR, "apex", `${v}.webp`);
const [ca, cb] = await Promise.all(
  [0, 13].map(async (c) => blocksOf(await composite(f("tint-base"), f("tint-mask"), f("tint-gloss"), avatarStops({ id: "apex", colour: c, gem: null })[1]))),
);
check(ca.some((v, i) => Math.abs(v - cb[i]) > 20), "the composite takes the player's colour");

/* 4. the badge and emblem renders (S5 PR B; changed with Joe's approval, 28 Nov 2026) */
{
  const fileOk = async (dir: string, name: string, hash: string | undefined, w: number, h: number, budget: number) => {
    const file = join("public", dir, `${name}.webp`);
    if (!existsSync(file) || !hash) return `${dir}/${name}: missing`;
    const bytes = readFileSync(file);
    const im = await loadImage(bytes);
    if (createHash("sha256").update(bytes).digest("hex").slice(0, 10) !== hash) return `${dir}/${name}: its hash isn't the URL's`;
    if (im.width !== w || im.height !== h) return `${dir}/${name}: ${im.width}×${im.height}, not ${w}×${h}`;
    if (bytes.length > budget) return `${dir}/${name}: ${bytes.length} bytes, over ${budget}`;
    return null;
  };
  let rewardBytes = 0;
  const rewardBad: string[] = [];
  for (const b of BADGES) {
    const why = await fileOk(BADGE_ART_DIR, b.slug, BADGE_ART[b.slug], 128, 128, 16 * 1024);
    if (why) rewardBad.push(why);
    else rewardBytes += statSync(join("public", BADGE_ART_DIR, `${b.slug}.webp`)).size;
    if (badgeArtUrl(b.slug) !== `${BADGE_ART_DIR}/${b.slug}.webp?v=${BADGE_ART[b.slug]}`) rewardBad.push(`${b.slug}: badgeArtUrl isn't its render`);
  }
  check(BADGES.length === 54 && Object.keys(BADGE_ART).length === 54, `all 54 badges rendered (${Object.keys(BADGE_ART).length})`);
  const TIERS = ["spark", "charge", "volt", "surge", "storm", "lightning"] as const;
  for (const t of TIERS) {
    const why = await fileOk(EMBLEM_ART_DIR, t, EMBLEM_ART[t], 503, 578, 64 * 1024);
    if (why) rewardBad.push(why);
    else rewardBytes += statSync(join("public", EMBLEM_ART_DIR, `${t}.webp`)).size;
    const html = renderToStaticMarkup(createElement(Emblem, { tier: t, division: 2, size: 56 }));
    if (!html.includes(`href="${EMBLEM_ART_DIR}/${t}.webp?v=${EMBLEM_ART[t]}"`) || !html.includes('viewBox="-10 -14 140 164"') || !html.includes('width="56"'))
      rewardBad.push(`${t}: the Emblem doesn't draw its render in the shield's box`);
  }
  const top = await fileOk(EMBLEM_ART_DIR, "top500", EMBLEM_ART.top500, 64, 80, 8 * 1024);
  if (top) rewardBad.push(top);
  else rewardBytes += statSync(join("public", EMBLEM_ART_DIR, "top500.webp")).size;
  check(top500EmblemUrl() === `${EMBLEM_ART_DIR}/top500.webp?v=${EMBLEM_ART.top500}`, "the Top 500 emblem is its render");
  // Changed with Joe's approval, 29 Nov 2026 (S5 PR B): the large Top 500, drawn by the Emblem for Top 500 players.
  const big = await fileOk(EMBLEM_ART_DIR, "top500-large", EMBLEM_ART["top500-large"], 503, 578, 64 * 1024);
  if (big) rewardBad.push(big);
  else rewardBytes += statSync(join("public", EMBLEM_ART_DIR, "top500-large.webp")).size;
  const topHtml = renderToStaticMarkup(createElement(Emblem, { tier: "lightning", top500: true, size: 56 }));
  check(
    topHtml.includes(`href="${EMBLEM_ART_DIR}/top500-large.webp?v=${EMBLEM_ART["top500-large"]}"`) && topHtml.includes("data-top500-emblem"),
    "a Top 500 player's Emblem draws the large Top 500",
  );
  // Changed with Joe's approval, 29 Nov 2026 (S5 PR B): the large Top 500 too.
  check(Object.keys(EMBLEM_ART).sort().join() === [...TIERS, "top500", "top500-large"].sort().join(), "the six tiers, Top 500 and the large Top 500 rendered, nothing else");
  check(rewardBytes === REWARD_ART_BYTES, `the data file's total (${REWARD_ART_BYTES}) is the files' (${rewardBytes})`);
  const onDisk = readdirSync(join("public", BADGE_ART_DIR)).length + readdirSync(join("public", EMBLEM_ART_DIR)).length;
  // Changed with Joe's approval, 29 Nov 2026 (S5 PR B): 62 with the large Top 500.
  check(onDisk === 62, `public/identity/badges and emblems hold the 62 files and nothing else (${onDisk})`);
  check(badgeArtUrl("not-a-badge") === "/art/badges/not-a-badge.svg", "a badge without a render keeps its approved SVG");
  for (const why of rewardBad) check(false, why);
  check(rewardBad.length === 0, `every badge and emblem render is in place (${rewardBad.length} problems)`);
}

/* 5. the trophy, medal, podium, award and Captain Joulz renders (S5 lane E, PR C; changed with Joe's approval, 29 Nov 2026) */
{
  const fileOk = async (dir: string, name: string, hash: string | undefined, w: number, h: number, budget: number) => {
    const file = join("public", dir, `${name}.webp`);
    if (!existsSync(file) || !hash) return `${dir}/${name}: missing`;
    const bytes = readFileSync(file);
    const im = await loadImage(bytes);
    if (createHash("sha256").update(bytes).digest("hex").slice(0, 10) !== hash) return `${dir}/${name}: its hash isn't the URL's`;
    if (im.width !== w || im.height !== h) return `${dir}/${name}: ${im.width}×${im.height}, not ${w}×${h}`;
    if (bytes.length > budget) return `${dir}/${name}: ${bytes.length} bytes, over ${budget}`;
    return null;
  };
  const KB = 1024;
  const podiumH = (p: string) => PODIUM_ART_SIZE[p]?.[1] ?? 0;
  // Each folder: the table the app reads, and every file with its pixel size and byte budget (2x the largest draw).
  const PIECES: { dir: string; table: Record<string, string>; files: Record<string, [number, number, number]> }[] = [
    { dir: TROPHY_ART_DIR, table: TROPHY_ART, files: { bronze: [160, 192, 16 * KB], silver: [188, 238, 16 * KB], gold: [224, 317, 24 * KB], championship: [352, 430, 40 * KB] } },
    { dir: MEDAL_ART_DIR, table: MEDAL_ART, files: { gold: [128, 149, 12 * KB], silver: [128, 149, 12 * KB], bronze: [128, 149, 12 * KB] } },
    { dir: PODIUM_ART_DIR, table: PODIUM_ART, files: { "1": [640, podiumH("1"), 24 * KB], "2": [640, podiumH("2"), 24 * KB], "3": [640, podiumH("3"), 24 * KB] } },
    { dir: AWARD_ART_DIR, table: AWARD_ART, files: { fastest: [96, 96, 8 * KB], perfect: [96, 96, 8 * KB], comeback: [96, 96, 8 * KB], close: [96, 96, 8 * KB] } },
    { dir: CAPTAIN_RENDER_DIR, table: CAPTAIN_RENDER_ART, files: { ready: [300, 400, 32 * KB], win: [300, 400, 32 * KB] } },
  ];
  let trophyBytes = 0;
  let trophyFiles = 0;
  const trophyBad: string[] = [];
  for (const { dir, table, files } of PIECES) {
    for (const [name, [w, h, budget]] of Object.entries(files)) {
      const why = await fileOk(dir, name, table[name], w, h, budget);
      if (why) trophyBad.push(why);
      else trophyBytes += statSync(join("public", dir, `${name}.webp`)).size;
    }
    check(Object.keys(table).sort().join() === Object.keys(files).sort().join(), `${dir} renders exactly ${Object.keys(files).sort().join(", ")}, nothing else`);
    check(readdirSync(join("public", dir)).length === Object.keys(files).length, `${dir} holds exactly its ${Object.keys(files).length} files`);
    trophyFiles += Object.keys(files).length;
  }
  check(trophyBytes === TROPHY_ART_BYTES, `the data file's total (${TROPHY_ART_BYTES}) is the files' (${trophyBytes})`);
  check(podiumH("1") > podiumH("2") && podiumH("2") > podiumH("3"), "the podium blocks step down: 1st taller than 2nd taller than 3rd");
  // Each component draws its render in the approved drawing's own box and width, so nothing in a layout moves.
  const boxOf = (b: { x: number; y: number; w: number; h: number }) => `viewBox="${b.x} ${b.y} ${b.w} ${b.h}"`;
  for (const k of ["bronze", "silver", "gold", "championship"] as const) {
    const html = renderToStaticMarkup(createElement(Trophy, { kind: k, size: 80 }));
    if (!html.includes(`href="${TROPHY_ART_DIR}/${k}.webp?v=${TROPHY_ART[k]}"`) || !html.includes(boxOf(TROPHY_BOX[k])) || !html.includes('width="80"') || !html.includes("data-trophy-render"))
      trophyBad.push(`${k}: the Trophy doesn't draw its render in the approved box`);
  }
  for (const [m, label] of [["gold", "1st"], ["silver", "2nd"], ["bronze", "3rd"]] as const) {
    const html = renderToStaticMarkup(createElement(MedalArt, { metal: m, size: 64 }));
    if (!html.includes(`href="${MEDAL_ART_DIR}/${m}.webp?v=${MEDAL_ART[m]}"`) || !html.includes(boxOf(MEDAL_BOX)) || !html.includes('width="64"') || !html.includes("data-medal-render"))
      trophyBad.push(`${label}: the medal art doesn't draw its render in the approved box`);
  }
  for (const pose of ["ready", "win"] as const) {
    const html = renderToStaticMarkup(createElement(Captain, { pose, size: 150 }));
    if (!html.includes(`src="${CAPTAIN_RENDER_DIR}/${pose}.webp?v=${CAPTAIN_RENDER_ART[pose]}"`) || !html.includes('width="150"') || !html.includes('height="200"'))
      trophyBad.push(`${pose}: Captain doesn't draw its render at the approved proportions`);
    check(existsSync(join("public", "art", `captain-joulz-${pose}.svg`)), `the approved Captain ${pose} SVG stays in place`);
  }
  for (const p of [1, 2, 3] as const) {
    const html = renderToStaticMarkup(createElement(PodiumBlock, { place: p }));
    if (!html.includes(`background-image:url(${podiumRender(p)?.href})`) || !html.includes("data-pod-render") || !html.includes(`aspect-ratio:640 / ${podiumH(String(p))}`))
      trophyBad.push(`${p}: the podium block doesn't draw its render at its proportions`);
  }
  // A piece without a render answers null, so its caller draws the approved flat art.
  check([trophyRender("none"), medalRender("none"), captainRender("none"), awardRender("none"), podiumRender(4)].every((v) => v === null), "a piece without a render answers null");
  for (const why of trophyBad) check(false, why);
  check(trophyBad.length === 0, `every trophy, medal, podium, award and Captain render is in place (${trophyFiles} files, ${trophyBad.length} problems)`);
}

console.log(`NOTE largest file ${largest} bytes; set ${(total / 1024 / 1024).toFixed(2)} MB; composite worst mean ${worstMean.toFixed(2)}, worst block ${worstBlock}`);
for (const f of failures.slice(0, 40)) console.log(`FAIL ${f}`);
console.log(`identity-art-check: ${passes} passed, ${failures.length} failed`);
console.log(failures.length ? "FAIL" : "PASS");
process.exit(failures.length ? 1 : 0);

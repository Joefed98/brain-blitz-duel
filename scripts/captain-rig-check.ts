/**
 * captain-rig-check (stage 12 A1): the studio, Captain Joulz's rig and what it renders. No browser, no Blender
 * (renders run in a session through scripts/identity-art/render_all.py); ~2 s.
 *
 * 1. The manifest (scripts/identity-art/render-manifest.json): every piece has its master in its group's masters
 *    folder; every published file exists, is a WebP inside its budget, and its content hash and size are what
 *    src/design/art/captainRig.data.ts says; the data file lists exactly the published files.
 * 2. The run sheet (N3 reads it): eight frames side by side in their frame box.
 * 3. One Captain: the rig's ready and win, straight on in the approved art's box, cover the approved renders
 *    (public/identity/captain/) — silhouette overlap at least 93 %; the rig poses from the same joints the canvas
 *    Captain reads (docs/art/source/captain-poses.json) and its run, dance and victory use hero.renderer.ts's own
 *    timings and sizes.
 * 4. The studio's metals are the --jz-metal-* tokens.
 * 5. The celebrations: all seven are rendered from the rig, each drawn by its redraw behind its one-line switch in
 *    src/config/cosmeticRedraws.ts (Joe turns each on when he approves it), drawing the winner's place, with no
 *    dust, motes, sparkle or confetti in the markup, and every moving layer stopping under prefers-reduced-motion
 *    and Battery saver; no second-pass (cel3) piece is left.
 */
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

import { createCanvas, loadImage } from "@napi-rs/canvas";

const ROOT = join(import.meta.dir, "..");
let passes = 0;
const failures: string[] = [];
function check(ok: boolean, label: string): void {
  if (ok) passes++;
  else {
    failures.push(label);
    console.log(`  FAIL ${label}`);
  }
}

type Piece = { id: string; pose?: string; scene?: string; item?: string; out?: string; approval: string; matches?: string; withdrawn?: boolean };
type Group = { builder: string; size: [number, number]; masters: string; pieces: Piece[]; quality?: number; budget?: number; sheets?: { out: string; frames: string[]; frame: [number, number]; budget: number }[] };
const manifest = JSON.parse(readFileSync(join(ROOT, "scripts/identity-art/render-manifest.json"), "utf8")) as { groups: Record<string, Group> };
const data = await import("../src/design/art/captainRig.data");

const isWebp = (b: Buffer) => b.toString("latin1", 0, 4) === "RIFF" && b.toString("latin1", 8, 12) === "WEBP";
const hash10 = (b: Buffer) => createHash("sha256").update(b).digest("hex").slice(0, 10);

/* 1. the manifest */
const published = new Map<string, number>();
for (const [name, g] of Object.entries(manifest.groups)) {
  check(["captain", "celebrations"].includes(g.builder), `${name}: a builder render_all.py knows (${g.builder})`);
  for (const p of g.pieces) {
    check(["approved", "proposed", "master"].includes(p.approval), `${name}/${p.id}: an approval state`);
    const master = join(ROOT, g.masters, `${p.id}.webp`);
    check(existsSync(master) && isWebp(readFileSync(master)), `${name}/${p.id}: its master is in ${g.masters}`);
    if (p.out) published.set(p.out, g.budget ?? 80 * 1024);
  }
  for (const sh of g.sheets ?? []) published.set(sh.out, sh.budget);
}
let total = 0;
for (const [out, budget] of published) {
  const f = join(ROOT, out);
  if (!existsSync(f)) {
    check(false, `${out} exists`);
    continue;
  }
  const b = readFileSync(f);
  total += b.length;
  check(isWebp(b), `${out} is a WebP`);
  check(b.length <= budget, `${out} is within its budget (${(b.length / 1024).toFixed(1)} of ${(budget / 1024).toFixed(0)} KB)`);
  const url = "/" + out.replace(/^public\//, "");
  check(data.CAPTAIN_RIG_FILES[url] === hash10(b), `${out}: the data file's hash is the file's (${data.CAPTAIN_RIG_FILES[url]} vs ${hash10(b)})`);
}
check(Object.keys(data.CAPTAIN_RIG_FILES).sort().join() === [...published.keys()].map((o) => "/" + o.replace(/^public\//, "")).sort().join(), "the data file lists exactly the published files");
check(data.CAPTAIN_RIG_BYTES === total, `the data file's total (${data.CAPTAIN_RIG_BYTES}) is the files' (${total})`);

/* 2. the run sheet */
const runSheet = manifest.groups.captain!.sheets!.find((s) => s.out.endsWith("/run.webp"))!;
check(runSheet.frames.length === 8 && runSheet.frames.every((f, i) => f === `run-${i}`), "the run sheet is the eight run frames in order");
const sheetImg = await loadImage(readFileSync(join(ROOT, runSheet.out)));
check(sheetImg.width === runSheet.frame[0] * 8 && sheetImg.height === runSheet.frame[1], `the run sheet is 8 frames of ${runSheet.frame.join(" × ")} (${sheetImg.width} × ${sheetImg.height})`);
check(JSON.stringify(data.CAPTAIN_RIG_SHEETS.run) === JSON.stringify({ frame: runSheet.frame, frames: 8 }), "the data file gives the sheet's frame box and count");

/* 3. one Captain */
async function alpha(path: string, w: number, h: number): Promise<Uint8ClampedArray> {
  const img = await loadImage(readFileSync(path));
  const c = createCanvas(w, h);
  const x = c.getContext("2d");
  x.drawImage(img, 0, 0, w, h);
  return x.getImageData(0, 0, w, h).data;
}
for (const p of manifest.groups.captain!.pieces.filter((q) => q.matches)) {
  const [w, h] = manifest.groups.captain!.size;
  const a = await alpha(join(ROOT, p.matches!), w, h);
  const b = await alpha(join(ROOT, manifest.groups.captain!.masters, `${p.id}.webp`), w, h);
  let and = 0;
  let or = 0;
  for (let i = 3; i < a.length; i += 4) {
    const x = a[i]! > 128;
    const y = b[i]! > 128;
    if (x && y) and++;
    if (x || y) or++;
  }
  const iou = and / or;
  check(iou >= 0.93, `the rig's ${p.id} covers the approved ${p.id} render (silhouette overlap ${(iou * 100).toFixed(1)} %, at least 93 %)`);
}
const rig = readFileSync(join(ROOT, "scripts/identity-art/captain_rig.py"), "utf8");
const hero = readFileSync(join(ROOT, "src/lib/arcade/hero.renderer.ts"), "utf8");
check(rig.includes('"docs/art/source/captain-poses.json"'), "the rig poses from captain-poses.json (the canvas Captain's joints)");
const num = (src: string, re: RegExp) => Number(re.exec(src)?.[1]);
check(num(hero, /const CELEBRATION_UNITS = (\d+)/) === num(rig, /CELEBRATION_UNITS = ([\d.]+)/), "the rig's celebration size is hero.renderer.ts's");
check(num(hero, /HERO_DANCE_BEAT_MS = (\d+)/) === num(rig, /\(t \/ ([\d.]+)\) \* math\.pi\)/), "the rig's dance beat is hero.renderer.ts's");
check(num(hero, /HERO_VICTORY_LOOP_MS = (\d+)/) === num(rig, /\(t \/ ([\d.]+)\) \* math\.pi \* 2\) \* 0\.022/), "the rig's victory loop is hero.renderer.ts's");
for (const k of ["0.05", "0.04", "0.06", "0.022", "0.14", "* 14"]) check(rig.includes(k), `the rig keeps hero.renderer.ts's ${k}`);

/* 4. the metals are the tokens */
const tokens = readFileSync(join(ROOT, "src/design/tokens.css"), "utf8");
const studio = readFileSync(join(ROOT, "scripts/identity-art/studio.py"), "utf8");
for (const m of ["gold", "silver", "bronze"]) {
  const stops = [1, 2, 3, 4].map((i) => new RegExp(`--jz-metal-${m}-${i}: (#[0-9A-Fa-f]{6})`).exec(tokens)?.[1]?.toUpperCase());
  const row = new RegExp(`"${m}": \\(([^)]*)\\)`).exec(studio)?.[1]?.toUpperCase() ?? "";
  check(stops.every((s) => !!s && row.includes(s!)), `the studio's ${m} is the --jz-metal-${m} stops`);
}

/* 5. the celebrations */
const R = await import("../src/design/identity/redrawnArt.data");
const { REDRAWN_ART_ON } = await import("../src/config/cosmeticRedraws");
const config = readFileSync(join(ROOT, "src/config/cosmeticRedraws.ts"), "utf8");
const cels = manifest.groups.celebrations!.pieces;
check(cels.length === 7 && new Set(cels.map((c) => c.item)).size === 7, "all seven celebrations are rendered on the rig");
const css = Object.values(R.REDRAWN_COSMETICS_CSS).join("\n");
for (const c of cels) {
  const id = c.item!;
  check(id in REDRAWN_ART_ON && new RegExp(`^  "${id.replace(/\./g, "\\.")}": (true|false),$`, "m").test(config), `${id}: behind its one-line switch`);
  const svg = R.REDRAWN_CELEBRATIONS[id]?.svg ?? "";
  const piece = c.out!.replace(/^public/, "").replace(/\.webp$/, "");
  check(svg.includes(`href="${piece}.webp"`), `${id}: draws its rig render (${piece})`);
  check(svg.includes("{{place}}"), `${id}: draws the winner's place`);
  check(svg.includes("{{avatar}}") && svg.indexOf("{{avatar}}") > svg.indexOf(`href="${piece}.webp"`) && svg.indexOf("{{avatar}}") < svg.indexOf("{{place}}"), `${id}: draws the winner's own avatar on the render (Joe, 4 Dec 2026)`);
  check(!/mote|sparkle|glitter|confetti|twinkle/i.test(svg.replace(/href="[^"]+"/g, "")), `${id}: no dust, motes, sparkle or confetti in its markup`);
  for (const cls of new Set([...svg.matchAll(/class="(rd3-[\w-]+)"/g)].map((m) => m[1]!))) {
    check(new RegExp(`prefers-reduced-motion[^\\n]*\\.${cls}\\{animation:none`).test(css), `${id}: .${cls} stops under prefers-reduced-motion`);
    check(new RegExp(`data-battery-saver\\] \\.jzc \\.${cls}\\{animation:none`).test(css), `${id}: .${cls} stops under Battery saver`);
    check(/clip-path="url\(#\{\{p\}\}r3a\)"/.test(svg), `${id}: its moving light is clipped above the drum's front (never over the place)`);
  }
}
check(!readdirSync(join(ROOT, "public/cosmetics/redrawn")).some((f) => f.startsWith("cel3.")), "no second-pass (cel3) celebration piece is left");
check(statSync(join(ROOT, "scripts/identity-art/render_all.py")).isFile() && readFileSync(join(ROOT, "scripts/identity-art/render_all.py"), "utf8").includes("--check"), "render_all.py has its --check");

console.log(`\ncaptain-rig-check: ${passes} passed, ${failures.length} failed`);
if (failures.length) {
  console.log("FAIL");
  process.exit(1);
}

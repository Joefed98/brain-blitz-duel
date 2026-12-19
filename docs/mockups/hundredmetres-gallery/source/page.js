/* The Hundred Metres gallery page: today's first half beside the stadium redesign at the chosen size. */

/* The game frame header: the race clock is the one big figure (the score replaces it on RUN BANKED). */
function frame(phone, figure, time = 0.6) {
  const f = el(phone, "gf");
  el(f, "gfi", {}, "»");
  el(f, "gfn", {}, "Hundred Metres");
  el(f, "gfs", {}, figure);
  el(f, "gfm", {}, "⋮");
  const bar = el(f, "gfb");
  el(bar, "gfbf", { width: Math.round(time * 100) + "%" });
}
/* The world canvas at the phone's size (DPR 2). */
function world(phone) {
  const c = document.createElement("canvas");
  c.className = "world";
  c.width = W * 2;
  c.height = H * 2;
  c.style.width = W + "px";
  c.style.height = H + "px";
  phone.appendChild(c);
  const ctx = c.getContext("2d");
  ctx.scale(2, 2);
  return ctx;
}
/* The slim HUD: metres, hurdles and the beat meter (the last eight steps: green in rhythm, amber loose, red a stumble). */
function hud(phone, metres, hurdles, beats) {
  const h = el(phone, "hud");
  for (const [k, v] of [["M", metres], ["Hurdles", hurdles]]) {
    const c = el(h, "chip");
    el(c, "chipk", {}, k);
    el(c, "chipv", {}, v);
  }
  const b = el(h, "chip beat");
  el(b, "chipk", {}, "Beat");
  for (const ch of beats) el(b, "bd" + (ch === "." ? "" : " " + ch));
}
const SHOE = `<svg class="shoe" viewBox="0 0 26 26" aria-hidden="true"><path d="M4 17c0-3 1-7 3-9l3 2c2 1 4 1 6 0l1 3c2 1 5 2 5 4v2H4z" fill="none" stroke="#F2C75C" stroke-width="2" stroke-linejoin="round"/><path d="M4 21h18" stroke="#F2C75C" stroke-width="2" stroke-linecap="round"/></svg>`;
/* The two thumb pads: o.next ("L" / "R") glows gold, o.down is pressed, o.swipe shows the swipe-up trail, o.dip the
   swipe-down trail (the dip at the line), o.off dims both (o.dip's pad stays lit). */
function pads(phone, o = {}) {
  const p = el(phone, "pads", { height: PADS });
  if (o.hint) el(p, "pads-hint", {}, o.hint);
  for (const side of ["L", "R"]) {
    const d = el(p, "pad" + (o.next === side ? " next" : "") + (o.down === side ? " down" : "") + (o.swipe === side ? " swipe" : "") + (o.dip === side ? " dip" : "") + (o.off && o.dip !== side ? " off" : ""));
    const icon = document.createElement("div");
    icon.innerHTML = SHOE;
    icon.firstChild.style.transform = side === "L" ? "scaleX(-1)" : "none";
    d.appendChild(icon.firstChild);
    el(d, "padk", {}, side === "L" ? "LEFT" : "RIGHT");
  }
}
function centred(parent, y, text, cls) {
  const j = el(parent, "juice " + (cls || ""), { top: y }, text);
  j.style.left = "50%";
  j.style.transform = "translateX(-50%)";
  return j;
}
/* A race frame. o: pos (metres), clock, metres, hurdles, beats, runner {kind, phase, lean, air, dust}, scene extras. */
function race(p, o) {
  frame(p, o.figure ?? o.clock, o.time ?? 0.5);
  const ctx = world(p);
  stadium(ctx, o);
  runner(ctx, o.runner || {});
  hud(p, o.metres, o.hurdles, o.beats);
  pads(p, o.pads || {});
}
/* The video board in the stand showing the photo finish: a slit-camera strip of the runner crossing the line. */
function photoBoard(p, time, sub) {
  const b = boardRect();
  const box = el(p, "board", { left: b.x, top: b.y, width: b.w, height: b.h });
  const c = document.createElement("canvas");
  c.width = b.w * 2; c.height = b.h * 2; c.style.width = b.w + "px"; c.style.height = b.h + "px";
  box.appendChild(c);
  const ctx = c.getContext("2d");
  ctx.scale(2, 2);
  // The photo-finish look: a pale track band, time marks along the bottom, the red finish line, the runner dipping.
  const g = ctx.createLinearGradient(0, 0, 0, b.h);
  g.addColorStop(0, "#c9c2b8"); g.addColorStop(1, "#9d8f82");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, b.w, b.h);
  ctx.fillStyle = "rgba(0,0,0,0.12)";
  for (let x = 0; x < b.w; x += 3) ctx.fillRect(x, 0, 1, b.h);
  ctx.fillStyle = "#C81E3A";
  ctx.fillRect(b.w * 0.58, 0, 2, b.h);
  ctx.filter = "grayscale(1) contrast(1.15)";
  HMCaptain.draw(ctx, "run", b.w * 0.5, b.h * 0.86, b.h * 0.62, 0.25, 0.5);
  ctx.filter = "none";
  ctx.fillStyle = "#111";
  for (let x = 0; x < b.w; x += 10) ctx.fillRect(x, b.h - 4, 1, x % 50 ? 2 : 4);
  el(box, "boardt", {}, "PHOTO FINISH");
  el(box, "boardv", { bottom: "auto", top: "4px" }, time);
  if (sub) el(box, "boards", {}, sub);
}
/* The scoreboard's plain lines on the video board (the loss). */
function textBoard(p, title, big, sub) {
  const b = boardRect();
  const box = el(p, "board", { left: b.x, top: b.y, width: b.w, height: b.h, background: "linear-gradient(180deg, #101634, #06081A)" });
  el(box, "boardt", {}, title);
  el(box, "boardv", { color: "#fff", right: "auto", left: "50%", bottom: "auto", top: "50%", transform: "translate(-50%, -55%)", fontSize: "38px", lineHeight: "40px" }, big);
  if (sub) el(box, "boards", { color: "#FFE7A6" }, sub);
}
function banked(p, score) {
  p.querySelector(".gfs").textContent = String(score);
  el(p, "banked", { top: WB - 52 }, "RUN BANKED");
}

/* ---- The reveal: a picture of the run. ---- */
const SPLITS_WIN = [1.86, 1.12, 1.04, 1.01, 0.99, 0.98, 1.0, 0.97, 0.99, 1.02];
/* One colour each, in the key, the YOUR RACE strip and the 10 m bars. */
const RV = { rhythm: "#3DDC84", off: "#8F9BBF", stumble: "#FF3B5C", dip: "#F2C75C" };
function reveal(p, o) {
  const r = el(p, "rv");
  const hd = el(r, "rvhd");
  el(hd, "rvname", {}, "Hundred Metres");
  el(hd, "rvsub", {}, o.sub);
  el(r, "rvscore", {}, String(o.score));
  el(r, "rvline", { "data-fit": "1" }, o.line);
  // The picture: the 100 m from above, a lane long: the rhythm trail, every hurdle cleared (white) or knocked (red),
  // each stumble a red tick, and the captain where the run ended.
  const ph = H > 700 ? 190 : 112, pw = W - 32;
  const pic = el(r, "rvpic", { height: ph });
  const c = document.createElement("canvas");
  c.width = pw * 2; c.height = ph * 2; c.style.width = pw + "px"; c.style.height = ph + "px";
  pic.appendChild(c);
  const ctx = c.getContext("2d");
  ctx.scale(2, 2);
  const bg = ctx.createLinearGradient(0, 0, 0, ph);
  bg.addColorStop(0, "#0B1030"); bg.addColorStop(0.42, "#2A1A48"); bg.addColorStop(0.42, "#9a3c22"); bg.addColorStop(1, "#7e3019");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, pw, ph);
  const L = 12, Rr = pw - 14, mx = (m) => L + ((Rr - L) * m) / 100;
  const ly = ph * 0.62, lh = ph * 0.2;
  ctx.fillStyle = "rgba(255,255,255,0.65)";
  ctx.fillRect(0, ly - 1, pw, 1.5);
  ctx.fillRect(0, ly + lh, pw, 1.5);
  for (const [a, b, good] of o.trail) {
    ctx.fillStyle = good ? RV.rhythm : RV.off;
    ctx.fillRect(mx(a), ly + lh * 0.3, mx(b) - mx(a), lh * 0.4);
  }
  if (o.end < 100) {
    ctx.fillStyle = "rgba(4,4,12,0.5)";
    ctx.fillRect(mx(o.end), ly - 2, Rr - mx(o.end) + 14, lh + 4);
  }
  if (o.dip != null) {
    // The dip zone (the last 3 m) glows, and a gold notch above the lane marks where the dip came.
    ctx.fillStyle = RV.dip;
    ctx.fillRect(mx(97), ly + lh * 0.3, mx(100) - mx(97), lh * 0.4);
    ctx.fillStyle = RV.dip;
    ctx.beginPath();
    ctx.moveTo(mx(o.dip), ly + lh + 2); ctx.lineTo(mx(o.dip) - 5, ly + lh + 10); ctx.lineTo(mx(o.dip) + 5, ly + lh + 10);
    ctx.fill();
  }
  ctx.fillStyle = "#fff";
  ctx.fillRect(mx(100) - 1, ly - 6, 3, lh + 12);
  HURDLES.forEach((m, i) => {
    const st = o.hurdles[i];
    ctx.fillStyle = st === 1 ? "#E8ECF5" : st === 0 ? RV.stumble : "rgba(255,255,255,0.35)";
    ctx.fillRect(mx(m) - 1.5, ly - 12, 3, 12);
    ctx.fillRect(mx(m) - 4, ly - 13, 8, 3);
  });
  for (const m of o.stumbles) {
    ctx.fillStyle = RV.stumble;
    ctx.beginPath();
    ctx.moveTo(mx(m), ly + lh + 4); ctx.lineTo(mx(m) - 4, ly + lh + 11); ctx.lineTo(mx(m) + 4, ly + lh + 11);
    ctx.fill();
  }
  const ch = ph * 0.36;
  HMCaptain.draw(ctx, o.end >= 100 ? "win" : "ready", Math.min(mx(o.end) - (o.end >= 100 ? ch * 0.32 : 0), Rr - ch * 0.34), ly + lh * 0.5, ch, 0, 0);
  for (const [m, t] of [[0, "0"], [50, "50 m"], [100, "100"]]) {
    const lb = el(pic, "rvlbl", { left: Math.round(mx(m) - (m === 0 ? 0 : m === 100 ? 22 : 16)), top: ph - 15 }, t);
  }
  el(pic, "rvlbl", { left: 10, top: 6, color: "#FFE7A6" }, o.picTitle);
  const key = el(r, "rvkey");
  for (const [k, cls] of [["in rhythm", RV.rhythm], ["off the beat", RV.off], ["stumble / knock", RV.stumble], ...(o.dip != null ? [["dip", RV.dip]] : [])]) {
    const t = el(key, "rvkt");
    const i = document.createElement("i");
    i.style.background = cls;
    t.appendChild(i);
    t.appendChild(document.createTextNode(k));
  }
  // Each 10 m: a bar as tall as the split is quick, in the colour of how it was run (the key's): the dip's bar gold,
  // a stretch with a stumble red, one mostly off the beat grey, else green.
  el(r, "rvh", {}, "Each 10 metres");
  const row = el(r, "rvsplits", { height: H > 700 ? 150 : 92 });
  const shown = o.splits.filter((s) => s != null);
  const best = Math.min(...shown);
  o.splits.forEach((s, i) => {
    const col = el(row, "rvs");
    if (s == null) { el(col, "rvsb miss", { height: 6 }); }
    else {
      const hgt = Math.round((H > 700 ? 112 : 62) * (best / s));
      const lo = i * 10, hi = lo + 10;
      const off = o.trail.reduce((t, [a, b, good]) => t + (good ? 0 : Math.max(0, Math.min(b, hi) - Math.max(a, lo))), 0);
      const kind = o.dip != null && i === Math.min(9, Math.floor(o.dip / 10)) ? "dip" : o.stumbles.some((m) => m >= lo && m < hi) ? "stumble" : off >= 5 ? "off" : "rhythm";
      el(col, "rvsb", { height: hgt, background: RV[kind] }).dataset.kind = kind;
      el(col, "rvsv", { bottom: 18 + hgt }, s.toFixed(2));
    }
    el(col, "rvst", {}, String((i + 1) * 10));
  });
  const nums = el(r, "rvnums");
  for (const [k, v] of o.nums) {
    const b = el(nums, "rvnum");
    el(b, "rvv", {}, v);
    el(b, "rvk", {}, k);
  }
}

const today = (file) => (p) => { const i = document.createElement("img"); i.className = "today"; i.src = `assets/today/sprint-${SIZE}-${file}.jpg`; p.appendChild(i); };
const capW = Math.round(CAPT_H * 0.48);
const FRAMES = [
  { id: "today-race", tag: "Today", today: true, cap: "Today, mid-race: a stick figure on one brown lane in a dark navy box, four large pills at the top, two plain buttons.", draw: today("race") },
  { id: "new-set", tag: "New · set", cap: `New: the floodlit stadium on the broadcast camera, side on, filling the screen to the pads. Captain Joulz in lane 6 (about ${Math.round((capW / W) * 100)} % of the width), eight lanes with hurdles in every one. "SET" is a small word; the pads wait, the left one lit.`,
    draw: (p) => { race(p, { pos: -0.6, clock: "0.00", metres: "0", hurdles: "0/10", beats: "........", runner: { kind: "ready" }, pads: { next: "L", hint: "TAP LEFT, RIGHT · SWIPE UP TO JUMP" } }); centred(p, LANES[0].y + 10, "SET", "pill"); } },
  { id: "new-race", tag: "New · race", cap: "Racing in rhythm: the crowd streaks past, the next hurdle's take-off window glows gold in his lane, the beat meter all green, the next pad lit and the pressed one sunk.",
    draw: (p) => race(p, { pos: 34.4, blur: true, strip: [38.5 - 2.4, 38.5 - 0.6], cleared: [0, 1, 2], clock: "4.18", metres: "36", hurdles: "3/10", beats: "gggggggg", runner: { kind: "run", phase: 0.25, speedLines: true }, pads: { next: "R", down: "L" } }) },
  { id: "new-hurdle", tag: "New · hurdle", cap: "Over a hurdle: the swipe up lifts him clear, the hurdle's top bar turns gold, \"CLEAR\" as a small juice word by it.",
    draw: (p) => { race(p, { pos: 39.9, blur: true, cleared: [0, 1, 2, 3], clock: "4.41", metres: "39", hurdles: "4/10", beats: "gggggggg", runner: { kind: "run", phase: 0.25, lean: 0.22, air: CAPT_H * 0.5, speedLines: true }, pads: { swipe: "R" } }); el(p, "juice", { left: RUNNER_X + CAPT_H * 0.4, top: LANES[MY].y - CAPT_H * 0.9 }, "CLEAR"); } },
  { id: "new-stumble", tag: "New · stumble", cap: "A stumble: the same thumb twice. He pitches forward in a puff of tartan, the beat meter's last step red, \"STUMBLE\" small and red; the pads dim for the moment he finds his feet.",
    draw: (p) => { race(p, { pos: 52.6, clock: "6.32", cleared: [0, 1, 2, 3, 4], metres: "52", hurdles: "5/10", beats: "gggggagr", runner: { kind: "run", phase: 0.6, lean: 0.55, dust: true }, pads: { off: true } }); el(p, "juice red", { left: RUNNER_X + CAPT_H * 0.35, top: LANES[MY].y - CAPT_H * 0.95 }, "STUMBLE"); } },
  { id: "win-1-dip", tag: "Win · the dip", cap: "Win, in the world: the dip at the line, now a real move. The last 3 m of his lane glow gold (the dip zone); a swipe down from a pad (its trail drawn down) and he throws his chest at the tape 0.6 m out, inside the last metre, so the whole 0.5 s comes off: \"DIP −0.5 s\" small by him, flashes in the stand.",
    draw: (p) => { race(p, { pos: 99.4, finish: true, tape: "whole", flash: true, cheer: true, strip: [97, 100], cleared: [0,1,2,3,4,5,6,7,8,9], clock: "10.94", metres: "99", hurdles: "10/10", beats: "gggggggg", runner: { kind: "run", phase: 0.25, lean: 0.62, speedLines: true }, pads: { off: true, dip: "R", down: "R" } }); el(p, "juice", { left: RUNNER_X + CAPT_H * 1.15, top: LANES[MY].y - CAPT_H * 0.3 }, "DIP −0.5 s"); } },
  { id: "win-2-photo-finish", tag: "Win · 2", cap: "The photo finish on the stadium's video board: the slit-camera picture of his dip on the red line, the time with the dip already taken off and \"DIP −0.5 S\" under it, while he celebrates in his lane below.",
    draw: (p) => { race(p, { pos: 102.5, finish: true, tape: "broken", board: true, cheer: true, cleared: [0,1,2,3,4,5,6,7,8,9], clock: "10.94", metres: "100", hurdles: "10/10", beats: "gggggggg", runner: { kind: "win" }, pads: { off: true } }); photoBoard(p, "10.94", "DIP −0.5 S"); } },
  { id: "win-3-run-banked", tag: "Win · banked", cap: "Then a small RUN BANKED pill above the pads; the header's figure turns from the time to the score, so no figure shows twice.",
    draw: (p) => { race(p, { pos: 102.5, finish: true, tape: "broken", board: true, cheer: true, cleared: [0,1,2,3,4,5,6,7,8,9], clock: "10.94", metres: "100", hurdles: "10/10", beats: "gggggggg", runner: { kind: "win" }, pads: { off: true } }); photoBoard(p, "10.94", "DIP −0.5 S"); banked(p, 196); } },
  { id: "loss-1-buzzer", tag: "Loss · 1", cap: "Loss (the buzzer at 82 m): he pulls up; the track ahead dims, his lane shows the green trail of the metres run in rhythm (what scores) and grey where he was off the beat, the reveal's colours; \"TIME\" small and red, the board shows the distance.",
    draw: (p) => { race(p, { pos: 82, dimFrom: 82.6, trail: [[0, 9, true], [9, 12, false], [12, 41, true], [41, 47, false], [47, 70, true], [70, 76, false], [76, 82, true]], board: true, knocked: [3, 6], cleared: [0, 1, 2, 4, 5, 7, 8], clock: "25.00", time: 0, metres: "82", hurdles: "7/10", beats: "ggagrgag", runner: { kind: "ready" }, pads: { off: true } }); textBoard(p, "TIME", "82 m", "64 M IN RHYTHM"); centred(p, LANES[0].y + 10, "TIME · 18 M SHORT", "pill red"); } },
  { id: "loss-2-run-banked", tag: "Loss · banked", cap: "Then RUN BANKED; the header shows the score (credit for the 64 m run in rhythm).",
    draw: (p) => { race(p, { pos: 82, dimFrom: 82.6, trail: [[0, 9, true], [9, 12, false], [12, 41, true], [41, 47, false], [47, 70, true], [70, 76, false], [76, 82, true]], board: true, knocked: [3, 6], cleared: [0, 1, 2, 4, 5, 7, 8], clock: "25.00", time: 0, metres: "82", hurdles: "7/10", beats: "ggagrgag", runner: { kind: "ready" }, pads: { off: true } }); textBoard(p, "TIME", "82 m", "64 M IN RHYTHM"); banked(p, 83); } },
  { id: "today-reveal", tag: "Today · reveal", today: true, cap: "Today's reveal: four numbers and the 10 m split bars.", draw: today("reveal") },
  { id: "reveal-win", tag: "Reveal · finish", cap: "New reveal: the score, one line, then a picture of the run: the 100 m a lane long in four colours, the same in the picture, the key and the bars: green in rhythm, grey off the beat, red a stumble or knocked hurdle, gold the dip (the last 3 m lit gold and a gold notch under the lane 0.6 m out). Hurdles cleared stand white. Then each 10 m as bars, each in the colour of how that stretch was run, the last one (where the dip came) gold, and the numbers with the dip listed: −0.5 s.",
    draw: (p) => reveal(p, { sub: "Finished", score: 196, line: "10.94 s · 10 clean hurdles · dip −0.5 s", picTitle: "YOUR RACE", end: 100, dip: 99.4, trail: [[0, 100, true]], hurdles: [1,1,1,1,1,1,1,1,1,1], stumbles: [], splits: SPLITS_WIN,
      nums: [["Time", "10.94 s"], ["Dip", "−0.5 s"], ["Top speed", "37 km/h"], ["Hurdles", "10/10"]] }) },
  { id: "reveal-loss", tag: "Reveal · buzzer", cap: "The same after the buzzer: the trail grey where he was off the beat, two hurdles red, three stumbles, the track past 82 m dimmed, the splits stopping at 80 m.",
    draw: (p) => reveal(p, { sub: "Time · the buzzer", score: 83, line: "82 m · 64 m in rhythm · 3 stumbles", picTitle: "YOUR RACE", end: 82, trail: [[0, 9, true], [9, 12, false], [12, 41, true], [41, 47, false], [47, 70, true], [70, 76, false], [76, 82, true]], hurdles: [1,1,1,0,1,1,0,1,1,null], stumbles: [10, 43, 72],
      splits: [2.1, 1.6, 1.9, 2.4, 2.0, 2.7, 2.3, 2.6, null, null], nums: [["Distance", "82 m"], ["In rhythm", "64 m"], ["Stumbles", "3"]] }) },
];
const NOTES = `
<h2>What changes (display only)</h2>
<p>Rules, deal and scoring are unchanged (<span class="stamp">sprintRev 1</span>, still unregistered): the same race, tap log and grading; this is the look only.</p>
<p><b>The stadium.</b> A floodlit night stadium on the broadcast camera, side on: two light towers with their bloom, a crowd drawn seat by seat in three tiers, LED boards along the track, eight lanes of tartan with hurdles in every lane, the runner's lane lit. It fills the screen from the header down to the pads, which sit on the near apron. Captain Joulz is drawn by the real renderer (<code>src/lib/arcade/hero.renderer.ts</code>, bundled into the page) at the arcade art standard's size.</p>
<p><b>The controls</b> are two large pads with a shoe each, LEFT and RIGHT; the one to tap next glows gold, a pressed pad sinks, a swipe up shows its trail and a swipe down (the dip) its trail downward. One slim HUD row: metres, hurdles and an eight-step beat meter. The race clock is the header's big figure, and turns into the score on RUN BANKED.</p>
<p><b>The dip</b> (Joe, 14 Dec 2026, a rule in <span class="stamp">sprintRev 1</span>): a swipe down from either pad in the last 3 m takes up to 0.5 s off the time, all of it inside the last metre. The last 3 m of his lane glow gold as he reaches them; a good dip shows "DIP −0.5 s" as a small juice word, the photo finish's time already has it off, and the reveal lists it and marks it on the picture.</p>
<p><b>Finishes in the world.</b> Win: the dip at the line through the tape, flashes in the stand, then the photo finish on the video board and a small RUN BANKED pill. Loss: he pulls up at the buzzer, the track ahead dims, his lane shows the metres run in rhythm (which is what the credit counts) in green, the reveal's colour for it.</p>
<p><b>The reveal</b> is a picture of the run (the trail, hurdles and stumbles along 100 m) above the 10 m splits. Everything in it is in the server's stored breakdown already except where each stumble and off-beat stretch fell, which the replay can store (no stamp).</p>
<p><b>Later, not drawn here</b> (as agreed for the first half): ghosts of the other runners in a room's lanes and the 16-lane TV view. The eight lanes are drawn empty for them.</p>`;

function gallery() {
  document.title = "Hundred Metres · gallery (mockup)";
  const page = el(document.body, "page");
  const top = el(page, "top");
  el(top, "back", {}, "Mockups only · nothing here is built");
  const sz = el(top, "sizes");
  for (const k of Object.keys(SIZES)) {
    const b = document.createElement("a");
    b.href = `?size=${k}`;
    b.textContent = k.replace("x", " × ");
    b.className = "sz" + (k === SIZE ? " on" : "");
    sz.appendChild(b);
  }
  el(page, "h1", {}, "Hundred Metres");
  el(page, "intro", {}, "Today's Hundred Metres (first half, draft PR #700) beside the redesign to the Sports gallery's art standard signed off on 14 Dec 2026: a floodlit stadium filling the screen, Captain Joulz as the runner, the pads drawn and obvious, a slim HUD, an in-world win (the dip and the photo finish) and loss, and a reveal that draws the run.");
  const strip = el(page, "strip");
  FRAMES.forEach((f, n) => {
    const fig = el(strip, "fig", { width: W });
    fig.dataset.shot = `${String(n + 1).padStart(2, "0")}-${f.id}`;
    const hd = el(fig, "fighd");
    el(hd, "tag" + (f.today ? " today" : ""), {}, f.tag);
    el(fig, "cap", {}, f.cap);
    const phone = el(fig, "phone", { width: W, height: H });
    phone.dataset.phone = "1";
    f.draw(phone);
  });
  const n = el(page, "notes");
  n.innerHTML = NOTES;
}
document.body.dataset.pending = "1";
document.fonts.load("900 12px Archivo").then(() => { (window.HM_PAGE || gallery)(); fitAll(); delete document.body.dataset.pending; });
function fitAll() {
  for (const e of document.querySelectorAll(".chipv, .chipk, .juice, .padk, .rvline, .rvv, .rvk, .boardt, .boardv, .boards, .gfn, [data-fit]")) {
    e.style.whiteSpace = "nowrap";
    let fs = parseFloat(getComputedStyle(e).fontSize);
    const over = () => e.scrollWidth > e.clientWidth + 0.5;
    while (over() && fs > 10) { fs -= 0.5; e.style.fontSize = fs + "px"; }
  }
}

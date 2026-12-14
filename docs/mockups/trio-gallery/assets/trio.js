/* Trio gallery phone (mockup only): draws one screen from the real deals in data.json. See trio.html for the query. */
(async function () {
  "use strict";
  const D = await (await fetch("assets/data.json")).json();
  const q = new URLSearchParams(location.search);
  const s = q.get("s") || "play", lv = q.get("lv") === "easy" ? "easy" : "normal";
  const set = D[lv], run = set.good, weak = set.weak;
  const goal = run.puzzle.goal, dims = lv === "easy" ? 3 : 4, steps = run.steps;
  const $ = (id) => document.getElementById(id);
  const VW = innerWidth, VH = innerHeight;

  /* ---- our own cards: three shapes (bolt, wedge, crest), three fills (solid, hollow, striped), three colours, one to three ---- */
  const PATHS = ["M13 2 5 13h6l-1 9 9-12h-6z", "M12 3 22 21H2z", "M4 4h16v9c0 4-4 7-8 9-4-2-8-5-8-9z"];
  const COLS = ["var(--jz-player-2)", "var(--jz-player-4)", "var(--jz-player-7)"];
  const dig = (c) => [c % 3, Math.floor(c / 3) % 3, Math.floor(c / 9) % 3, Math.floor(c / 27) % 3];
  const isTrio = (a, b, c) => { const x = dig(a), y = dig(b), z = dig(c); for (let d = 0; d < dims; d++) if ((x[d] + y[d] + z[d]) % 3) return false; return true; };
  const trios = (t) => { const o = []; for (let a = 0; a < 12; a++) for (let b = a + 1; b < 12; b++) for (let c = b + 1; c < 12; c++) if (t[a] != null && t[b] != null && t[c] != null && isTrio(t[a], t[b], t[c])) o.push([a, b, c]); return o; };
  let uid = 0;
  /* Round 2 (Joe, 14 Dec): crisp marks. Each mark is drawn in real pixels at its own size (viewBox = the pixel box, an even
     number, placed on whole pixels), strokes are a fixed pixel width that never scales, the corners are mitred, stripes sit on
     whole pixels, and there is no blur, glow or shadow on any mark. Solid is a fill with a light keyline, hollow a 3 px line,
     striped a 3 px line with 2 px bars. */
  const KEY = (c) => `color-mix(in srgb, ${c} 55%, #fff)`;
  function mark(shape, colour, fill, mono, px) {
    const d = PATHS[shape], c = mono || COLS[colour], id = "cp" + ++uid, sc = px / 24;
    const line = (w, col) => `stroke="${col}" stroke-width="${w}" vector-effect="non-scaling-stroke" stroke-linejoin="miter" stroke-miterlimit="6"`;
    const g = (inner) => `<g transform="scale(${sc})">${inner}</g>`;
    let inner;
    if (fill === 0) inner = g(`<path d="${d}" fill="${c}" ${line(1.5, mono ? c : KEY(c))}/>`);
    else if (fill === 1) inner = g(`<path d="${d}" fill="none" ${line(3, c)}/>`);
    else {
      const bars = [0.2, 0.36, 0.52, 0.68, 0.84].map((f) => `<line x1="0" x2="${px}" y1="${Math.round(f * px)}" y2="${Math.round(f * px)}" stroke="${c}" stroke-width="2" shape-rendering="crispEdges"/>`).join("");
      inner = `<defs><clipPath id="${id}"><path transform="scale(${sc})" d="${d}"/></clipPath></defs><g clip-path="url(#${id})">${bars}</g>` + g(`<path d="${d}" fill="none" ${line(3, c)}/>`);
    }
    return `<svg class="m" viewBox="0 0 ${px} ${px}" width="${px}" height="${px}" shape-rendering="geometricPrecision" aria-hidden="true">${inner}</svg>`;
  }
  const faceOf = (card, mono, px) => { const [sh, co, nu, fi] = dig(card); return Array.from({ length: nu + 1 }, () => mark(sh, co, fi, mono, px)).join(""); };
  const tick = '<svg viewBox="0 0 16 16"><path d="M3 8.5 6.5 12 13 4.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  /* ---- chrome ---- */
  function ring(left) {
    const r = 21, c = 2 * Math.PI * r, f = Math.max(0, left / 90);
    return `<div class="ring ${left <= 0 ? "out" : ""}"><svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="${r}" fill="none" stroke="var(--jz-line)" stroke-width="4"/><circle cx="24" cy="24" r="${r}" fill="none" stroke="${left < 15 ? "var(--jz-red)" : "var(--jz-gold)"}" stroke-width="4" stroke-linecap="round" stroke-dasharray="${c * f} ${c}" transform="rotate(-90 24 24)"/></svg><span>${Math.max(0, Math.round(left))}</span></div>`;
  }
  const header = (left, sub) => { $("hdr").innerHTML = `<div><div class="nm">Trio</div><div class="sub"><b>Pattern</b> · ${sub || (lv === "easy" ? "Easy" : "Normal")}</div></div>${ring(left)}<div class="rt"><span class="ic">?</span><span class="ic">♪</span></div>`; };
  const figure = (n, o = {}) => {
    const fig = $("fig"); fig.dataset.tone = o.tone || "";
    const pips = Array.from({ length: goal }, (_, i) => `<u class="${i < n ? "f" : ""}"></u>`).join("");
    fig.innerHTML = `<div class="row"><span class="n">${n}</span><span class="g">/ ${goal}</span><span class="k">trios</span></div><div class="pips">${pips}</div>${o.bonus ? `<div class="bonus">${o.bonus}</div>` : ""}`;
  };
  const foundTo = (i) => steps.slice(1, i + 1).filter((x) => x.outcome === "found").length;

  /* ---- sizes: cards fill the width (Easy 84 % of it), the table centred between the figure and the dock ---- */
  function layout() {
    const play = $("play"), pw = play.clientWidth, ph = play.clientHeight, gap = 10;
    const boardW = lv === "easy" ? Math.round(pw * 0.84) : pw - 20;
    const cw = (boardW - 2 * gap) / 3, ch = Math.min(cw * 1.25, (ph - 8 - 3 * gap) / 4); // as tall as the height left allows, up to 1.25 times the width
    const mg = 4, row = cw >= ch * 0.98;
    const ms = row ? Math.min((cw * 0.92 - 2 * mg) / 3, ch * 0.6) : Math.min(cw * 0.5, (ch * 0.88 - 2 * mg) / 3);
    const ev = (v) => 2 * Math.floor(v / 2); // whole, even pixels, so marks centre on whole pixels
    return { cw: ev(cw), ch: ev(ch), gap, mg, ms: ev(ms), row, pw, ph };
  }
  function tableHtml(table, L, f = {}) {
    const cls = (i) => [f.sel?.has(i) && "sel", f.found?.has(i) && "found", f.bad?.has(i) && "bad", f.dim?.has(i) && "dim", f.glow?.has(i) && "glow", f.hint?.has(i) && "hint"].filter(Boolean).join(" ");
    let h = `<div class="tbl" ${f.lock ? "data-lock" : ""} style="--cw:${L.cw}px;--ch:${L.ch}px;--gap:${L.gap}px;--mg:${L.mg}px;--ms:${L.ms}px">`;
    table.forEach((c, i) => {
      if (c == null) { h += '<div class="tc empty"></div>'; return; }
      h += `<div class="tc ${cls(i)}" style="${L.row ? "flex-direction:row" : ""}">${faceOf(c, null, L.ms)}${f.bad?.has(i) ? '<span class="xx">×</span>' : ""}${f.found?.has(i) ? `<span class="ck">${tick}</span>` : ""}</div>`;
    });
    return h + "</div>";
  }
  // the table sits on whole pixels: when the room left over would split into half pixels, 1 px of padding takes the odd one up
  function put(html, L) {
    const play = $("play"); play.style.padding = "0";
    play.innerHTML = html;
    const bw = 3 * L.cw + 2 * L.gap, bh = 4 * L.ch + 3 * L.gap;
    play.style.paddingLeft = (play.clientWidth - bw) % 2 ? "1px" : "0";
    play.style.paddingTop = (play.clientHeight - bh) % 2 ? "1px" : "0";
  }
  const center = (i, L) => ({ x: (i % 3) * (L.cw + L.gap) + L.cw / 2, y: Math.floor(i / 3) * (L.ch + L.gap) + L.ch / 2 });
  const firstMark = (card, px) => { const f = faceOf(card, null, px); return f.slice(0, f.indexOf("</svg>") + 6); };
  const slotsHtml = (cards, bad) => `<div class="slots">${[0, 1, 2].map((i) => (cards[i] != null ? `<div class="sl ${bad ? "bad" : "on"}">${firstMark(cards[i], bad ? 24 : 28)}</div>` : '<div class="sl"></div>')).join("")}</div>`;
  const dock = (cards, tx, o = {}) => {
    const d = $("dock"); if (o.lock) d.dataset.lock = "1";
    d.innerHTML = `${slotsHtml(cards, o.bad)}<div class="tx"><b>${tx[0]}</b><span>${tx[1]}</span></div>${o.drain != null ? `<div class="drain" style="width:${o.drain}%"></div>` : ""}`;
  };

  /* ---- screens ---- */
  const timeLeft = (i) => 90 - steps[i].t / 1000;
  const nextClaim = (i) => steps[i + 1].claim;
  function startFrame() { return lv === "easy" ? 2 : 3; }

  function play() {
    const i = startFrame(), n = foundTo(i);
    header(timeLeft(i)); figure(n);
    const L = layout(), pick = nextClaim(i), t = steps[i].table;
    put(tableHtml(t, L, { sel: new Set([pick[0]]) }), L);
    dock([t[pick[0]]], ["Pick three cards", "1 of 3 · a wrong claim locks 3 s"]);
  }
  function select() {
    const i = startFrame() - 1, n = foundTo(i);
    header(timeLeft(i)); figure(n);
    const L = layout(), pick = nextClaim(i), t = steps[i].table;
    put(tableHtml(t, L, { sel: new Set(pick) }), L);
    dock(pick.map((x) => t[x]), ["Three picked", "Tap one to put it back"]);
  }
  function found() {
    let i = steps.findIndex((x, k) => k >= startFrame() && x.outcome === "found"); const n = foundTo(i);
    header(timeLeft(i)); figure(n);
    const L = layout(), pick = steps[i].claim, t = steps[i - 1].table, cs = pick.map((x) => center(x, L));
    put(tableHtml(t, L, { found: new Set(pick) }), L);
    const tb = $("play").firstChild; tb.insertAdjacentHTML("beforeend", `<div class="pop" style="left:${Math.round((cs[0].x + cs[2].x) / 2)}px;top:-30px">Trio! +1</div>`);
    dock(pick.map((x) => t[x]), ["Trio!", `${n} of ${goal}${n >= goal ? " · goal reached" : ""}`]);
    $("dock").querySelector(".tx b").style.color = "var(--jz-gold)";
  }
  function lock() {
    const i = 1, n = foundTo(i);
    header(timeLeft(i) - 6); figure(n);
    const L = layout(), t = steps[i].table;
    let bad = null; outer: for (let a = 0; a < 12; a++) for (let b = a + 1; b < 12; b++) for (let c = b + 1; c < 12; c++) if (!isTrio(t[a], t[b], t[c]) && (a + b + c) % 4 === 0) { bad = [a, b, c]; break outer; }
    put(tableHtml(t, L, { bad: new Set(bad), lock: true }), L);
    $("play").firstChild.insertAdjacentHTML("beforeend", `<div class="veil"><i style="width:30%"></i></div>`);
    dock(bad.map((x) => t[x]), ["Not a trio · locked", "Cards marked × did not fit"], { lock: true, bad: true, drain: 70 });
  }
  const filled = (t) => t.filter((c) => c != null).length;
  const wrongTo = (i) => steps.slice(1, i + 1).filter((x) => x.outcome === "wrong").length;
  // the frames use the fullest moment at or past the goal (Easy's 27-card deck runs dry after the fifth claim: its tables thin out, drawn as dashed slots)
  const lateIdx = () => { let r = 0, best = -1; steps.forEach((x, k) => { if (foundTo(k) >= goal && filled(x.table) >= best) { best = filled(x.table); r = k; } }); return r || steps.length - 1; };
  function late() {
    const i = lateIdx(), n = foundTo(i);
    header(timeLeft(i)); figure(n, { tone: "gold", bonus: n > goal ? `${n - goal} beyond the goal` : "goal reached" });
    const L = layout(), t = steps[i].table;
    const tr = trios(t)[0] || [];
    put(tableHtml(t, L, { sel: new Set(tr.slice(0, 2)) }), L);
    dock(tr.slice(0, 2).map((x) => t[x]), ["Keep going", "Every trio past the goal scores extra"]);
  }
  function win() {
    let i = lateIdx(); while (i > 1 && steps[i].outcome !== "found") i--;
    const n = foundTo(i), pick = steps[i].claim, t = steps[i - 1].table;
    header(timeLeft(i), "Goal reached"); figure(n, { tone: "gold", bonus: n > goal ? `${n - goal} beyond the goal` : "goal reached" });
    const L = layout(), cs = pick.map((x) => center(x, L));
    const others = new Set([...Array(12).keys()].filter((k) => t[k] != null && !pick.includes(k)));
    put(tableHtml(t, L, { found: new Set(pick), glow: others }), L);
    $("play").firstChild.insertAdjacentHTML("beforeend", `<svg class="thread" viewBox="0 0 ${L.cw * 3 + L.gap * 2} ${L.ch * 4 + L.gap * 3}"><defs><filter id="gl"><feGaussianBlur stdDeviation="4"/></filter></defs><path d="M${cs.map((c) => `${c.x} ${c.y}`).join(" L")}" fill="none" stroke="#FFD27A" stroke-width="9" opacity=".55" filter="url(#gl)"/><path d="M${cs.map((c) => `${c.x} ${c.y}`).join(" L")}" fill="none" stroke="#FFF3CC" stroke-width="2.4" stroke-linecap="round"/></svg>`);
    const goalAt = steps.filter((x) => x.outcome === "found")[goal - 1].t;
    dock(pick.map((x) => t[x]), ["Goal of " + goal + " reached at " + (goalAt / 1000).toFixed(1) + " s", `${n} trios · ${wrongTo(i)} wrong ${wrongTo(i) === 1 ? "claim" : "claims"}`]);
    $("dock").querySelector(".tx b").style.color = "var(--jz-gold)";
  }
  function loss() {
    const i = weak.steps.length - 1, n = weak.steps.slice(1).filter((x) => x.outcome === "found").length, t = weak.steps[i].table;
    const tr = trios(t)[0] || [];
    header(0); figure(n, { tone: "red" });
    const L = layout(), dim = new Set([...Array(12).keys()].filter((k) => !tr.includes(k)));
    put(tableHtml(t, L, { hint: new Set(tr), dim }), L);
    dock(tr.map((x) => t[x]), ["Time’s up", `${goal - n} short of the goal · this trio was still on the table`], { bad: true });
    $("dock").dataset.lock = "1";
  }
  function reveal() {
    header(0, "Your trios"); $("fig").innerHTML = `<div class="row"><span class="n" style="color:var(--jz-gold)">${run.score}</span><span class="k">points</span></div><div class="bonus" style="color:var(--jz-text-2)">${run.parts.base} + ${run.parts.speed} speed + ${run.parts.efficiency} extras</div>`;
    const fa = [], wa = []; steps.slice(1).forEach((x) => (x.outcome === "found" ? fa : wa).push(x.t));
    const goalAt = fa[goal - 1];
    $("play").style.alignItems = "stretch";
    $("play").innerHTML = `<div class="panel"><div class="stats"><div class="stat k"><b>${fa.length}</b><span>Trios</span></div><div class="stat g"><b>${(goalAt / 1000).toFixed(1)} s</b><span>Goal of ${goal}</span></div><div class="stat ${wa.length ? "w" : "k"}"><b>${wa.length}</b><span>Wrong</span></div><div class="stat g"><b>${Math.round(run.parts.speed + run.parts.efficiency)}</b><span>Bonus</span></div></div>
      <div class="chart"><h4>Every trio · taller is quicker</h4><div class="cv" id="cv"></div></div></div>`;
    $("dock").outerHTML = `<div class="btns"><div class="btn2">Back</div><div class="btn2 gold">Play again</div></div>`;
    const cv = $("cv"), cw = cv.clientWidth, ch = cv.clientHeight, pl = 10, pr = 10, top = 16, ax = 34, base = ch - ax, T = 90;
    const x = (ms) => pl + (ms / 1000 / T) * (cw - pl - pr);
    let svg = `<line x1="${pl}" x2="${cw - pr}" y1="${base}" y2="${base}" stroke="rgb(255 255 255 / .3)"/>`;
    [0, 30, 60, 90].forEach((tt) => { svg += `<line x1="${x(tt * 1000)}" x2="${x(tt * 1000)}" y1="${base}" y2="${base + 4}" stroke="rgb(255 255 255 / .4)"/><text x="${x(tt * 1000)}" y="${base + 17}" text-anchor="${tt === 0 ? "start" : tt === 90 ? "end" : "middle"}" font-family="Archivo" font-weight="700" font-size="12" fill="#8F9BBF">${tt} s</text>`; });
    wa.forEach((tt) => { svg += `<rect x="${x(tt)}" y="${base}" width="${(3 / T) * (cw - pl - pr)}" height="9" rx="2" fill="#FF5A6E" opacity=".55"/><text x="${x(tt) + 2}" y="${base + 30}" font-family="Archivo" font-weight="800" font-size="12" fill="#FF5A6E">×</text>`; });
    let prev = 0; const maxGap = Math.max(...fa.map((t2) => { const g = t2 - prev; prev = t2; return g; }));
    prev = 0;
    fa.forEach((tt, i) => {
      const gap = tt - prev; prev = tt;
      const hh = Math.max(0.12, 1 - gap / (maxGap * 1.08)) * (base - top - 18);
      const past = i >= goal;
      svg += `<rect x="${x(tt) - 6}" y="${base - hh}" width="12" height="${hh}" rx="4" fill="${past ? "#FFE7A8" : "#E2C07A"}"/><rect x="${x(tt) - 6}" y="${base - hh}" width="12" height="3" rx="1.5" fill="#fff" opacity=".75"/>`;
    });
    svg += `<line x1="${x(goalAt)}" x2="${x(goalAt)}" y1="${top - 4}" y2="${base}" stroke="#22E4FF" stroke-width="1.6" stroke-dasharray="5 4"/><rect x="${x(goalAt) - 142}" y="${top - 8}" width="136" height="19" rx="9" fill="#04060C" opacity=".85"/><text x="${x(goalAt) - 74}" y="${top + 5}" text-anchor="middle" font-family="Archivo" font-weight="800" font-size="12" fill="#22E4FF">goal of ${goal} · ${(goalAt / 1000).toFixed(1)} s</text>`;
    cv.innerHTML = `<svg viewBox="0 0 ${cw} ${ch}">${svg}</svg>`;
  }
  function legend() {
    header(60, "Colour-blind check"); $("fig").innerHTML = `<div class="row"><span class="k" style="margin:0">One colour: the shape, the fill and the count still tell every card apart</span></div>`;
    $("play").style.alignItems = "stretch";
    const L = { ms: 38 }; let h = `<div class="panel"><div class="legend"><div class="lh">Solid · Hollow · Striped</div>`;
    [0, 1, 2].forEach((sh) => [0, 1, 2].forEach((fi) => { h += `<div class="tc" style="--cw:104px;--ch:92px;--ms:44px;--mg:4px;height:92px;flex-direction:row;color:#DDE4F5">${mark(sh, 0, fi, "#DDE4F5", 44)}${fi === 0 ? mark(sh, 0, fi, "#DDE4F5", 44) : ""}</div>`; }));
    h += `<div class="lh">Bolt · Wedge · Crest, one or two in a card, up to three</div></div></div>`;
    $("play").innerHTML = h; $("dock").style.display = "none";
  }

  ({ play, select, found, lock, late, win, loss, reveal, legend }[s] || play)();
  document.fonts.ready.then(() => { document.body.dataset.ready = "1"; });
})();

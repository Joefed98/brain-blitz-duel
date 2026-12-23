/* Snap gallery phone (mockup only): draws one screen from the real deal in data.json. See snap.html for the query. */
(async function () {
  "use strict";
  const D = await (await fetch("assets/data.json")).json();
  const P = D.puzzle, good = D.runs.great, weak = D.runs.weak;
  const q = K.q, s = q.get("s") || "play";
  const RULES = [
    { n: "Number", hue: "#FF8A3D", tint: "#3A1D0B", hint: "Tap when the number matches" },
    { n: "Colour", hue: "#E65CD6", tint: "#34123A", hint: "Tap when the colour matches" },
    { n: "Make 10", hue: "#22E4FF", tint: "#0B2D3A", hint: "Tap when the two add up to ten" },
  ];
  const COL = ["var(--jz-player-2)", "var(--jz-player-4)", "var(--jz-player-6)", "var(--jz-player-0)"];
  const ruleOf = (i) => (i < 20 ? 0 : i < 40 ? 1 : 2);
  const MARKS = [
    '<path d="M13 2 5 13h6l-1 9 9-12h-6z"/>',
    '<circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="4"/>',
    '<path d="M12 2 22 12 12 22 2 12z"/>',
    '<path d="M3 20 12 4l9 16z"/>',
  ];
  const mark = (c) => `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${MARKS[c]}</svg>`;
  const $ = (id) => document.getElementById(id);
  const stage = $("stage"), fig = $("fig"), rail = $("rail"), ctl = $("ctl");
  const W = () => stage.clientWidth, Hh = () => stage.clientHeight;
  const total = D.match.filter(Boolean).length;
  const gapAt = (i) => (P.at[i + 1] ?? P.at[i] + 650) - P.at[i];
  const sec = (ms) => (ms / 1000).toFixed(1);

  const kind = (run, k, idx) => (k === idx ? "cur" : k > idx ? "up" : D.match[k] ? (run.perCard[k] !== null && run.perCard[k] >= 0 ? "caught" : "miss") : "plain");
  const gauge = (run, idx) => `<div class="gauge">${[0, 1, 2].map((g) => `<div>${Array.from({ length: 20 }, (_, j) => `<u data-k="${kind(run, g * 20 + j, idx)}"></u>`).join("")}</div>`).join("")}</div>`;
  const railHtml = (on, o = {}) => RULES.map((r, i) => `<div class="rl" style="--c:${r.hue}" ${i === on ? "data-on" : ""} ${i < on ? "data-done" : ""}><i></i>${r.n}${o.fresh === i ? "<em>New</em>" : ""}</div>`).join("");
  const setStage = (rule) => { stage.style.setProperty("--tint", RULES[rule].tint); stage.style.setProperty("--glow", RULES[rule].hue); stage.dataset.rule = rule; };

  function card(c, h, cls, x, y, rot, extra = "") {
    return `<div class="sc ${cls}" style="--ch:${h}px;--cw:${(h * 0.7).toFixed(1)}px;--col:${COL[c.c]};left:${x}px;top:${y}px;transform:rotate(${rot}deg)">
      <span class="idx"><span>${c.r}</span><i>${mark(c.c)}</i></span><b class="rank">${c.r}</b><span class="mk">${mark(c.c)}</span><u class="band"></u>${extra}</div>`;
  }
  const cracks = (h) => { const w = h * 0.7; return `<svg class="crack" viewBox="0 0 ${w} ${h}"><g stroke="rgb(255 255 255 / .85)" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M${w * 0.62} 0 L${w * 0.55} ${h * 0.16} L${w * 0.66} ${h * 0.28} L${w * 0.5} ${h * 0.44} L${w * 0.6} ${h * 0.58} L${w * 0.47} ${h * 0.74} L${w * 0.54} ${h}"/><path d="M${w * 0.55} ${h * 0.16} L${w * 0.34} ${h * 0.22}"/><path d="M${w * 0.5} ${h * 0.44} L${w * 0.26} ${h * 0.5} L${w * 0.14} ${h * 0.6}"/><path d="M${w * 0.6} ${h * 0.58} L${w * 0.82} ${h * 0.66}"/></g></svg>`; };

  /* sizes: the pile fills the board's middle, the gauge above, the hint below */
  function pileBox() {
    const w = W(), h = Hh();
    const ch = Math.min(Math.round(h * 0.5), 270), cw = ch * 0.7;
    const top = Math.round((h - 24 - 34 - ch) / 2 + 28); // centred between the gauge and the hint
    return { w, h, ch, cw, top, cx: w / 2 };
  }

  function header(o) {
    K.header({ name: "Snap", sub: o.sub || "Speed · Practice", score: "188", place: "Best", left: o.left });
  }

  function figure(n, o = {}) {
    fig.innerHTML = `<div class="fig-col"><div class="fig-row"><span class="fig-num ${o.cls || ""}">${n}</span>${o.chip || ""}</div><div class="tag">${o.tag}</div></div>`;
  }
  const chip = (ms, o = {}) => `<span class="chip ${o.cls || ""}"><b>${ms}</b><span>${o.unit ?? "ms"}</span></span>`;

  function tap(label, sub, off) {
    ctl.innerHTML = `<div class="tap" ${off ? "data-off" : ""}><b>${label}</b><span>${sub}</span></div>`;
  }

  /* ---------- a live round ---------- */
  function play(idx, o = {}) {
    const run = good, r = ruleOf(idx);
    const m = D.match[idx], hit = m && run.perCard[idx] >= 0;
    const cNow = P.cards[idx], cPrev = P.cards[idx - 1];
    let caught = 0, last = null;
    for (let k = 0; k <= idx; k++) if (D.match[k] && run.perCard[k] !== null && run.perCard[k] >= 0 && k < idx + (hit ? 1 : 0)) { caught++; last = run.perCard[k]; }
    const timeLeft = 1 - P.at[idx] / 65075;
    header({ left: Math.max(0.05, timeLeft) });
    figure(caught, { chip: last !== null ? chip(last) : "", tag: `of ${total} matches · ${sec(gapAt(idx))} s a card` });
    rail.innerHTML = railHtml(r);
    setStage(r);
    tap("Tap", "when it matches");
    if (hit) ctl.firstChild.dataset.pressed = "1";
    const b = pileBox();
    const px = b.cx - b.cw / 2 + b.cw * 0.2;
    let html = `<div class="tbl"></div>${gauge(run, idx)}<div class="edge"></div><div class="pile">`;
    html += card(cPrev, b.ch * 0.86, "prev", px - b.cw * 0.42, b.top + b.ch * 0.1, -7);
    html += card(cNow, b.ch, "cur" + (hit ? " hit" : ""), px + b.cw * 0.06, b.top, 2.5);
    html += "</div>";
    if (o.fast) html += `<div class="streaks" style="top:${b.top}px;height:${b.ch}px">${[0.16, 0.34, 0.52, 0.7].map((f, i) => `<u style="left:${Math.round(b.cx - b.cw * 0.95 - i * 6)}px;top:${Math.round(b.ch * f)}px;width:${46 + i * 6}px"></u>`).join("")}</div>`;
    if (hit) html += `<div class="pop" style="left:${Math.round(b.cx + b.cw * 0.26)}px;top:${Math.round(b.top - 30)}px">${run.perCard[idx]} ms</div>`;
    if (r === 2 && cPrev) html += `<div class="sum" style="top:${Math.round(b.top + b.ch + 14)}px">${cPrev.r} + ${cNow.r} = ${cPrev.r + cNow.r}</div>`;
    html += `<div class="hint">${RULES[r].hint}</div>`;
    stage.innerHTML = html;
  }

  /* ---------- the rule change: a sweep, never a banner ---------- */
  function sweep(p) {
    const idx = 19, run = good;
    let caught = 0, last = null;
    for (let k = 0; k <= idx; k++) if (D.match[k] && run.perCard[k] >= 0) { caught++; last = run.perCard[k]; }
    header({ left: 1 - P.at[idx] / 65075 });
    figure(caught, { chip: chip(last), tag: `new rule coming · ${RULES[1].n}` });
    const on = p >= 0.45 ? 1 : 0;
    rail.innerHTML = railHtml(on);
    tap("Tap", "cards pause for a moment", false);
    const b = pileBox();
    // a glint rides the rail with the band
    const rl = rail.children[1], g = document.createElement("div"); g.className = "glint";
    g.style.left = `${Math.max(0, Math.min(rl.offsetWidth - 46, Math.round(p * (rail.clientWidth)) - rail.children[0].offsetWidth - 8 - 23))}px`; rl.append(g);
    setStage(1);
    const px = b.cx - b.cw / 2 + b.cw * 0.2, bx = Math.round(p * b.w);
    stage.style.setProperty("--tint", RULES[0].tint); stage.style.setProperty("--glow", RULES[0].hue);
    let html = `<div class="tbl"></div>
      <div class="tbl fresh" style="--tint:${RULES[1].tint};--glow:${RULES[1].hue};clip-path:inset(0 ${Math.round((1 - p) * 100)}% 0 0)"></div>
      <div class="sweep" style="left:${bx - Math.round(b.w * 0.30)}px;--glow:${RULES[1].hue}"></div>
      ${gauge(run, idx)}<div class="edge"></div><div class="pile">`;
    html += card(P.cards[idx - 1], b.ch * 0.86, "prev", px - b.cw * 0.42, b.top + b.ch * 0.1, -7);
    html += card(P.cards[idx], b.ch, "cur", px + b.cw * 0.06, b.top, 2.5);
    html += `</div><div class="hint">${RULES[p >= 0.45 ? 1 : 0].hint}</div>`;
    stage.innerHTML = html;
    stage.dataset.rule = p >= 0.45 ? "1" : "0";
  }

  /* ---------- win: the deck lights up with your average ---------- */
  function win() {
    const run = good;
    header({ left: 0.06, sub: "Speed · Practice" });
    figure(`${run.caught}`, { cls: "gold", chip: chip("of " + total, { unit: "matches", cls: "dim" }), tag: `${run.wrong} wrong taps · ${run.misses} missed` });
    rail.innerHTML = RULES.map((r) => `<div class="rl" style="--c:${r.hue}" data-on><i></i>${r.n}</div>`).join("");
    setStage(2);
    tap("Done", "Round complete", true);
    const w = W(), h = Hh();
    const cols = 10, gap = h < 420 ? 3 : 4, cw = Math.floor((w - 28 - gap * (cols - 1)) / cols), ch = Math.round(cw * (h < 420 ? 1.22 : 1.36));
    const mf = Math.round(cw * 0.5), ms = Math.round(cw * 0.36);
    let rows = "";
    for (let g = 0; g < 3; g++) for (let r2 = 0; r2 < 2; r2++) {
      rows += `<div class="row" style="gap:${gap}px;margin-bottom:${r2 ? (g < 2 ? gap * 2 + 2 : 0) : gap}px">${Array.from({ length: cols }, (_, j) => {
        const k = g * 20 + r2 * 10 + j, c = P.cards[k], kd = D.match[k] ? (run.perCard[k] >= 0 ? "caught" : "miss") : "plain";
        return `<div class="mini" data-k="${kd}" style="width:${cw}px;height:${ch}px;--col:${COL[c.c]};--mf:${mf}px;--ms:${ms}px"><b>${c.r}</b>${mark(c.c)}</div>`;
      }).join("")}</div>`;
    }
    const deckH = 6 * ch + 6 * gap + 2 * (gap * 2 + 2);
    const plateH = 84, avail = h - 12 - 24;
    const top = Math.max(14, Math.round((h - (deckH + 14 + plateH)) / 2)), plateTop = top + deckH + 14;
    stage.innerHTML = `<div class="tbl"></div><div class="edge"></div>
      <div class="deck" style="top:${top}px">${rows}</div>
      <div class="deckband" style="top:${top}px;height:${deckH}px;left:${Math.round(w * 0.46)}px"></div>
      <div class="avg" style="top:${plateTop}px"><b>${run.avg}<small>ms</small></b><span>Average reaction</span></div>`;
  }

  /* ---------- loss: the missed card, frozen red ---------- */
  function loss() {
    const run = weak;
    let idx = -1; for (let k = 20; k < 60; k++) if (D.match[k] && run.perCard[k] !== null && run.perCard[k] < 0) { idx = k; break; }
    const r = ruleOf(idx);
    header({ left: 1 - P.at[idx] / 65075 });
    let caught = 0; for (let k = 0; k < idx; k++) if (D.match[k] && run.perCard[k] >= 0) caught++;
    const missedSoFar = [...Array(idx + 1).keys()].filter((k) => D.match[k] && run.perCard[k] < 0).length;
    figure(caught, { cls: "red", chip: chip(`${missedSoFar} missed`, { unit: "", cls: "red" }), tag: `of ${total} matches · it got away` });
    rail.innerHTML = railHtml(r);
    setStage(r);
    tap("Done", "Round over", true);
    const b = pileBox();
    const px = b.cx - b.cw / 2 + b.cw * 0.2, h2 = b.ch;
    let html = `<div class="tbl"></div>${gauge(run, idx)}<div class="edge"></div><div class="pile">`;
    html += card(P.cards[idx - 1], h2 * 0.86, "prev", px - b.cw * 0.42, b.top + h2 * 0.1, -7);
    html += card(P.cards[idx], h2, "cur frozen", px + b.cw * 0.06, b.top, 2.5, cracks(h2));
    html += `</div><div class="cap" style="top:${Math.round(b.top + h2 + 16)}px"><b>Missed it</b><span>${r === 0 ? "The numbers matched" : r === 1 ? "The colours matched" : "They added up to ten"}</span></div>`;
    stage.innerHTML = html;
  }

  /* ---------- reveal: a picture of the run ---------- */
  function reveal() {
    const run = good, h = Hh(), w = W();
    K.header({ name: "Snap", sub: "Speed · Your reactions", score: "188", place: "Best", left: 0 });
    fig.innerHTML = `<div class="fig-col"><div class="fig-row"><span class="fig-num gold">${run.score}</span></div><div class="tag">points · ${run.parts.base} + ${run.parts.speed} speed + ${run.parts.efficiency} clean</div></div>`;
    rail.style.display = "none";
    setStage(2);
    const matches = []; D.match.forEach((m, k) => { if (m) matches.push({ k, ms: run.perCard[k], rule: ruleOf(k) }); });
    const got = matches.filter((m) => m.ms >= 0), missed = matches.length - got.length;
    stage.innerHTML = `<div class="tbl"></div><div class="edge"></div><div class="rv">
      <div class="stats"><div class="stat k"><b>${got.length} of ${matches.length}</b><span>Caught</span></div><div class="stat g"><b>${run.avg} ms</b><span>Average</span></div><div class="stat ${missed ? "w" : "k"}"><b>${missed}</b><span>Missed</span></div><div class="stat k"><b>${run.wrong}</b><span>Wrong taps</span></div></div>
      <div class="chart"><h4>Each match · taller is faster</h4><div class="cv" id="cv"></div></div>
      <div class="fastline">Cards sped up from ${sec(gapAt(0))} s to ${sec(gapAt(58))} s each</div></div>`;
    const cv = $("cv"), cw = cv.clientWidth, chh = cv.clientHeight;
    const padL = 8, padR = 8, lab = 22, top = 14, gapG = 10;
    const slots = matches.length, usable = cw - padL - padR - gapG * 2, slot = usable / slots, bw = slot * 0.64, base = chh - lab;
    const yOf = (ms) => base - Math.max(0.04, Math.min(1, (900 - ms) / 750)) * (base - top);
    let svg = "", xAt = padL, lastRule = -1; const gx = [];
    matches.forEach((m, i) => {
      if (m.rule !== lastRule) { if (lastRule >= 0) xAt += gapG; gx[m.rule] = { x0: xAt, x1: xAt }; lastRule = m.rule; }
      const x = xAt + (slot - bw) / 2, hue = RULES[m.rule].hue;
      if (m.ms >= 0) svg += `<rect x="${x}" y="${yOf(m.ms)}" width="${bw}" height="${base - yOf(m.ms)}" rx="3" fill="${hue}"/><rect x="${x}" y="${yOf(m.ms)}" width="${bw}" height="3" rx="1.5" fill="#fff" opacity=".7"/>`;
      else svg += `<rect x="${x}" y="${base - 22}" width="${bw}" height="22" rx="3" fill="none" stroke="#FF5A6E" stroke-width="1.6" stroke-dasharray="3 3"/>`;
      xAt += slot; gx[m.rule].x1 = xAt;
    });
    svg += `<line x1="${padL}" x2="${cw - padR}" y1="${base}" y2="${base}" stroke="rgb(255 255 255 / .28)"/>`;
    const ay = yOf(run.avg);
    svg += `<line x1="${padL}" x2="${cw - padR}" y1="${ay}" y2="${ay}" stroke="#E2C07A" stroke-width="1.6" stroke-dasharray="5 4"/><rect x="${padL}" y="${ay - 22}" width="118" height="19" rx="9" fill="#04060C" opacity=".85"/><text x="${padL + 59}" y="${ay - 8}" text-anchor="middle" font-family="Archivo" font-weight="800" font-size="12" fill="#E2C07A">average ${run.avg} ms</text>`;
    gx.forEach((g, i) => { svg += `<text x="${(g.x0 + g.x1) / 2}" y="${chh - 6}" text-anchor="middle" font-family="Archivo" font-weight="800" font-size="12" fill="${RULES[i].hue}">${RULES[i].n.toUpperCase()}</text>`; });
    cv.innerHTML = `<svg viewBox="0 0 ${cw} ${chh}">${svg}</svg>`;
    ctl.innerHTML = `<div class="btn2">Back</div><div class="btn2 gold">Play again</div>`;
  }

  const idxCaught = (from) => { for (let k = from; k < 60; k++) if (D.match[k] && good.perCard[k] >= 0) return k; return from; };
  const at = q.get("at") || "early";
  if (s === "play") play(at === "late" ? idxCaught(52) : idxCaught(7), { fast: at === "late" });
  else if (s === "idle") play(at === "late" ? 54 : 9, { fast: at === "late" });
  else if (s === "sweep") sweep(parseFloat(q.get("p") || "0.5"));
  else if (s === "win") win();
  else if (s === "loss") loss();
  else if (s === "reveal") reveal();
  document.fonts.ready.then(() => { document.body.dataset.ready = "1"; });
})();

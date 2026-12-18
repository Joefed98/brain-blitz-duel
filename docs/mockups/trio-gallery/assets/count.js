/* Trio round 3 (mockup only): the count as a feature, marks stacked one to three. Marks are round 2's, unchanged. */
(async function () {
  "use strict";
  const D = await (await fetch("assets/count.json")).json();
  const q = new URLSearchParams(location.search);
  const s = q.get("s") || "play", lv = ["easy", "normal", "hard", "expert"].includes(q.get("lv")) ? q.get("lv") : "normal";
  const $ = (id) => document.getElementById(id);
  /* Round 3b (Joe, 18 Dec): a fatter bolt, and every shape drawn to fill its box, so the marks read about a third larger. */
  const PATHS = ["M7 1h13l-5 8h6L6 23l3-10H3z", "M12 1 23 22H1z", "M3 2h18v10.5c0 4.5-4.5 8-9 10.5-4.5-2.5-9-6-9-10.5z"];
  const COLS = ["var(--jz-player-2)", "var(--jz-player-4)", "var(--jz-player-7)"];
  const dig = (c) => [c % 3, Math.floor(c / 3) % 3, Math.floor(c / 9) % 3, Math.floor(c / 27) % 3]; // shape, colour, count, fill
  let uid = 0;
  const KEY = (c) => `color-mix(in srgb, ${c} 55%, #fff)`;
  function mark(shape, colour, fill, px) {
    const d = PATHS[shape], c = COLS[colour], id = "cp" + ++uid, sc = px / 24;
    const line = (w, col) => `stroke="${col}" stroke-width="${w}" vector-effect="non-scaling-stroke" stroke-linejoin="miter" stroke-miterlimit="6"`;
    const g = (inner) => `<g transform="scale(${sc})">${inner}</g>`;
    let inner;
    if (fill === 0) inner = g(`<path d="${d}" fill="${c}" ${line(1.5, KEY(c))}/>`);
    else if (fill === 1) inner = g(`<path d="${d}" fill="none" ${line(3, c)}/>`);
    else {
      const bw = Math.max(2, Math.round(px / 11)); // bold stripes: four bars, about a ninth of the mark each
      const bars = [0, 1, 2, 3].map((k) => `<rect x="0" width="${px}" y="${Math.round(((k + 0.5) * px) / 4) - Math.floor(bw / 2)}" height="${bw}" fill="${c}" shape-rendering="crispEdges"/>`).join("");
      inner = `<defs><clipPath id="${id}"><path transform="scale(${sc})" d="${d}"/></clipPath></defs><g clip-path="url(#${id})">${bars}</g>` + g(`<path d="${d}" fill="none" ${line(3, c)}/>`);
    }
    return `<svg class="m" viewBox="0 0 ${px} ${px}" width="${px}" height="${px}" aria-hidden="true">${inner}</svg>`;
  }
  const faceOf = (card, px) => { const [sh, co, nu, fi] = dig(card); return Array.from({ length: nu + 1 }, () => mark(sh, co, fi, px)).join(""); };
  const ev = (v) => 2 * Math.floor(v / 2);
  const tick = '<svg viewBox="0 0 16 16"><path d="M3 8.5 6.5 12 13 4.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  if (s === "deck") {
    document.body.classList.add("deck");
    const cw = 76, ch = 96, mg = 2, ms = ev(Math.min(cw * 0.5, (ch * 0.94 - 2 * mg) / 3));
    const SH = ["bolt", "wedge", "crest"], FI = ["solid", "hollow", "striped"], CO = ["red", "violet", "cyan"], NU = ["one", "two", "three"];
    let h = `<div class="dk" style="--cw:${cw}px;--ch:${ch}px;--mg:${mg}px;--ms:${ms}px"><h2>The 81 cards: shape × fill (rows) by colour × count (columns)</h2>`;
    h += `<p>Our own three shapes (bolt, wedge, crest), three fills (solid, hollow, striped), three colours, and now the count: one, two or three of the shape, stacked. Easy is the 27 cards ringed in gold (count fixed at one: shape, colour and fill). Normal, Hard and Expert deal all 81.</p><div class="grid"><span></span>`;
    for (let co = 0; co < 3; co++) for (let nu = 0; nu < 3; nu++) h += `<span class="ch">${CO[co]} · ${NU[nu]}</span>`;
    for (let sh = 0; sh < 3; sh++) for (let fi = 0; fi < 3; fi++) {
      h += `<span class="rh">${SH[sh]}<br>${FI[fi]}</span>`;
      for (let co = 0; co < 3; co++) for (let nu = 0; nu < 3; nu++) { const card = sh + 3 * co + 9 * nu + 27 * fi; h += `<div class="tc ${nu === 0 ? "ez" : ""}">${faceOf(card, ms)}</div>`; }
    }
    document.body.insertAdjacentHTML("beforeend", h + "</div></div>");
    document.body.dataset.ready = "1";
    return;
  }

  const L0 = D[lv], cards = L0.cards, goal = L0.goal, rows = cards.length / 3, trio = L0.trio;
  const LABEL = { easy: "Easy", normal: "Normal", hard: "Hard", expert: "Expert" }[lv];
  function ring(left) {
    const r = 21, c = 2 * Math.PI * r, f = Math.max(0, left / 90);
    return `<div class="ring"><svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="${r}" fill="none" stroke="var(--jz-line)" stroke-width="4"/><circle cx="24" cy="24" r="${r}" fill="none" stroke="var(--jz-gold)" stroke-width="4" stroke-linecap="round" stroke-dasharray="${c * f} ${c}" transform="rotate(-90 24 24)"/></svg><span>${left}</span></div>`;
  }
  $("hdr").innerHTML = `<div><div class="nm">Trio</div><div class="sub"><b>Pattern</b> · ${LABEL}</div></div>${ring(71)}<div class="rt"><span class="ic">?</span><span class="ic">♪</span></div>`;
  const n = s === "found" ? 3 : 2;
  $("fig").innerHTML = `<div class="row"><span class="n">${n}</span><span class="g">/ ${goal}</span><span class="k">trios</span></div><div class="pips">${Array.from({ length: goal }, (_, i) => `<u class="${i < n ? "f" : ""}"></u>`).join("")}</div>`;
  const play = $("play"), pw = play.clientWidth, ph = play.clientHeight, gap = 10;
  const boardW = lv === "easy" ? Math.round(pw * 0.84) : pw - 20;
  const cw = (boardW - 2 * gap) / 3, ch = Math.min(cw * 1.25, (ph - 8 - (rows - 1) * gap) / rows);
  const mg = 2, ms = ev(Math.min(cw * 0.5, (ch * 0.94 - 2 * mg) / 3));
  const sel = s === "found" ? new Set() : new Set([trio[0]]), found = s === "found" ? new Set(trio) : new Set();
  let h = `<div class="tbl" style="--cw:${ev(cw)}px;--ch:${ev(ch)}px;--gap:${gap}px;--mg:${mg}px;--ms:${ms}px">`;
  cards.forEach((c, i) => { h += `<div class="tc ${sel.has(i) ? "sel" : ""} ${found.has(i) ? "found" : ""}">${faceOf(c, ms)}${found.has(i) ? `<span class="ck">${tick}</span>` : ""}</div>`; });
  play.innerHTML = h + "</div>";
  const first = (c, px) => mark(dig(c)[0], dig(c)[1], dig(c)[3], px);
  const slot = (c) => `<div class="sl on">${first(c, 28)}${dig(c)[2] ? `<i class="cnt">${dig(c)[2] + 1}</i>` : ""}</div>`;
  const slots = s === "found" ? trio.map((i) => slot(cards[i])).join("") : slot(cards[trio[0]]) + '<div class="sl"></div><div class="sl"></div>';
  const tx = s === "found" ? ["Trio!", `${n} of ${goal}`] : ["Pick three cards", "1 of 3 · a wrong claim locks 3 s"];
  $("dock").innerHTML = `<div class="slots">${slots}</div><div class="tx"><b ${s === "found" ? 'style="color:var(--jz-gold)"' : ""}>${tx[0]}</b><span>${tx[1]}</span></div>`;
  document.body.dataset.ready = "1";
})();

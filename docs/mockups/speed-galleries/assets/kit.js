/* Speed galleries kit (mockups only). Builds the game frame's header and gives each page a seeded
   random stream and a stage drawer that paints SVG at the stage's real size, so one page serves
   375x667 and 390x844 alike. A page picks its screen with ?s=<screen> (and ?lv=, ?look= where used). */
(function () {
  const q = new URLSearchParams(location.search);
  const TIMER = ["--jz-timer-1", "--jz-timer-2", "--jz-timer-3", "--jz-timer-4", "--jz-timer-5"];

  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /** The timer ring: a charge running down, no numbers (DESIGN.md "The game timer"). left = 0..1. */
  function ring(left) {
    const step = left <= 0.12 ? 4 : Math.min(3, Math.floor((1 - left) * 4));
    const r = 18, c = 2 * Math.PI * r;
    return `<svg class="gf-ring" viewBox="0 0 44 44" role="img" aria-label="Time left">
      <circle cx="22" cy="22" r="${r}" fill="none" stroke="var(--jz-surface-2)" stroke-width="5"/>
      <circle cx="22" cy="22" r="${r}" fill="none" stroke="var(${TIMER[step]})" stroke-width="5" stroke-linecap="round"
        stroke-dasharray="${(c * left).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 22 22)"/>
    </svg>`;
  }

  function header(o) {
    const el = document.querySelector(".gf");
    if (!el) return;
    el.innerHTML = `
      <div class="gf-left"><div class="gf-name">${o.name}</div><div class="gf-sub">${o.sub || "Speed · Round 2 of 6"}</div></div>
      ${ring(o.left == null ? 0.62 : o.left)}
      <div class="gf-right">
        <div class="gf-score"><b>${o.score == null ? "412" : o.score}</b><span>${o.place || "2nd"}</span></div>
        <div class="gf-btn" aria-label="Help">?</div>
        <div class="gf-btn" aria-label="Sound"><svg viewBox="0 0 16 16"><path d="M2 6h3l4-3v10l-4-3H2z" fill="currentColor"/><path d="M11 5.5q2 2.5 0 5" stroke="currentColor" stroke-width="1.6" fill="none" stroke-linecap="round"/></svg></div>
      </div>`;
    // FrameName: shrink the name to fit its half of the header, 17 px down to 13 px, then two 15 px lines (never an ellipsis)
    const nm = el.querySelector(".gf-name"), box = el.querySelector(".gf-left");
    for (let px = 17; px >= 13 && nm.scrollWidth > box.clientWidth - 6; px--) nm.style.fontSize = px + "px";
    if (nm.scrollWidth > box.clientWidth - 6) { nm.style.fontSize = "15px"; nm.style.lineHeight = "17px"; nm.style.whiteSpace = "normal"; el.querySelector(".gf-sub").style.display = "none"; }
  }

  /** Paint the stage: fn(w, h) returns SVG inner markup; extra HTML overlays go in ov(w, h). */
  function stage(fn, ov) {
    const st = document.querySelector(".stage");
    const paint = () => {
      const w = st.clientWidth, h = st.clientHeight;
      st.innerHTML = `<svg class="art" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg">${fn(w, h)}</svg>` + (ov ? ov(w, h) : "");
    };
    paint();
    addEventListener("resize", paint);
  }

  /** Non-overlapping discs: n centres at least 2r+gap apart inside the box (pad from the edges). */
  function pack(n, w, h, seed, pad, gap) {
    for (let r = Math.sqrt((w * h * 0.42) / (n * Math.PI)); r > 6; r *= 0.96) {
      const R = rng(seed), pts = [];
      let tries = 0;
      while (pts.length < n && tries < 9000) {
        tries++;
        const x = pad + r + R() * (w - 2 * pad - 2 * r), y = pad + r + R() * (h - 2 * pad - 2 * r);
        if (pts.every((p) => Math.hypot(p.x - x, p.y - y) >= 2 * r + gap)) pts.push({ x, y });
      }
      if (pts.length === n) return { r, pts };
    }
    return { r: 6, pts: [] };
  }

  function ready() { document.fonts.ready.then(() => { document.body.dataset.ready = "1"; }); }

  window.K = { q, s: q.get("s") || "", rng, ring, header, stage, pack, ready };
})();

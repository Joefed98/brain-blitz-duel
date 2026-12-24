/**
 * Page code for the arcade playthrough (play.ts): the drawing gate that lets a run pass quickly between pictures, the
 * canvas text the renderers draw (its size on screen, whether it is ever wholly on the canvas, any "…"), the cues, and the
 * reads of the round end. It only observes: nothing here writes to a sim, an input log or an answer.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
export const PAGE_INIT = `(() => {
  const P = (window.__pt = { draw: true, gl: true, cues: [], texts: {}, submits: [] });
  window.addEventListener("duelz-sound", (e) => P.cues.push([Math.round(performance.now()), e.detail && e.detail.cue]));
  // Where a console error came from: the app's own frames of its stack.
  Error.stackTraceLimit = 40;
  P.from = [];
  const report = console.error;
  console.error = function (...a) {
    if (P.from.length < 6) P.from.push(String(a[0]).slice(0, 60) + " @ " + (new Error().stack || "").split("\\n").filter((l) => /\\/src\\//.test(l)).slice(0, 4).map((l) => (/src\\/[^)]*/.exec(l) || [""])[0].replace(/\\?[^:]*/, "")).join(" < "));
    return report.apply(this, a);
  };
  const C = CanvasRenderingContext2D.prototype;
  const live = (ctx) => ctx.canvas.isConnected && ctx.canvas.classList.contains("puzzle-board");
  for (const name of ["fill", "stroke", "fillRect", "strokeRect", "drawImage"]) {
    const real = C[name];
    C[name] = function (...a) { if (P.draw || !live(this)) return real.apply(this, a); };
  }
  const size = /(\\d+(?:\\.\\d+)?)px/;
  for (const name of ["fillText", "strokeText"]) {
    const real = C[name];
    C[name] = function (text, x, y, w) {
      if (this.canvas.isConnected && this.globalAlpha > 0.15 && String(text).trim()) {
        const m = this.getTransform();
        (this.canvas.__texts || (this.canvas.__texts = {}))[String(text)] = (Number((size.exec(this.font) || [])[1]) || 0) * Math.hypot(m.a, m.b);
      }
      if (live(this) && this.globalAlpha > 0.15) {
        const c = this.canvas, m = this.getTransform(), css = c.clientWidth ? c.clientWidth / c.width : 1;
        const px = (Number((size.exec(this.font) || [])[1]) || 0) * Math.hypot(m.a, m.b) * css;
        const key = String(text).replace(/\\d+/g, "#").slice(0, 60);
        const seen = P.texts[key] || (P.texts[key] = { px: 0, out: Infinity, n: 0, eg: String(text), at: 0 });
        seen.n++;
        if (px > seen.px) seen.px = px;
        if (seen.out > 0 && seen.n < 400) {
          const t = this.measureText(text), left = this.textAlign === "center" ? t.width / 2 : this.textAlign === "right" || this.textAlign === "end" ? t.width : 0;
          const px0 = (x - left) * m.a + y * m.c + m.e, px1 = (x - left + t.width) * m.a + y * m.c + m.e, py = y * m.d + m.f + x * m.b;
          const out = Math.max(0, -Math.min(px0, px1), Math.max(px0, px1) - c.width, -py, py - c.height) * css;
          if (out < seen.out) seen.out = Math.round(out * 10) / 10;
        }
      }
      if (P.draw || !live(this)) return w === undefined ? real.call(this, text, x, y) : real.call(this, text, x, y, w);
    };
  }
  for (const G of [window.WebGLRenderingContext, window.WebGL2RenderingContext]) if (G)
    for (const name of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced"]) {
      const real = G.prototype[name];
      if (real) G.prototype[name] = function (...a) { if (P.gl) return real.apply(this, a); };
    }
})();`;

/**
 * Words under 10 px on the answer reveal, measured as shown: the reveal's own fit scales a picture after the game has
 * drawn it, so its labels' size is the drawn one times the canvas's size on the page.
 */
export const REVEAL_TEXT = `(() => {
  const out = [], see = (el) => { const r = el.getBoundingClientRect(); return r.width > 1 && r.height > 1 && getComputedStyle(el).visibility !== "hidden" ? r : null; };
  for (const c of document.querySelectorAll("canvas")) {
    const r = see(c);
    if (!r || !c.__texts) continue;
    for (const [t, px] of Object.entries(c.__texts)) { const at = (px * r.width) / c.width; if (at < 9.95) out.push('"' + t + '" ' + at.toFixed(1) + "px"); }
  }
  for (const el of document.querySelectorAll("body *")) {
    if (!(el instanceof HTMLElement) || el.closest(".sr-only") || ![...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue;
    const r = see(el);
    if (!r || !el.offsetWidth) continue;
    const at = parseFloat(getComputedStyle(el).fontSize) * (r.width / el.offsetWidth);
    if (at < 9.95) out.push('"' + el.textContent.trim().slice(0, 40) + '" ' + at.toFixed(1) + "px (page)");
  }
  return [...new Set(out)].slice(0, 12);
})()`;

/** The React props of the first ancestor whose props carry `field`. */
const FIBER = `(el, field) => { const k = el && Object.keys(el).find((x) => x.startsWith("__reactFiber$")); for (let f = k ? el[k] : null; f; f = f.return) if (f.memoizedProps && f.memoizedProps[field] !== undefined) return f.memoizedProps[field]; return null; }`;

/** What the round shows now: the run's tick and end, the round end's phase, the box and the reveal. */
export const READ = `(async () => {
  const clock = await import("/src/lib/arcade/clock.ts"), moment = await import("/src/lib/roundEnd/moment.ts");
  const fiber = ${FIBER};
  const board = document.querySelector("canvas.puzzle-board");
  const puzzle = fiber(board, "puzzle");
  const m = puzzle ? moment.roundEndNow(puzzle.type) : null;
  const box = document.querySelector("[data-round-end-box]");
  let v = null;
  if (box) {
    const k = Object.keys(box).find((x) => x.startsWith("__reactFiber$"));
    for (let f = box[k] && box[k].child, i = 0; f && i < 6; f = f.child, i++) if (f.memoizedProps && f.memoizedProps.value && f.memoizedProps.value.parts) { v = f.memoizedProps.value; break; }
  }
  const reveal = document.querySelector("[data-reveal-score]");
  return {
    now: performance.now(), tick: Math.round((1e7 - clock.arcadeTimeLeft(1e7)) / (1000 / 60)), over: clock.arcadeClockEnded(),
    stage: Boolean(document.querySelector("[data-game-stage] canvas")),
    moment: m && { phase: m.phase, outcome: m.outcome, startedAt: m.startedAt, ms: Number.isFinite(m.ms) ? m.ms : null },
    box: box && { stage: box.dataset.stage, outcome: box.dataset.outcome, score: v && v.score.value, text: v && v.score.text, parts: v && v.parts.map((p) => ({ name: p.name, value: p.value, max: p.max, text: p.text })), line: v && v.line, words: box.innerText },
    reveal: reveal || document.querySelector("[data-arcade-reveal]") ? { score: reveal && reveal.getAttribute("data-reveal-score"), words: (document.querySelector(".answer-reveal-content") || document.body).innerText } : null,
    three: Boolean(document.querySelector("[data-three-shown]")),
  };
})()`;

/** Text faults and what sits under the home bar, for the screen as it stands. `bar`: the bottom inset, px. */
export function measureScreen(bar: number) {
  const W = innerWidth, H = innerHeight;
  const small: string[] = [], cut: string[] = [], dots: string[] = [], off: string[] = [], under: string[] = [];
  const shown = (el: Element) => {
    for (let n: Element | null = el; n; n = n.parentElement) {
      const cs = getComputedStyle(n);
      if (cs.display === "none" || cs.visibility === "hidden" || Number(cs.opacity) < 0.15) return false;
      if (n.classList.contains("sr-only") || /inset\(50%\)|rect\(0/.test(cs.clipPath + cs.clip)) return false;
    }
    return true;
  };
  const scaleOf = (el: Element) => {
    const h = el as HTMLElement;
    // offsetWidth is a whole number, so a word's own box reads up to half a pixel out: under 3% is that, not a scale.
    const k = h.offsetWidth ? h.getBoundingClientRect().width / h.offsetWidth : 1;
    return Math.abs(k - 1) < 0.03 ? 1 : k;
  };
  for (const el of Array.from(document.body.querySelectorAll("*"))) {
    if (/^(SCRIPT|STYLE|NOSCRIPT|TITLE|OPTION)$/.test(el.tagName)) continue;
    const own = [...el.childNodes].filter((n) => n.nodeType === 3 && (n.textContent ?? "").trim());
    if (own.length) {
      const text = own.map((n) => n.textContent!.trim()).join(" ");
      const range = document.createRange();
      range.setStartBefore(own[0]!);
      range.setEndAfter(own.at(-1)!);
      const b = range.getBoundingClientRect();
      if (b.width < 1 || b.height < 1 || !shown(el)) continue;
      const cs = getComputedStyle(el);
      let px = parseFloat(cs.fontSize);
      if (el instanceof SVGElement) {
        const m = (el as SVGGraphicsElement).getScreenCTM?.();
        if (m) px *= Math.hypot(m.a, m.b);
      } else if (!/matrix\((?!1, 0, 0, 1)/.test(cs.rotate)) px *= Math.min(1.5, scaleOf(el));
      const tag = `"${text.slice(0, 40)}"`;
      if (px < 9.95 && px > 0.5) {
        // What shrank it: its own size, and the scaled box round it.
        let by = "";
        for (let n: Element | null = el; n && !by; n = n.parentElement) if (getComputedStyle(n).transform !== "none" && Math.abs(scaleOf(n) - scaleOf(n.parentElement ?? n)) > 0.002) by = `, scaled by ${n.className || n.tagName}`.slice(0, 70);
        small.push(`${tag} ${px.toFixed(1)}px (${parseFloat(cs.fontSize).toFixed(1)}px${by})`);
      }
      if (/…|\.\.\.$/.test(text)) dots.push(tag);
      if (cs.textOverflow === "ellipsis" && el.scrollWidth > el.clientWidth + 1) dots.push(`${tag} (ellipsis)`);
      if (b.left < -1 || b.right > W + 1 || b.bottom > H + 1 || b.top < -1) {
        // Off the screen for good only when nothing around it scrolls.
        let scrolls = false;
        for (let n = el.parentElement; n; n = n.parentElement) if (/(auto|scroll)/.test(getComputedStyle(n).overflow) && (n.scrollHeight > n.clientHeight + 1 || n.scrollWidth > n.clientWidth + 1)) scrolls = true;
        if (!scrolls) off.push(`${tag} ${Math.round(b.left)},${Math.round(b.top)}..${Math.round(b.right)},${Math.round(b.bottom)}`);
      }
      for (let n: Element | null = el; n && n !== document.body; n = n.parentElement) {
        const c = getComputedStyle(n);
        if (c.overflowX === "visible" && c.overflowY === "visible") continue;
        const r = n.getBoundingClientRect();
        const over = Math.max(c.overflowX === "hidden" || c.overflowX === "clip" ? Math.max(r.left - b.left, b.right - r.right) : 0, c.overflowY === "hidden" || c.overflowY === "clip" ? Math.max(r.top - b.top, b.bottom - r.bottom) - px * 0.25 : 0);
        if (over > 1.5) cut.push(`${tag} by ${over.toFixed(0)}px`);
        break;
      }
      if (bar && b.bottom > H - bar + 1 && b.top < H) under.push(tag);
    }
    if (bar && (el.tagName === "BUTTON" || el.hasAttribute("data-game-controls")) && shown(el)) {
      const b = el.getBoundingClientRect();
      if (b.width > 1 && b.height > 1 && b.bottom > H - bar + 1 && b.top < H) under.push(`${el.tagName.toLowerCase()} ${el.getAttribute("aria-label") ?? (el.textContent ?? "").trim().slice(0, 30)}`);
    }
  }
  const u = (a: string[]) => [...new Set(a)];
  return { small: u(small), cut: u(cut), dots: u(dots), off: u(off), under: u(under) };
}

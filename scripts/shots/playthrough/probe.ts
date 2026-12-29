/**
 * What the playthrough audit measures in the page at every moment it photographs (scripts/shots/playthrough/run.ts): plain
 * page code, passed to `page.evaluate`. It only reads. Each fault is a short line; a picture decides what it means.
 */
export interface Probe {
  faults: string[];
  minFont: number;
}

export function probePage(): Probe {
  const W = window.innerWidth, H = window.innerHeight;
  const faults = new Set<string>();
  let minFont = Infinity;
  const say = (s: string) => faults.add(s.replace(/\s+/g, " ").slice(0, 160));
  const shown = (el: Element): boolean => {
    let o = 1;
    for (let n: Element | null = el; n; n = n.parentElement) {
      const cs = getComputedStyle(n);
      if (cs.display === "none" || cs.visibility === "hidden") return false;
      o *= Number(cs.opacity);
      if (o < 0.15) return false;
      if (cs.clipPath === "inset(50%)" || cs.clip === "rect(0px, 0px, 0px, 0px)") return false;
    }
    return true;
  };
  // The scale an element is drawn at (CSS transforms, and an SVG's viewBox).
  const scaleOf = (el: Element): number => {
    if (el instanceof SVGGraphicsElement) {
      const m = el.getScreenCTM();
      if (m) return Math.min(Math.hypot(m.a, m.b), Math.hypot(m.c, m.d));
    }
    let s = 1;
    for (let n: Element | null = el; n; n = n.parentElement) {
      const t = getComputedStyle(n).transform;
      if (t && t !== "none") {
        const m = new DOMMatrixReadOnly(t);
        s *= Math.min(Math.hypot(m.a, m.b), Math.hypot(m.c, m.d)) || 1;
      }
    }
    return s;
  };
  interface Leaf { el: Element; text: string; r: DOMRect; }
  const leaves: Leaf[] = [];
  for (const el of Array.from(document.body.querySelectorAll("*"))) {
    if (el.closest("script,style,noscript,[data-lovable-badge],title,desc,defs")) continue;
    const text = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent ?? "").join("").trim();
    if (!text) continue;
    const range = document.createRange();
    range.selectNodeContents(el);
    const r = el instanceof SVGElement ? el.getBoundingClientRect() : range.getBoundingClientRect();
    if (r.width < 1.5 || r.height < 1.5) continue;
    if (!shown(el)) continue;
    const cs = getComputedStyle(el);
    // Read by a screen reader only.
    const own = el.getBoundingClientRect();
    if (cs.position === "absolute" && own.width <= 1.5 && own.height <= 1.5) continue;
    // What an ancestor clips away, and whether it can be scrolled to.
    let scrolls = false, clipped = false;
    for (let n: Element | null = el instanceof HTMLElement ? el : el.parentElement; n && n !== document.body; n = n.parentElement) {
      const c = getComputedStyle(n);
      if (/(auto|scroll)/.test(c.overflowY + c.overflowX)) scrolls = true;
      if (scrolls) break;
      if (/hidden|clip/.test(c.overflowX + c.overflowY)) {
        const b = n.getBoundingClientRect();
        if (r.left < b.left - 1.5 || r.right > b.right + 1.5 || r.top < b.top - 3.5 || r.bottom > b.bottom + 3.5) clipped = true;
      }
    }
    const inHidden = r.bottom < 0 || r.top > H || r.right < 0 || r.left > W;
    if (inHidden) { if (!scrolls && el.closest("[data-game-region]")) say(`off screen: "${text}"`); continue; }
    const size = parseFloat(cs.fontSize) * scaleOf(el);
    minFont = Math.min(minFont, size);
    if (size < 9.95) say(`text ${size.toFixed(1)} px: "${text}"`);
    if (/…|\.\.\.$/.test(text) && !/^(Scoring|Loading|Getting)/.test(text)) say(`ellipsis typed: "${text}"`);
    if (cs.textOverflow === "ellipsis" && el.scrollWidth > el.clientWidth + 1) say(`cut with "…": "${text}"`);
    if (clipped) say(`cut by its box: "${text}"`);
    if (!scrolls && (r.left < -1 || r.right > W + 1 || r.top < -1 || r.bottom > H + 1)) say(`past the screen's edge: "${text}" (${Math.round(r.left)},${Math.round(r.top)} to ${Math.round(r.right)},${Math.round(r.bottom)})`);
    leaves.push({ el, text, r });
  }
  // Two texts drawn on each other (both really on top somewhere: same stacking, neither inside the other).
  const topmost = (l: Leaf) => {
    const hits = document.elementsFromPoint(l.r.left + l.r.width / 2, l.r.top + l.r.height / 2);
    return hits.length ? hits : [];
  };
  for (let i = 0; i < leaves.length; i++)
    for (let j = i + 1; j < leaves.length; j++) {
      const a = leaves[i]!, b = leaves[j]!;
      if (a.el.contains(b.el) || b.el.contains(a.el)) continue;
      const w = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left);
      const h = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
      if (w < 3 || h < 4) continue;
      const least = Math.min(a.r.width * a.r.height, b.r.width * b.r.height);
      if ((w * h) / least < 0.18) continue;
      if (a.text === b.text) continue;
      // One layer over another (the box, a sheet) covers what is under it: only the layer's own texts are read.
      const layerA = a.el.closest("[data-round-end-box],[role=dialog],[data-game-overlay]"), layerB = b.el.closest("[data-round-end-box],[role=dialog],[data-game-overlay]");
      if (layerA !== layerB) continue;
      say(`texts overlap: "${a.text.slice(0, 40)}" and "${b.text.slice(0, 40)}"`);
    }
  void topmost;
  // Buttons: on the screen, and the thing a finger at their middle would press.
  const layer = document.querySelector("[role=dialog]") ?? document.querySelector("[data-round-end-box]");
  const buttons = Array.from(document.querySelectorAll<HTMLElement>("button, a[href], [role=button], input")).filter((b) => {
    if ((b as HTMLButtonElement).disabled || b.getAttribute("aria-disabled") === "true" || b.closest("[inert]")) return false;
    if (layer && !layer.contains(b)) return false;
    const r = b.getBoundingClientRect();
    return r.width > 4 && r.height > 4 && shown(b) && getComputedStyle(b).pointerEvents !== "none";
  });
  for (const b of buttons) {
    const r = b.getBoundingClientRect();
    const name = (b.getAttribute("aria-label") ?? b.textContent ?? "").trim().slice(0, 40) || b.className.toString().slice(0, 40);
    let scroller = false;
    for (let n: Element | null = b.parentElement; n; n = n.parentElement) if (/(auto|scroll)/.test(getComputedStyle(n).overflowY)) scroller = true;
    if (scroller) continue;
    if (r.left < -1 || r.right > W + 1 || r.top < -1 || r.bottom > H + 1) { say(`button past the screen's edge: "${name}" (${Math.round(r.left)},${Math.round(r.top)} to ${Math.round(r.right)},${Math.round(r.bottom)})`); }
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    if (x < 0 || y < 0 || x > W || y > H) continue;
    const hit = document.elementFromPoint(x, y);
    if (hit && !b.contains(hit) && !hit.contains(b) && hit !== b) {
      // A label drawn over the button that lets the press through is fine: elementFromPoint already skips those.
      say(`button covered: "${name}" by ${hit.tagName.toLowerCase()}${hit.id ? `#${hit.id}` : ""}.${String((hit as HTMLElement).className?.toString?.() ?? "").slice(0, 40)} "${(hit.textContent ?? "").trim().slice(0, 24)}"`);
    }
  }
  return { faults: [...faults], minFont: Number.isFinite(minFont) ? Math.round(minFont * 10) / 10 : 0 };
}

/** Follows the round end from the page (src/lib/roundEnd/moment.ts, the shared field the finishes draw from). */
export const FOLLOW = `(() => {
  window.__pt = { log: [], type: null };
  const start = () => import("/src/lib/roundEnd/moment.ts").then((m) => {
    let last = "";
    const tick = () => {
      const type = window.__pt.type;
      if (type) {
        const e = m.roundEndNow(type);
        const key = e ? e.phase + "|" + e.outcome.result + "|" + (e.outcome.cause || "") + "|" + e.startedAt : "none";
        if (key !== last) { last = key; window.__pt.log.push({ at: performance.now(), phase: e ? e.phase : null, outcome: e ? e.outcome : null, ms: e && isFinite(e.ms) ? e.ms : null, startedAt: e ? e.startedAt : null }); }
      }
      requestAnimationFrame(tick);
    };
    tick();
  });
  window.__ptStart = start;
})();`;

/**
 * The fault hunt's eyes (docs/fault-hunt-jan2/README.md): runs inside every player's page and writes down what a player
 * would call wrong. It only reads the page and wraps the browser's own sound calls; nothing in the app knows it is there.
 *
 * Found by itself: text cut with an ellipsis or by a box, text off the side, a control something else covers, a page with
 * nothing on it, a screen that flashes by, a jump nobody asked for, a sound played twice at once or late.
 */
export function watcher(): void {
  type Any = Record<string, any>;
  const w = window as unknown as Any;
  if (w.__fh || window.top !== window) return;
  const t0 = performance.now();
  const at = () => Math.round(performance.now() - t0);
  const seen = new Set<string>();
  const report = (kind: string, what: string, extra: Any = {}) => {
    const key = `${kind}|${location.pathname}|${what}`;
    if (seen.has(key)) return;
    seen.add(key);
    w.__fhFault?.(JSON.stringify({ kind, what, path: location.pathname + location.search, at: at(), ...extra }));
  };
  const name = (el: Element | null): string => {
    if (!el) return "nothing";
    const data = Array.from(el.attributes).find((a) => a.name.startsWith("data-") && !/^data-(state|slot|index)/.test(a.name));
    const cls = typeof el.className === "string" ? el.className.split(/\s+/).filter(Boolean).slice(0, 3).join(".") : "";
    return `${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ""}${data ? `[${data.name}${data.value ? `=${data.value.slice(0, 24)}` : ""}]` : ""}${cls ? `.${cls}` : ""}`;
  };
  const trail = (el: Element | null) => {
    const out: string[] = [];
    for (let e = el, n = 0; e && e !== document.body && n < 4; e = e.parentElement, n++) out.unshift(name(e));
    return out.join(" > ");
  };
  const words = (s: string | null | undefined) => (s ?? "").replace(/\s+/g, " ").trim();
  const shown = (el: Element): boolean => {
    for (let e: Element | null = el; e; e = e.parentElement) {
      const s = getComputedStyle(e);
      if (s.display === "none" || s.visibility === "hidden" || +s.opacity < 0.15) return false;
    }
    return true;
  };

  /** Is something solid painted over this spot of it (the opening, a sheet, a page on its way in)? */
  const buried = (el: Element, r: DOMRect): boolean => {
    const x = Math.min(innerWidth - 1, Math.max(0, r.left + r.width / 2)), y = Math.min(innerHeight - 1, Math.max(0, r.top + r.height / 2));
    for (const e of document.elementsFromPoint(x, y)) {
      if (e === el || e.contains(el) || el.contains(e)) return false;
      const c = getComputedStyle(e);
      const a = /rgba\(.*, ([\d.]+)\)/.exec(c.backgroundColor);
      if ((c.backgroundColor !== "rgba(0, 0, 0, 0)" && (!a || +a[1]! > 0.6)) || e.tagName === "CANVAS" || c.backgroundImage !== "none") return true;
    }
    return false;
  };

  /* ---------------------------------------------------------------- sounds */
  const urlOf = new WeakMap<object, string>();
  const sounds: Any[] = [];
  w.__fhSounds = sounds;
  const arrayBuffer = Response.prototype.arrayBuffer;
  Response.prototype.arrayBuffer = async function (this: Response) {
    const b = await arrayBuffer.call(this);
    urlOf.set(b, this.url.replace(location.origin, ""));
    return b;
  };
  const slice = ArrayBuffer.prototype.slice;
  ArrayBuffer.prototype.slice = function (this: ArrayBuffer, ...a: [number, number?]) {
    const b = slice.apply(this, a);
    const u = urlOf.get(this);
    if (u) urlOf.set(b, u);
    return b;
  } as typeof ArrayBuffer.prototype.slice;
  const Ctx = window.AudioContext;
  if (Ctx) {
    const proto = (window as Any)["BaseAudioContext"]?.prototype ?? Ctx.prototype;
    const decode = proto.decodeAudioData;
    proto.decodeAudioData = function (this: BaseAudioContext, data: ArrayBuffer, ...rest: unknown[]) {
      const u = urlOf.get(data);
      const p = decode.call(this, data, ...rest) as Promise<AudioBuffer>;
      return p.then((b: AudioBuffer) => (u && urlOf.set(b, u), b));
    };
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (this: AudioBufferSourceNode, ...a: number[]) {
      const u = this.buffer ? urlOf.get(this.buffer) : undefined;
      const wait = Math.max(0, ((a[0] ?? 0) || this.context.currentTime) - this.context.currentTime);
      if (u) {
        const t = at() + Math.round(wait * 1000);
        const twin = sounds.findLast((s) => s.url === u && Math.abs(s.t - t) < 70);
        sounds.push({ t, url: u, loop: this.loop, state: this.context.state });
        if (twin) report("sound twice", u, { gap: t - twin.t });
      }
      return start.apply(this, a as [number?, number?, number?]);
    };
  }
  const play = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function (this: HTMLMediaElement) {
    sounds.push({ t: at(), url: `element ${(this.currentSrc || this.src).replace(location.origin, "")}` });
    return play.call(this);
  };
  addEventListener("duelz-sound", (e) => sounds.push({ t: at(), cue: JSON.stringify((e as CustomEvent).detail).slice(0, 120) }));

  /* ---------------------------------------------------------------- jumps */
  const jumps: Any[] = [];
  w.__fhJumps = jumps;
  try {
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries() as unknown as Any[]) {
        if (entry.hadRecentInput || entry.value < 0.04) continue;
        // Under the opening's cover nobody sees it.
        if (document.querySelector(".jz-launch:not([data-done]):not([data-leaving])")) continue;
        const from = (entry.sources ?? []).slice(0, 3).map((s: Any) => `${trail(s.node?.nodeType === 1 ? s.node : (s.node?.parentElement ?? null))} ${Math.round(s.previousRect.x)},${Math.round(s.previousRect.y)} ${Math.round(s.previousRect.width)}x${Math.round(s.previousRect.height)} -> ${Math.round(s.currentRect.x)},${Math.round(s.currentRect.y)} ${Math.round(s.currentRect.width)}x${Math.round(s.currentRect.height)}`);
        jumps.push({ t: at(), value: +entry.value.toFixed(3), from });
        report("jump", from[0]?.replace(/ -?\d+,.*/, "") ?? "?", { value: +entry.value.toFixed(3), from, text: words(entry.sources?.[0]?.node?.textContent).slice(0, 80) });
      }
    }).observe({ type: "layout-shift", buffered: true });
  } catch { /* an older browser */ }

  /* ---------------------------------------------------------------- the page, four times a second */
  const held = new Map<string, number>();
  const now = new Set<string>();
  /** Reported only when it is there on `need` looks running, so nothing mid-animation counts. */
  const keep = (need: number, kind: string, what: string, extra?: () => Any) => {
    const key = `${kind}|${what}`;
    now.add(key);
    const n = (held.get(key) ?? 0) + 1;
    held.set(key, n);
    if (n === need) report(kind, what, extra?.() ?? {});
  };
  const clipper = (el: Element): { el: Element; r: DOMRect; x: boolean; y: boolean } | null => {
    for (let e = el.parentElement; e && e !== document.documentElement; e = e.parentElement) {
      const s = getComputedStyle(e);
      const x = /hidden|clip/.test(s.overflowX), y = /hidden|clip/.test(s.overflowY);
      if (/auto|scroll/.test(s.overflowX + s.overflowY)) return null;
      if (s.position === "fixed") return null;
      if (x || y) return { el: e, r: e.getBoundingClientRect(), x, y };
    }
    return null;
  };
  const scrolls = (el: Element) => {
    for (let e: Element | null = el; e; e = e.parentElement) if (/auto|scroll/.test(getComputedStyle(e).overflowX) && e.scrollWidth > e.clientWidth + 1) return true;
    return false;
  };
  let blankFrom = 0;
  let screenKey = "";
  let screenAt = 0;
  const screens: Any[] = [];
  w.__fhScreens = screens;
  const look = () => {
    now.clear();
    const vw = innerWidth, vh = innerHeight;
    const leaves: { el: Element; r: DOMRect; text: string }[] = [];
    const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    for (let n = walk.nextNode(); n; n = walk.nextNode()) {
      const text = words(n.nodeValue);
      const el = n.parentElement;
      if (!text || !el || /^(SCRIPT|STYLE|NOSCRIPT)$/.test(el.tagName)) continue;
      range.selectNodeContents(n);
      const r = range.getBoundingClientRect();
      if (r.width < 2 || r.height < 2 || r.bottom < 0 || r.top > vh || r.right < 0 || r.left > vw) continue;
      const box = el.getBoundingClientRect();
      if (box.width <= 2 || box.height <= 2) continue; // words for screen readers only
      if (!shown(el) || buried(el, r)) continue;
      leaves.push({ el, r, text });
    }
    for (const { el, r, text } of leaves) {
      const s = getComputedStyle(el);
      if (s.textOverflow === "ellipsis" && s.overflowX !== "visible" && el.scrollWidth > el.clientWidth + 1) keep(2, "ellipsis", `"${text.slice(0, 60)}" in ${trail(el)}`);
      const clamp = s.getPropertyValue("-webkit-line-clamp");
      if (clamp && clamp !== "none" && el.scrollHeight > el.clientHeight + 2) keep(2, "ellipsis", `"${text.slice(0, 60)}" (clamped) in ${trail(el)}`);
      const svg = el.closest("svg");
      if (!svg) {
        const c = clipper(el);
        if (c && c.r.width > 0) {
          const x = c.x ? Math.max(c.r.left - r.left, r.right - c.r.right) : 0;
          const y = c.y ? Math.max(c.r.top - r.top, r.bottom - c.r.bottom) : 0;
          if (x > 2.5 && x < r.width) keep(3, "cut off", `"${text.slice(0, 60)}" in ${trail(el)}`, () => ({ by: Math.round(x), side: "x", clip: name(c.el) }));
          else if (y > r.height * 0.3 && y < r.height) keep(3, "cut off", `"${text.slice(0, 60)}" in ${trail(el)}`, () => ({ by: Math.round(y), side: "y", clip: name(c.el) }));
        }
        if ((r.right > vw + 2 || r.left < -2) && !scrolls(el)) keep(3, "off the side", `"${text.slice(0, 60)}" in ${trail(el)}`, () => ({ left: Math.round(r.left), right: Math.round(r.right) }));
      }
    }
    // Words on words: two texts whose boxes share a good part, neither inside the other, both on top where they meet.
    for (let i = 0; i < leaves.length && leaves.length < 260; i++)
      for (let j = i + 1; j < leaves.length; j++) {
        const a = leaves[i]!, b = leaves[j]!;
        const ox = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left), oy = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
        if (ox < 4 || oy < 5 || a.el === b.el) continue;
        // The moments' stages (the versus, the round's title) fly their pieces over one another on purpose: the pictures judge them.
        if (a.el.closest(".mstage-layer, [class*=mstage]") || b.el.closest("[class*=mstage]")) continue;
        // A link inside a wrapped sentence shares the sentence's box, not its words.
        if (a.el.contains(b.el) || b.el.contains(a.el) || (getComputedStyle(a.el).display === "inline" && getComputedStyle(b.el).display === "inline" && a.el.parentElement === b.el.parentElement)) continue;
        if ((ox * oy) / Math.min(a.r.width * a.r.height, b.r.width * b.r.height) < 0.25) continue;
        const px = Math.max(a.r.left, b.r.left) + ox / 2, py = Math.max(a.r.top, b.r.top) + oy / 2;
        if (px < 0 || py < 0 || px > vw || py > vh) continue;
        const stack = document.elementsFromPoint(px, py);
        const ia = stack.findIndex((e) => e === a.el), ib = stack.findIndex((e) => e === b.el);
        // Something solid between them hides the lower one.
        const solid = (from: number, to: number) => stack.slice(Math.min(from, to), Math.max(from, to)).some((e) => { const c = getComputedStyle(e); return /rgba?\((?!.*, 0\)).*\)/.test(c.backgroundColor) || c.backgroundImage !== "none"; });
        if (ia >= 0 && ib >= 0 && solid(ia, ib)) continue;
        if ((ia < 0) !== (ib < 0) && stack.length && getComputedStyle(stack[0]!).pointerEvents !== "none") { if (solid(0, 1)) continue; }
        keep(4, "words overlap", `"${a.text.slice(0, 30)}" and "${b.text.slice(0, 30)}" in ${trail(a.el)}`, () => ({ other: trail(b.el) }));
      }
    // Controls something else covers.
    for (const el of Array.from(document.querySelectorAll<HTMLElement>("button, a[href], input, [role=button], [role=switch], [role=tab]"))) {
      const r = el.getBoundingClientRect();
      const x = r.left + r.width / 2, y = r.top + r.height / 2;
      if (r.width < 4 || r.height < 4 || x < 0 || y < 0 || x > vw || y > vh) continue;
      if (el.closest("[inert], [aria-hidden=true]") || (el as HTMLButtonElement).disabled || !shown(el)) continue;
      if (getComputedStyle(el).pointerEvents === "none") continue;
      if (r.width < vw && (r.right > vw + 2 || r.left < -2) && !scrolls(el)) keep(3, "off the side", `control "${words(el.innerText || el.getAttribute("aria-label")).slice(0, 40)}" ${trail(el)}`);
      const top = document.elementFromPoint(x, y);
      if (!top || el.contains(top) || top.contains(el) || top.closest("label")?.contains(el)) continue;
      // A bar, sheet or dialog over the page is meant to be there.
      let over: Element | null = top;
      let meant = false;
      for (; over && over !== document.body; over = over.parentElement) if (["fixed", "sticky"].includes(getComputedStyle(over).position) || over.matches("[role=dialog], dialog")) { meant = true; break; }
      if (!meant) keep(4, "covered control", `"${words(el.innerText || el.getAttribute("aria-label")).slice(0, 40)}" ${trail(el)} under ${trail(top)}`);
    }
    if (document.documentElement.scrollWidth > vw + 2) keep(4, "page scrolls sideways", `${document.documentElement.scrollWidth} wide`);
    const art = Array.from(document.querySelectorAll("canvas, img, svg, video")).some((e) => { const r = e.getBoundingClientRect(); return r.width > 20 && r.height > 20 && r.bottom > 0 && r.top < vh && shown(e); });
    if (!leaves.length && !art) {
      blankFrom ||= at();
      if (at() - blankFrom > 700) keep(1, "nothing on the page", "blank", () => ({ since: blankFrom }));
    } else blankFrom = 0;
    const key = `${location.pathname}${location.search}|${leaves.slice(0, 6).map((l) => l.text).join(" / ").replace(/\d+/g, "#").slice(0, 110)}`;
    if (key !== screenKey) {
      if (screenKey && at() - screenAt < 5000) screens[screens.length - 1]!.for = at() - screenAt;
      screenKey = key;
      screenAt = at();
      screens.push({ t: screenAt, path: location.pathname + location.search, text: leaves.slice(0, 24).map((l) => l.text).join(" / ").slice(0, 400) });
    }
    for (const k of held.keys()) if (!now.has(k)) held.delete(k);
  };
  const begin = () => setInterval(() => { try { if (document.body && document.visibilityState === "visible") look(); } catch (e) { w.__fhLookError = String(e); } }, 250);
  if (document.body) begin();
  else addEventListener("DOMContentLoaded", begin, { once: true });
  w.__fh = { at, words: () => words(document.body?.innerText) };
}

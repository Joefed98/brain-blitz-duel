/**
 * What the accessibility audit measures on a page (scripts/shots/a11y-audit.ts for the games, a11y-screens.ts for the app's
 * screens): what still moves, text sizes, contrast on the painted background, thumb targets, labels and cut text.
 */
import { createCanvas, loadImage } from "@napi-rs/canvas";
import type { Page } from "playwright";

export interface Moving { name: string; el: string; ms: number }
/** CSS animations and transitions that are still running for longer than a blink. */
export const moving = (page: Page): Promise<Moving[]> =>
  page.evaluate(() =>
    document.getAnimations().flatMap((a) => {
      const t = a.effect?.getComputedTiming();
      const total = Number(t?.endTime ?? 0);
      const el = (a.effect as KeyframeEffect | null)?.target;
      if (a.playState === "finished" || total <= 60 || !el) return [];
      const name = (a as CSSAnimation).animationName ?? (a as CSSTransition).transitionProperty ?? "waapi";
      return [{ name: String(name), el: String(el.getAttribute("class") || el.tagName).slice(0, 70) + ((a.effect as KeyframeEffect).pseudoElement ?? ""), ms: Number.isFinite(total) ? Math.round(total) : -1 }];
    }),
  );

/** Text sizes, thumb targets, labels and cut text on what is on screen now. */
export function measureDom() {
  const seen = (el: Element) => {
    const s = getComputedStyle(el);
    const b = el.getBoundingClientRect();
    if (s.visibility === "hidden" || b.width < 1 || b.height < 1 || b.bottom < 0 || b.top > innerHeight || b.right < 0 || b.left > innerWidth) return false;
    for (let n: Element | null = el; n; n = n.parentElement) if (parseFloat(getComputedStyle(n).opacity) < 0.05) return false;
    return true;
  };
  const name = (el: Element) => (el.getAttribute("class") || Object.keys((el as HTMLElement).dataset ?? {})[0] || el.tagName).slice(0, 60);
  const small: Record<string, unknown>[] = [];
  const cut: Record<string, unknown>[] = [];
  const words: { text: string; el: Element; b: DOMRect }[] = [];
  for (const el of document.querySelectorAll("body *")) {
    if (el.closest("script,style,noscript,.sr-only")) continue;
    const own = [...el.childNodes].filter((n) => n.nodeType === 3 && (n.textContent ?? "").trim());
    if (!own.length || !seen(el)) continue;
    const text = own.map((n) => n.textContent).join("").trim().slice(0, 40);
    const s = getComputedStyle(el);
    let px = parseFloat(s.fontSize);
    if (el instanceof SVGElement) {
      const m = (el as SVGGraphicsElement).getScreenCTM?.();
      if (m) px *= Math.hypot(m.c, m.d);
    } else {
      const h = (el as HTMLElement).offsetHeight;
      if (h) px *= Math.min(1, el.getBoundingClientRect().height / h || 1);
    }
    if (px < 9.95) small.push({ text, px: Math.round(px * 10) / 10, el: name(el) });
    const r = document.createRange();
    r.selectNodeContents(el);
    const t = r.getBoundingClientRect();
    words.push({ text, el, b: t });
    if (s.textOverflow === "ellipsis" && el.scrollWidth > el.clientWidth + 1) cut.push({ text, el: name(el), by: el.scrollWidth - el.clientWidth, how: "ellipsis" });
    for (let n: Element | null = el; n && n !== document.body; n = n.parentElement) {
      const c = getComputedStyle(n);
      const clipX = /(hidden|clip)/.test(c.overflowX);
      const clipY = /(hidden|clip)/.test(c.overflowY);
      if (!clipX && !clipY) continue;
      const b = n.getBoundingClientRect();
      if (b.width < 4 || b.height < 4 || c.clip !== "auto") break; // kept for a screen reader
      const x = clipX ? Math.max(b.left - t.left, t.right - b.right) : 0;
      const y = clipY ? Math.max(b.top - t.top, t.bottom - b.bottom) - (t.height - px * 0.95) / 2 : 0;
      if (Math.max(x, y) > 2) {
        cut.push({ text, el: name(el), by: Math.round(Math.max(x, y)), how: `clipped by ${name(n)}` });
        break;
      }
    }
    if (t.right > innerWidth + 2 || t.left < -2) cut.push({ text, el: name(el), by: Math.round(Math.max(t.right - innerWidth, -t.left)), how: "off the side" });
  }
  // Words lying over other words in the same layer (a box over a board is not one).
  const over: Record<string, unknown>[] = [];
  const top = (w: (typeof words)[number]) => {
    const hit = document.elementFromPoint(w.b.left + w.b.width / 2, w.b.top + w.b.height / 2);
    return !!hit && (hit.contains(w.el) || w.el.contains(hit) || !!hit.parentElement?.contains(w.el));
  };
  for (let i = 0; i < words.length; i++)
    for (let k = i + 1; k < words.length; k++) {
      const [a, b] = [words[i]!, words[k]!];
      const x = Math.min(a.b.right, b.b.right) - Math.max(a.b.left, b.b.left);
      const y = Math.min(a.b.bottom, b.b.bottom) - Math.max(a.b.top, b.b.top);
      if (x > 4 && y > Math.min(a.b.height, b.b.height) * 0.6 && !a.el.contains(b.el) && a.text !== b.text && top(a) && top(b)) over.push({ text: `${a.text} | ${b.text}`, el: name(a.el), by: Math.round(x) });
    }
  const targets: Record<string, unknown>[] = [];
  const unnamed: string[] = [];
  for (const el of document.querySelectorAll<HTMLElement>("button, a[href], input, select, summary, [role=button], [role=tab], [role=switch], [role=checkbox]")) {
    if (!seen(el) || (el as HTMLButtonElement).disabled || el.closest("[inert],[aria-hidden=true]")) continue;
    const b = el.getBoundingClientRect();
    const label = (el.getAttribute("aria-label") || el.getAttribute("title") || el.innerText || el.textContent || el.querySelector("[aria-label],title,[alt]")?.getAttribute("aria-label") || el.querySelector("title")?.textContent || (el as HTMLInputElement).labels?.[0]?.textContent || document.getElementById(el.getAttribute("aria-labelledby") ?? "")?.textContent || el.querySelector("img")?.alt || "").trim();
    if (!label) unnamed.push(name(el));
    // An invisible hit area round it counts: walk out from the middle until the hit is someone else's.
    const cx = b.left + b.width / 2;
    const cy = b.top + b.height / 2;
    const mine = (x: number, y: number) => {
      const hit = document.elementFromPoint(x, y);
      return !!hit && (hit === el || el.contains(hit));
    };
    if (!mine(cx, cy)) continue;
    const reach = (dx: number, dy: number) => {
      let d = 0;
      while (d < 24 && mine(cx + dx * (d + 1), cy + dy * (d + 1))) d++;
      return d;
    };
    const w = Math.max(b.width, reach(-1, 0) + reach(1, 0) + 1);
    const h = Math.max(b.height, reach(0, -1) + reach(0, 1) + 1);
    if (w < 43.5 || h < 43.5) targets.push({ label: label.slice(0, 30), w: Math.round(w), h: Math.round(h), el: name(el) });
  }
  const canvases = [...document.querySelectorAll("canvas")].filter((c) => seen(c) && c.getBoundingClientRect().width > 100).map((c) => ({ label: c.getAttribute("aria-label") ?? c.closest("[aria-label]")?.getAttribute("aria-label") ?? "", hidden: Boolean(c.closest("[aria-hidden=true]")) }));
  const canvasText = Object.entries((window as unknown as { __a11y?: { canvasText: Record<string, number> } }).__a11y?.canvasText ?? {}).filter(([, px]) => px < 9.95);
  const kept = (window as unknown as { __a11y?: { canvasText: Record<string, number> } }).__a11y;
  if (kept) kept.canvasText = {};
  return { small, cut, over, targets, unnamed, canvases, canvasText };
}
/** Contrast of on-screen DOM text against its own painted background: the text's boxes, and the page with the text hidden. */
export async function contrast(page: Page): Promise<{ text: string; el: string; ratio: number; px: number }[]> {
  const texts = await page.evaluate(() => {
    const ctx = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
    const rgb = (c: string) => {
      ctx.clearRect(0, 0, 1, 1);
      ctx.fillStyle = "#000";
      ctx.fillStyle = c;
      ctx.fillRect(0, 0, 1, 1);
      const d = ctx.getImageData(0, 0, 1, 1).data;
      return [d[0]!, d[1]!, d[2]!, d[3]! / 255];
    };
    return [...document.querySelectorAll("body *")].flatMap((el) => {
      const node = [...el.childNodes].find((n) => n.nodeType === 3 && (n.textContent ?? "").trim());
      if (!node || el.closest("script,style,noscript,.sr-only")) return [];
      const s = getComputedStyle(el);
      if (s.visibility === "hidden") return [];
      let alpha = 1;
      for (let n: Element | null = el; n; n = n.parentElement) alpha *= parseFloat(getComputedStyle(n).opacity);
      const disabled = Boolean(el.closest(":disabled,[aria-disabled=true]"));
      const r = document.createRange();
      r.selectNodeContents(node);
      const b = r.getBoundingClientRect();
      if (alpha < 0.05 || disabled || b.width < 2 || b.height < 2 || b.top < 0 || b.bottom > innerHeight || b.left < 0 || b.right > innerWidth) return [];
      const hit = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2);
      if (hit && hit !== el && !el.contains(hit) && !hit.contains(el)) return [];
      const colour = rgb(el instanceof SVGElement ? (s.fill.startsWith("url") ? "#000" : s.fill) : s.webkitTextFillColor || s.color);
      if (el instanceof SVGElement && s.fill.startsWith("url")) return [];
      return [{ text: (node.textContent ?? "").trim().slice(0, 40), el: (el.getAttribute("class") || el.tagName).slice(0, 60), colour, alpha: alpha * colour[3]!, px: parseFloat(s.fontSize), x: b.left, y: b.top, w: b.width, h: b.height }];
    });
  });
  const hide = await page.addStyleTag({ content: "*,*::before,*::after{-webkit-text-fill-color:transparent!important;text-shadow:none!important;-webkit-text-stroke-color:transparent!important}svg text,svg tspan{fill:transparent!important;stroke:transparent!important}" });
  const png = await page.screenshot();
  await hide.evaluate((n) => (n as Element).remove());
  const img = await pixels(png);
  const lum = (c: number[]) => {
    const f = (v: number) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
    return 0.2126 * f(c[0]!) + 0.7152 * f(c[1]!) + 0.0722 * f(c[2]!);
  };
  return texts
    .flatMap((t) => {
      const ratios: number[] = [];
      for (let y = Math.floor(t.y + t.h * 0.2); y < t.y + t.h * 0.8; y += 2)
        for (let x = Math.floor(t.x); x < t.x + t.w; x += 2) {
          const i = (y * img.w + x) * 4;
          const bg = [img.d[i]!, img.d[i + 1]!, img.d[i + 2]!];
          const fg = t.colour.slice(0, 3).map((v, k) => v * t.alpha + bg[k]! * (1 - t.alpha));
          const [a, b] = [lum(fg), lum(bg)];
          ratios.push((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05));
        }
      ratios.sort((a, b) => a - b);
      // The median: most of the word, not one bright grain behind it.
      const ratio = ratios[Math.floor(ratios.length / 2)] ?? 21;
      return ratio < 4.45 ? [{ text: t.text, el: t.el, ratio: Math.round(ratio * 100) / 100, px: t.px }] : [];
    });
}

export interface Pixels { w: number; h: number; d: Uint8ClampedArray }
export async function pixels(buf: Buffer): Promise<Pixels> {
  const img = await loadImage(buf);
  const c = createCanvas(img.width, img.height);
  const ctx = c.getContext("2d");
  ctx.drawImage(img, 0, 0);
  return { w: img.width, h: img.height, d: ctx.getImageData(0, 0, img.width, img.height).data };
}
/** Pixels that changed between two frames below the 52 px header, as a share of the screen, and where. */
export function changed(a: Pixels, b: Pixels): { share: number; box: [number, number, number, number] | null } {
  let n = 0;
  let [x0, y0, x1, y1] = [a.w, a.h, 0, 0];
  for (let y = 60; y < a.h; y++)
    for (let x = 0; x < a.w; x++) {
      const i = (y * a.w + x) * 4;
      if (Math.abs(a.d[i]! - b.d[i]!) + Math.abs(a.d[i + 1]! - b.d[i + 1]!) + Math.abs(a.d[i + 2]! - b.d[i + 2]!) < 30) continue;
      n++;
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x);
      y0 = Math.min(y0, y);
      y1 = Math.max(y1, y);
    }
  return { share: Math.round((n / (a.w * a.h)) * 10000) / 100, box: n ? [x0, y0, x1, y1] : null };
}

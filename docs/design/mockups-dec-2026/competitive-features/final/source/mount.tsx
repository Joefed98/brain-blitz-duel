/** The final set in the app's own page: window.mock(name, opts). The app's own emblem pictures are swapped for the final ones (PR 1009) as they appear. */
import { createRoot, type Root } from "react-dom/client";
import { flushSync } from "react-dom";
import "@/polish-layout/career.css";
import "@/polish-layout/rated.css";
import "@/polish-layout/rated-pages.css";
import "../../source/mock.css";
import "../../round-2/source/round-2.css";
import "./final.css";
import { CAST, setLong } from "../../source/kit";
import { ART, lights } from "./parts";
import { PAGES } from "./pages";
CAST.finn!.name = "FinnTheFearless_"; CAST.finn!.rating = 1506; // 16 characters, as TheInventor_2026 is
const swap = () => { for (const e of document.querySelectorAll<Element>("img, image")) for (const k of ["src", "href", "srcset"]) { const s = e.getAttribute(k), m = s && /\/identity\/emblems\/([a-z0-9-]+)\./.exec(s); if (m) k === "srcset" ? e.removeAttribute(k) : e.setAttribute(k, `${ART}/${m[1]}.webp`); } };
/** The app's example Best scores, put in line with the scores on the new pages. */
const BEST = [["queens", "Crowns", 200], ["freekick", "Top Bins", 200], ["matchup", "Gemstone", 200], ["wordsmith", "Nucleus", 196]] as const;
const best = () => document.querySelectorAll<HTMLElement>(".cr-best li").forEach((li, i) => { const b = BEST[i]; if (!b) return; const im = li.querySelector("img"), [n, t] = [li.querySelector("b"), li.querySelector<HTMLElement>(".cr-best-name")]; im?.removeAttribute("srcset"); im?.setAttribute("src", `/tiles/${b[0]}.webp`); if (n) n.textContent = String(b[2]); if (t) t.textContent = b[1]; });
new MutationObserver(swap).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["src", "href"] }); swap();
let root: Root | null = null, on = "", put: HTMLElement | null = null;
const w = window as never as Record<string, unknown>;
w.mock = (page: string, o: { long?: boolean; [k: string]: unknown } = {}) => {
  setLong(Boolean(o.long));
  const p = PAGES[page]; if (!p) throw new Error(`no page ${page}`);
  const key = JSON.stringify([page, page === "film" ? 0 : o]);
  if (root && key !== on) { root.unmount(); put?.remove(); root = null; scrollTo(0, 0); }
  on = key;
  if (!root) {
    const host = document.createElement("div"); host.setAttribute("data-tab-screen", "mock");
    if (p.into) { host.className = "mk-in r2 fn"; document.querySelector(p.into[1])!.after(host); } else { host.className = "mk r2 fn"; host.setAttribute("data-skin", "profile"); document.body.append(host); }
    root = createRoot(host);
  }
  // The career page sits on the player's tier colour in all three tabs.
  for (const e of document.querySelectorAll<HTMLElement>(".screen-background")) { e.classList.toggle("fn-bg", Boolean(p.tint)); for (const [k, x] of Object.entries({ ...lights("volt"), "--at": "50% 24%" })) e.style.setProperty(k, x); }
  flushSync(() => root!.render(p.draw(o as never))); swap(); if (p.tint) best();
};

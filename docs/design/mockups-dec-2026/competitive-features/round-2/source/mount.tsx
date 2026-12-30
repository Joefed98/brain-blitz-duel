/** Round two in the app's own page: window.mock(name, opts). The app's own emblem pictures are swapped for the Flight set as they appear. */
import { createRoot, type Root } from "react-dom/client";
import { flushSync } from "react-dom";
import "@/polish-layout/career.css";
import "@/polish-layout/rated.css";
import "@/polish-layout/rated-pages.css";
import "../../source/mock.css";
import "./round-2.css";
import { CAST, setLong } from "../../source/kit";
import { ART } from "./parts";
import { PAGES } from "./pages";
CAST.finn!.name = "FinnTheFearless_"; // 16 characters, as TheInventor_2026 is
const swap = () => { for (const e of document.querySelectorAll<Element>("img, image")) for (const k of ["src", "href", "srcset"]) { const s = e.getAttribute(k), m = s && /\/identity\/emblems\/([a-z0-9]+)(?:-large)?\./.exec(s); if (m) k === "srcset" ? e.removeAttribute(k) : e.setAttribute(k, `${ART}/${m[1]}.webp`); } };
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
    if (p.into) { host.className = "mk-in r2"; document.querySelector(p.into[1])!.after(host); } else { host.className = "mk r2"; host.setAttribute("data-skin", "profile"); document.body.append(host); }
    put = host; root = createRoot(host);
  }
  flushSync(() => root!.render(p.draw(o as never))); swap();
};

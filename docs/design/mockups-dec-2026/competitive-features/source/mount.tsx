/** Put into the app's own page by shots.ts: window.mock(name, opts) draws one of this round's pages over it, or in it. */
import { createRoot, type Root } from "react-dom/client";
import { flushSync } from "react-dom";
import "@/polish-layout/career.css";
import "@/polish-layout/rated.css";
import "@/polish-layout/rated-pages.css";
import "./mock.css";
import { setLong } from "./kit";
import { PAGES } from "./pages";
let root: Root | null = null, on = "", put: HTMLElement | null = null;
const w = window as never as Record<string, unknown>;
w.mock = (page: string, o: { long?: boolean; t?: number; [k: string]: unknown } = {}) => {
  setLong(Boolean(o.long));
  const p = PAGES[page];
  if (!p) throw new Error(`no page ${page}`);
  const key = JSON.stringify([page, { ...o, t: 0 }]);
  if (root && key !== on) { root.unmount(); put?.remove(); root = null; scrollTo(0, 0); }
  on = key;
  if (!root) {
    const host = document.createElement("div");
    host.setAttribute("data-tab-screen", "mock");
    if (p.into) { host.className = "mk-in"; const at = document.querySelector(p.into[1])!; p.into[0] === "after" ? at.after(host) : p.into[0] === "before" ? at.before(host) : at.replaceWith(host); }
    else { host.className = "mk"; host.setAttribute("data-skin", "profile"); document.body.append(host); }
    put = host;
    root = createRoot(host);
  }
  flushSync(() => root!.render(p.draw(o as never)));
};

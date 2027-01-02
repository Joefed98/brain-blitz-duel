/** Put into the app's own page by shots.ts: window.mock(name, opts) draws one of this round's pages over it. */
import { createRoot, type Root } from "react-dom/client";
import { flushSync } from "react-dom";
import "./mock.css";
import "./mock2.css";
import { PAGES } from "./next"; import { setLong } from "./kit";
let root: Root | null = null, put: HTMLElement | null = null;
(window as never as Record<string, unknown>).mock = (page: string, o: object = {}) => {
  const p = PAGES[page]; if (!p) throw new Error(`no page ${page}`);
  root?.unmount(); put?.remove(); put = document.createElement("div"); put.className = "mk"; put.setAttribute("data-tab-screen", "mock"); document.body.append(put); root = createRoot(put);
  setLong(false); flushSync(() => root!.render(p.draw(o)));
};
(window as never as Record<string, unknown>).mockIds = Object.keys(PAGES);
(window as never as Record<string, unknown>).mockLabels = Object.fromEntries(Object.entries(PAGES).map(([k, p]) => [k, p.label]));

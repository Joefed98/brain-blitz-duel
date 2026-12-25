import { run, measure } from "./kit.js";

const q = new URLSearchParams(location.search);
const params = {
  game: q.get("game"),
  frame: q.get("frame") || "start",
  w: +(q.get("w") || 390),
  h: +(q.get("h") || 844),
  t: +(q.get("t") || 0),
  dpr: +(q.get("dpr") || 1),
};
window.__measure = measure;
window.addEventListener("error", (e) => (window.__err = String(e.message)));
const mod = await import(`./games/${params.game}.js`);
try {
  await run(mod.default, params);
} catch (e) {
  window.__err = String(e && e.stack ? e.stack : e);
  throw e;
}

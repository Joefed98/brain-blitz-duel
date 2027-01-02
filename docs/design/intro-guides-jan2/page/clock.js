// The page's own clock, set up before any of the game's code runs. The games read performance.now(), Date.now() and the
// time requestAnimationFrame gives them; here all three run at a rate the guide sets, so the real game can be slowed or
// held still at the moment a step is about. The guide's own words and buttons use the real clock (window.__clock.real).
(() => {
  const real = performance.now.bind(performance);
  const raf = window.requestAnimationFrame.bind(window);
  const day = Date.now() - real();
  let rate = 1, r0 = real(), v0 = r0, last = 0, cap = Infinity;
  const at = (r) => Math.min(cap, v0 + (r - r0) * rate);
  window.__clock = { real, raf, now: () => at(real()), rate: () => rate, set(next) { if (next === rate) return; const r = real(); v0 = at(r); r0 = r; rate = next; },
    // Never runs past this moment, however late a frame comes: a picture that is to stand still stands at the right one.
    until(next) { const r = real(); v0 = at(r); r0 = r; cap = next; } };
  performance.now = () => at(real());
  Date.now = () => Math.round(day + at(real()));
  window.requestAnimationFrame = (run) => raf((t) => run((last = Math.max(last, at(t)))));
  // The app asks for its art from the site's root; a published page's files sit beside the page.
  const beside = (u) => window.__art?.[u] ?? (typeof u === "string" && u[0] === "/" && u[1] !== "/" ? new URL("." + u, document.baseURI).href : u);
  const src = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, "src");
  Object.defineProperty(HTMLImageElement.prototype, "src", { ...src, set(u) { src.set.call(this, beside(u)); } });
  const attr = Element.prototype.setAttribute;
  Element.prototype.setAttribute = function (name, value) { return attr.call(this, name, (name === "src" && this instanceof HTMLImageElement) || (name.endsWith("href") && this instanceof SVGImageElement) ? beside(value) : value); };
  const attrNS = Element.prototype.setAttributeNS;
  Element.prototype.setAttributeNS = function (ns, name, value) { return attrNS.call(this, ns, name, name.endsWith("href") && this instanceof SVGImageElement ? beside(value) : value); };
  const Ask = window.Request;
  window.Request = class extends Ask { constructor(u, init) { super(beside(u), init); } };
  const get = window.fetch.bind(window);
  // (A model's own textures are read back from blobs the page made itself, which a published page may not fetch.)
  const made = new Map();
  const make = URL.createObjectURL.bind(URL);
  URL.createObjectURL = (o) => { const u = make(o); if (o instanceof Blob) made.set(u, o); return u; };
  const drop = URL.revokeObjectURL.bind(URL);
  URL.revokeObjectURL = (u) => { made.delete(u); drop(u); };
  window.fetch = (u, init) => (made.has(u) ? Promise.resolve(new Response(made.get(u))) : get(beside(u), init));
})();

/**
 * A clock for a live game's page that a check can run fast, slow or not at all: a 90-second match in 30 seconds, or a moment held
 * still for its picture. Goes into the page before anything of its own (`openLive`'s `first`): `window.__clock.rate` is how many
 * of its seconds pass in one real one. Everything the live code asks (Date, performance, timeouts) is on it; frames and repeats
 * come as often as ever. A tool for the checks; not app code.
 */
export const pageClock = (rate: number): string => `(() => {
  const real = Date.now.bind(Date), start = performance.now.bind(performance);
  let from = start(), base = real(), rate = ${rate};
  const t0 = base, p0 = from;
  const at = () => base + (start() - from) * rate;
  window.__clock = { get rate() { return rate; }, set rate(k) { base = at(); from = start(); rate = k; } };
  Date.now = () => Math.floor(at());
  performance.now = () => p0 + at() - t0;
  const due = new Map(), set = window.setTimeout.bind(window), clear = window.clearTimeout.bind(window);
  let next = 1e9;
  window.setTimeout = (fn, ms = 0, ...args) => {
    if (!(ms > 0) || typeof fn !== "function") return set(fn, ms, ...args);
    due.set(++next, { at: at() + ms, go: () => fn(...args) });
    return next;
  };
  window.clearTimeout = (id) => void (due.delete(id) || clear(id));
  window.setInterval(() => {
    const now = at();
    for (const [id, job] of [...due].filter(([, j]) => j.at <= now).sort((a, b) => a[1].at - b[1].at)) if (due.delete(id)) job.go();
  }, 4);
})()`;

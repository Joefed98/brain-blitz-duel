/** An init script that runs the page's own clock (performance.now, Date.now, timers, frame and touch times) k times slower from window.__slowFrom on: a busy machine without a graphics card then draws a 3D game at its full frame count. */
export const SLOW = (k: number) => `(() => { const k = ${k}, p0 = performance.now(), d0 = Date.now(), now = performance.now.bind(performance), date = Date.now, raf = window.requestAnimationFrame.bind(window), st = window.setTimeout.bind(window), si = window.setInterval.bind(window);
  window.__slowFrom = null; const at = (t) => window.__slowFrom === null ? t : window.__slowFrom + (t - window.__slowFrom) / k;
  performance.now = () => at(now()); Date.now = () => Math.round(d0 + performance.now() - p0);
  window.requestAnimationFrame = (f) => raf((t) => f(at(t)));
  window.setTimeout = (f, ms, ...a) => st(f, window.__slowFrom === null ? ms : (ms || 0) * k, ...a); window.setInterval = (f, ms, ...a) => si(f, window.__slowFrom === null ? ms : (ms || 0) * k, ...a); void date; window.__slowNow = now;
  const ts = Object.getOwnPropertyDescriptor(Event.prototype, "timeStamp").get; Object.defineProperty(Event.prototype, "timeStamp", { get() { return at(ts.call(this)); }, configurable: true }); })();`;

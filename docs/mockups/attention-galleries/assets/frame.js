/*
 * Attention galleries: shared frame and helpers (mockups only).
 * AG.frame() draws GameFrame's 60 px header, the big-figure band, the board slot and the dock.
 * Every page reads ?state= and ?level= so one file can be photographed in each state.
 */
(function () {
  const params = new URLSearchParams(location.search);
  const css = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function timerColour(left, totalS) {
    const secsLeft = left * totalS;
    if (secsLeft <= 10) return css("--jz-timer-5");
    const f = (secsLeft - 10) / Math.max(1, totalS - 10);
    if (f > 0.75) return css("--jz-timer-1");
    if (f > 0.5) return css("--jz-timer-2");
    if (f > 0.25) return css("--jz-timer-3");
    return css("--jz-timer-4");
  }

  function timerSvg(left, totalS) {
    const r = 19, c = 2 * Math.PI * r;
    const col = timerColour(left, totalS);
    return `<svg class="ag-timer" viewBox="0 0 48 48" role="img" aria-label="${Math.round(left * totalS)} seconds left">
      <circle class="track" cx="24" cy="24" r="${r}" fill="none" stroke-width="5"/>
      <circle cx="24" cy="24" r="${r}" fill="none" stroke="${col}" stroke-width="5" stroke-linecap="round"
        stroke-dasharray="${(c * left).toFixed(2)} ${c.toFixed(2)}" transform="rotate(-90 24 24)"/>
      <circle cx="24" cy="24" r="12" fill="${col}" opacity="0.14"/>
    </svg>`;
  }

  const ICON_HELP = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9.5"/><path d="M9.6 9.3a2.5 2.5 0 0 1 4.8.9c0 1.7-2.4 2.2-2.4 3.8"/><circle cx="12" cy="17.2" r="0.6" fill="currentColor"/></svg>`;
  const ICON_SOUND = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11"/></svg>`;

  /**
   * opts: name, context, best, timerLeft (0..1), timerS, fig: { cap, num, of, side, tone }, dock (html), label
   */
  function frame(opts) {
    const root = document.createElement("div");
    root.className = "ag-screen";
    root.innerHTML = `
      <header class="ag-head">
        <div class="ag-head-left">
          <div class="ag-name" data-fit>${opts.name}</div>
          <div class="ag-context"><span class="ag-dot"></span><span data-fit>${opts.context ?? "Attention, practice"}</span></div>
        </div>
        ${opts.timer === false ? '<span class="ag-timer" style="width:48px" aria-hidden="true"></span>' : timerSvg(opts.timerLeft ?? 0.7, opts.timerS ?? 60)}
        <div class="ag-head-right">
          <div class="ag-score"><span class="ag-score-label">Best</span><span class="ag-score-value">${opts.best ?? 168}</span></div>
          <button class="ag-icon-btn" aria-label="How to play">${ICON_HELP}</button>
          <button class="ag-icon-btn" aria-label="Sound">${ICON_SOUND}</button>
        </div>
      </header>
      <div class="ag-figure">
        <span class="ag-fig-cap" data-fit></span>
        <b class="ag-fig-num"></b>
        <span class="ag-fig-side" data-fit></span>
      </div>
      <main class="ag-board"></main>
      <footer class="ag-dock">${opts.dock ?? ""}</footer>
      <div class="ag-label">${opts.label ?? ""}</div>`;
    document.body.appendChild(root);
    const api = {
      root,
      board: root.querySelector(".ag-board"),
      dock: root.querySelector(".ag-dock"),
      setFigure(fig) {
        root.querySelector(".ag-fig-cap").textContent = fig.cap ?? "";
        root.querySelector(".ag-fig-side").textContent = fig.side ?? "";
        const num = root.querySelector(".ag-fig-num");
        num.innerHTML = `${fig.num}${fig.of != null ? `<small> / ${fig.of}</small>` : ""}`;
        if (fig.tone) num.dataset.tone = fig.tone; else delete num.dataset.tone;
        fitAll(root);
      },
      setTimer(left, totalS) {
        if (opts.timer === false) return; // the game draws its own clock in its world (Bomb Defusal)
        root.querySelector(".ag-timer").outerHTML = timerSvg(left, totalS);
      },
      /** The board slot's inner box in CSS px. */
      box() {
        const r = api.board.getBoundingClientRect();
        const cs = getComputedStyle(api.board);
        return {
          w: r.width - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight),
          h: r.height - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom),
        };
      },
    };
    if (opts.fig) api.setFigure(opts.fig);
    if (params.has("label")) document.documentElement.dataset.showLabel = "";
    return api;
  }

  /** Shrink a single line until it fits its box (19 px down to 12 px); never an ellipsis. */
  function fitText(el, min = 12) {
    el.style.fontSize = "";
    let size = parseFloat(getComputedStyle(el).fontSize);
    const parent = el.parentElement;
    const room = () => (el.classList.contains("ag-name") ? parent.clientWidth : el.clientWidth || parent.clientWidth);
    let guard = 30;
    while (el.scrollWidth > room() + 0.5 && size > min && guard--) {
      size -= 0.5;
      el.style.fontSize = size + "px";
      el.style.lineHeight = Math.round(size * 1.2) + "px";
    }
    if (el.scrollWidth > room() + 0.5) el.style.whiteSpace = "normal";
  }
  function fitAll(root = document) {
    root.querySelectorAll("[data-fit]").forEach((el) => fitText(el));
  }

  /** A crisp canvas of w × h CSS px. Returns the 2D context already scaled to CSS px. */
  function canvas(el, w, h) {
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    el.width = Math.round(w * dpr);
    el.height = Math.round(h * dpr);
    el.style.width = w + "px";
    el.style.height = h + "px";
    const ctx = el.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return ctx;
  }

  function glow(ctx, x, y, r, colour, alpha = 1) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, colour);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.globalCompositeOperation = "lighter";
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function rrect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  /** Signals a screenshot script that the page has drawn (fonts loaded, then two frames). */
  function ready(delayMs = 0) {
    document.fonts.ready.then(() => {
      fitAll();
      setTimeout(() => requestAnimationFrame(() => requestAnimationFrame(() => (window.__agReady = true))), delayMs);
    });
  }

  window.AG = { params, css, rng, frame, fitText, fitAll, canvas, glow, rrect, ready, timerSvg };
})();

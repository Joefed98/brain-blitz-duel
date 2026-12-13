/*
 * Word galleries, round 2 (mockups only, Dec 2026): what round 2 adds to the shared kit. Joe's round-1 review: start
 * from today's look and upgrade it; every board centred between the header and the controls; finishes are moments on
 * the board (a win lights the words one by one, a loss drops the missed words into place), shown as 4 frames each.
 */
(function () {
  const { h } = K;
  window.R2 = true;

  /** The board's place in the stage: the space above and below it (offsets, unaffected by the gallery's scaling). */
  K.gapOf = (ph) => {
    const st = ph.querySelector(".ph-stage");
    const kids = [...st.children].filter((c) => !c.classList.contains("juice") && getComputedStyle(c).position !== "absolute");
    if (!kids.length) return null;
    const top = Math.min(...kids.map((c) => c.offsetTop));
    const bottom = Math.max(...kids.map((c) => c.offsetTop + c.offsetHeight));
    return { above: Math.round(top), below: Math.round(st.clientHeight - bottom) };
  };
  /** The caption: the piece size, then (once the page is laid out) the space above and below the board. */
  const metaOf = (p) => {
    const m = p._meta || { text: "" };
    requestAnimationFrame(() => {
      const span = p.closest(".cell")?.querySelector(".cap .m");
      const g = K.gapOf(p);
      if (!span || !g) return;
      span.textContent = (m.text ? m.text + " · " : "") + `space ${g.above} above, ${g.below} below`;
      span.classList.toggle("bad", !!(m.bad || Math.abs(g.above - g.below) > 6));
    });
    return { text: m.text, bad: m.bad };
  };

  /** today | round 2 for every level at both sizes. */
  K.compareRows = (game, todayId, makeNew) => {
    const rows = [];
    for (const [w, hh] of K.SIZES)
      for (const level of K.LEVELS)
        rows.push({
          title: `${K.LEVEL_NAME[level]}, ${w} × ${hh}`,
          cols: [
            { today: `${todayId}-${level}-${w}x${hh}`, cap: "Today", w, h: hh },
            { id: `${game}-${level}-${w}x${hh}`, cap: "Round 2", w, h: hh, make: () => makeNew(level, w, hh), metaFrom: metaOf },
          ],
        });
    return rows;
  };

  /* ------------------------------------------------------------------------------------- the finish, frame by frame */
  /** Each letter of a loss group gets its own span (so the letter drops, not its square). */
  function letterOf(el) {
    if (el._ml) return el._ml;
    if (!el.dataset.wa) return (el._ml = el);
    const t = [...el.childNodes].find((n) => n.nodeType === 3);
    const s = h("span.ml", t ? t.textContent : el.dataset.miss || "");
    if (t) t.replaceWith(s);
    else el.prepend(s);
    return (el._ml = s);
  }
  function lightWin(el, now) {
    if (el.dataset.wa) el.dataset.t = "gold";
    el.classList.add("won");
    if (now) el.classList.add("won-now");
  }

  /**
   * The finish at a moment: frac of the way through (0–1). Groups before the point are done, the group at it is half
   * way (win: its first letters lit, the newest with a glow; loss: its letters part way down, faint), later ones wait.
   */
  K.finishAt = (ph, groups, mode, frac, opts = {}) => {
    const n = groups.length;
    const t = frac * n;
    const done = frac >= 1 ? n : Math.floor(t);
    groups.forEach((g, i) => {
      g.forEach((el, k) => {
        if (mode === "win") {
          const light = opts.light || lightWin;
          if (i < done) light(el, i === done - 1 && frac < 1);
          else if (i === done && k < Math.ceil(g.length * (t - done))) light(el, true);
        } else {
          const l = letterOf(el);
          el.classList.add("miss-slot");
          if (i < done) l.classList.add("miss-done");
          else if (i === done && k <= Math.floor(g.length * (t - done))) l.classList.add("miss-drop");
          else l.classList.add("miss-hold");
        }
      });
    });
    if (frac >= 1) {
      const fig = ph.querySelector(".fig");
      if (mode === "win" && fig) fig.classList.add("gold");
      if (opts.figEnd != null && fig) fig.querySelector(".v").textContent = opts.figEnd;
      finale(ph, mode, opts);
    }
    if (opts.onAt) opts.onAt(frac);
  };

  /** The finish's word: small, in the figure row beside the big figure (never over the board). */
  function finale(ph, mode, opts) {
    const fig = ph.querySelector(".fig");
    if (!fig) return;
    let lab = fig.querySelector(".lab");
    if (!lab) fig.append((lab = h("span.lab")));
    lab.textContent = opts.juice || (mode === "win" ? "Solved" : "Time");
    lab.classList.add(mode === "win" ? "fin-win" : "fin-loss");
  }

  /** The same, animated: each word lights (or drops in) in turn. */
  K.playFinish = (ph, groups, mode, opts = {}) => {
    const step = opts.step ?? (mode === "win" ? 520 : 620);
    groups.forEach((g, i) =>
      g.forEach((el, k) => {
        if (mode === "loss") { letterOf(el).classList.add("miss-hold"); el.classList.add("miss-slot"); }
        setTimeout(() => {
          if (mode === "win") { (opts.light || lightWin)(el, false); el.classList.add("lit-pop"); }
          else { const l = letterOf(el); l.classList.remove("miss-hold"); l.classList.add("miss-fall"); }
        }, 500 + i * step + k * 60);
      }),
    );
    const end = 500 + groups.length * step + 400;
    setTimeout(() => {
      const fig = ph.querySelector(".fig");
      if (mode === "win" && fig) fig.classList.add("gold");
      if (opts.figEnd != null && fig) fig.querySelector(".v").textContent = opts.figEnd;
      finale(ph, mode, opts);
    }, end);
    if (opts.onPlay) opts.onPlay(step);
    return end;
  };

  /** The finish rows: win and loss, 4 frames each, at both sizes. make(mode, w, h) → { phone, groups, opts }. */
  K.finishRows = (game, make) => {
    const rows = [];
    for (const mode of ["win", "loss"])
      for (const [w, hh] of K.SIZES)
        rows.push({
          title: `${mode === "win" ? "Win" : "Loss"}, ${w} × ${hh}`,
          cols: [1, 2, 3, 4].map((k) => ({
            id: `${game}-${mode}-${k}-${w}x${hh}`, cap: `${k} of 4`, w, h: hh,
            make: () => { const r = make(mode, w, hh); r.phone._finish = r; return r.phone; },
            after: (p) => K.finishAt(p, p._finish.groups, mode, k / 4, p._finish.opts),
          })),
        });
    return rows;
  };

  /** The live finish (animated), win and loss at 390 × 844. */
  K.finishLive = (game, make) => ({
    title: "Watch it",
    text: "The same moments, animated. Tap Play again to watch them again.",
    node: () => h("div.btnrow", h("button", { onclick: () => location.reload() }, "Play again")),
    rows: [{ title: "390 × 844", cols: ["win", "loss"].map((mode) => ({ cap: mode === "win" ? "Win" : "Loss", w: 390, h: 844, make: () => { const r = make(mode, 390, 844); r.phone._finish = r; return r.phone; }, after: (p) => K.playFinish(p, p._finish.groups, mode, p._finish.opts) })) }],
  });

  /** The page's sections for the finish. */
  K.finishSections = (game, make, text) => [
    { title: "The finish", text: text || "A win lights the words on the board one by one. A loss drops the words you missed into their places on the board. Four moments of each.", rows: K.finishRows(game, make) },
    K.finishLive(game, make),
  ];

  /** A phone's juice word goes in the figure row too, never over the board. */
  const phone = K.phone;
  K.phone = (o) => {
    const p = phone({ ...o, juice: null });
    if (o.juice) finale(p, "win", { juice: o.juice });
    return p;
  };

  /** The crumbs point at the round-2 index. */
  const render = K.render;
  K.render = (page) => {
    render(page);
    const a = document.querySelector("nav.crumbs a");
    if (a) { a.textContent = "Word galleries, round 2"; a.href = "index.html#round-2"; }
  };
})();

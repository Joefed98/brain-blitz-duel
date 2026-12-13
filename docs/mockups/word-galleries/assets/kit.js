/*
 * Word galleries (mockups only, Dec 2026): the shared layout and the gallery page builder. Each game page lists its
 * frames (today's capture beside the new layout) and K.render() draws either the gallery or, with ?shot=<id>, one
 * phone at its real size for the screenshot tool (tools/shots.cjs).
 */
(function () {
  const K = (window.K = {});
  K.HEADER = 52; // name row 44 + the charge timer
  K.FIG = 48; // the progress figure row
  K.BOTTOM = 16; // controls end 16 px above the bottom
  K.PAD = 12;
  K.MIN_CELL = 36;
  K.LEVELS = ["easy", "normal", "expert"];
  K.SIZES = [[375, 667], [390, 844]];
  K.LEVEL_NAME = { easy: "Easy", normal: "Normal", hard: "Hard", expert: "Expert" };
  K.q = new URLSearchParams(location.search);

  /** h("div.a.b", {attrs}, ...children) */
  K.h = function h(sel, attrs, ...kids) {
    const [tag, ...cls] = sel.split(".");
    const e = document.createElement(tag || "div");
    if (cls.length) e.className = cls.join(" ");
    if (attrs != null && (typeof attrs !== "object" || attrs instanceof Node || Array.isArray(attrs))) {
      kids.unshift(attrs);
      attrs = null;
    }
    for (const k in attrs || {}) {
      const v = attrs[k];
      if (v == null || v === false) continue;
      if (k === "style" && typeof v === "object") { for (const sk in v) if (sk.startsWith("--")) e.style.setProperty(sk, v[sk]); else e.style[sk] = v[sk]; }
      else if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
      else if (k === "html") e.innerHTML = v;
      else e.setAttribute(k, v === true ? "" : v);
    }
    for (const c of kids.flat(9)) if (c != null && c !== false) e.append(c instanceof Node ? c : document.createTextNode(String(c)));
    return e;
  };
  const h = K.h;

  K.levelMark = (level) =>
    h("span.lvl", { "data-l": level }, h("span.bars", h("i"), h("i"), h("i"), h("i")), K.LEVEL_NAME[level]);

  /** The cell size that fits cols × rows into w × h with gap between, and whether it clears the 36 px floor. */
  K.fitCell = (cols, rows, w, h, gap = 3, max = 56) => {
    const c = Math.floor(Math.min((w - gap * (cols - 1)) / cols, (h - gap * (rows - 1)) / rows, max));
    return { cell: c, ok: c >= K.MIN_CELL, w: cols * c + (cols - 1) * gap, h: rows * c + (rows - 1) * gap };
  };

  /**
   * One phone. opts: w, h, name, level, figure {v, of, lab, cls}, side (nodes at the figure row's right), ctrl (node),
   * ctrlH (its height, for the stage arithmetic), stage(sw, sh) → node, timer (0–1 left), juice (a small word).
   */
  K.phone = (o) => {
    const ctrlH = o.ctrlH ?? 0;
    const sw = o.w - K.PAD * 2;
    const sh = o.h - K.HEADER - K.FIG - ctrlH - (ctrlH ? K.BOTTOM : 0) - 8;
    const t = o.timer ?? 0.72;
    const tc = t > 0.75 ? "--jz-timer-1" : t > 0.5 ? "--jz-timer-2" : t > 0.25 ? "--jz-timer-3" : "--jz-timer-4";
    const fig = o.figure || {};
    const P = {};
    const p = h(
      "div.phone",
      { style: { width: o.w + "px", height: o.h + "px" }, "data-game": o.game || "" },
      h("div.ph-head", h("div.row", h("div.name", o.name), K.levelMark(o.level), h("div.menu", "⋮")), h("div.timer", h("i", { style: { width: t * 100 + "%", background: `var(${tc})` } }))),
      h(
        "div.ph-fig",
        h("div.fig" + (fig.cls ? "." + fig.cls : ""), h("span.v", fig.v), fig.of != null ? h("span.of", "/" + fig.of) : null, fig.lab ? h("span.lab", fig.lab) : null),
        h("div.side", o.side || []),
      ),
      h("div.ph-stage", { style: { padding: "4px 0" } }, o.stage ? o.stage(sw, sh, P) : null, o.juice ? h("div.juice", o.juice) : null),
      o.ctrl ? h("div.ph-ctrl", { style: { height: ctrlH + K.BOTTOM + "px" } }, o.ctrl) : h("div", { style: { height: "16px", flex: "none" } }),
    );
    p._stage = { w: sw, h: sh };
    Object.assign(p, P);
    return p;
  };

  /** Scale a phone to its box's width (the gallery), keeping the box at the phone's aspect. */
  K.fitInto = (box, phone, w, hgt) => {
    box.classList.add("fit");
    box.style.aspectRatio = `${w} / ${hgt}`;
    box.append(phone);
    const apply = () => {
      const s = box.clientWidth / w;
      phone.style.transform = `scale(${s})`;
    };
    new ResizeObserver(apply).observe(box);
    apply();
  };

  K.todayImg = (file, w, hgt) => {
    const box = h("div.fit", { style: { aspectRatio: `${w} / ${hgt}` } });
    box.append(h("img", { src: "assets/today/" + file + ".webp", alt: "Today: " + file, loading: "lazy" }));
    return box;
  };

  /**
   * The page. page = { title, lede, sections: [{ title, text, rows: [{ cols: [frame…] }] }] }
   * frame = { id, cap, meta, bad, w, h, make: () => phone } | { today: file, cap, w, h }
   */
  K.render = (page) => {
    const shot = K.q.get("shot");
    if (shot) {
      for (const s of page.sections) for (const r of s.rows || []) for (const f of r.cols)
        if (f.id === shot) {
          document.body.style.margin = "0";
          document.body.style.width = f.w + "px";
          const p = f.make();
          p.id = "shot";
          document.body.append(p);
          if (f.after) f.after(p);
          return;
        }
      document.body.textContent = "no frame " + shot;
      return;
    }
    window.__frames = page.sections.flatMap((s) => (s.rows || []).flatMap((r) => r.cols.filter((f) => f.id).map((f) => ({ id: f.id, w: f.w, h: f.h, wait: f.wait || 0 }))));
    const root = h("main.gal");
    root.append(h("nav.crumbs", h("a", { href: "index.html" }, "Word galleries"), page.crumb ? " / " + page.crumb : ""));
    root.append(h("h1", page.title));
    if (page.lede) root.append(h("p.lede", { html: page.lede }));
    for (const n of page.notes || []) root.append(h("div.note", { html: n }));
    for (const s of page.sections) {
      root.append(h("h2", s.title));
      if (s.text) root.append(h("p", { html: s.text }));
      if (s.node) root.append(s.node());
      for (const r of s.rows || []) {
        if (r.title) root.append(h("h3", r.title));
        const grid = h("div.pair" + (r.cols.length === 3 ? ".three" : r.cols.length === 1 ? ".one" : ""));
        for (const f of r.cols) {
          const cell = h("div.cell");
          cell.append(h("p.cap", h("b", f.cap), f.meta ? h("span.m" + (f.bad ? ".bad" : ""), f.meta) : null));
          if (f.today) cell.append(K.todayImg(f.today, f.w, f.h));
          else {
            const box = h("div");
            const p = f.make();
            K.fitInto(box, p, f.w, f.h);
            cell.append(box);
            if (f.after) f.after(p);
            if (f.metaFrom) {
              const m = f.metaFrom(p);
              const span = cell.querySelector(".cap .m") || cell.querySelector(".cap").appendChild(h("span.m"));
              span.textContent = m.text;
              if (m.bad) span.classList.add("bad");
            }
          }
          grid.append(cell);
        }
        root.append(grid);
      }
    }
    if (page.footer) root.append(h("p", { html: page.footer }));
    document.body.append(root);
  };

  /** today | new for every level at both sizes: the standard comparison rows. */
  K.compareRows = (game, todayId, makeNew) => {
    const rows = [];
    for (const [w, hh] of K.SIZES)
      for (const level of K.LEVELS)
        rows.push({
          title: `${K.LEVEL_NAME[level]}, ${w} × ${hh}`,
          cols: [
            { today: `${todayId}-${level}-${w}x${hh}`, cap: "Today", w, h: hh },
            { id: `${game}-${level}-${w}x${hh}`, cap: "New", w, h: hh, make: () => makeNew(level, w, hh), metaFrom: (p) => p._meta || { text: "" } },
          ],
        });
    return rows;
  };

  /** Letter values (Forage): rarer letters worth more. */
  K.VALUE = { A: 1, E: 1, I: 1, O: 1, N: 1, R: 1, T: 1, L: 1, S: 1, U: 1, D: 2, G: 2, B: 3, C: 3, M: 3, P: 3, F: 4, H: 4, V: 4, W: 4, Y: 4, K: 5, J: 8, X: 8, Q: 10, Z: 10 };

  K.wait = (ms) => new Promise((r) => setTimeout(r, ms));
})();

/* ------------------------------------------------------------------------------------------ the finishes */
(function () {
  const { h } = K;
  /**
   * Win: the board lights word by word (each group's letters turn gold in reading order, a small lift). Loss: the
   * words you missed fade in, one word at a time, in the loss colour. groups: arrays of letter elements; for a loss
   * each element carries data-miss (its letter), drawn empty until its turn.
   */
  K.playFinish = (ph, groups, mode, opts = {}) => {
    const step = opts.step ?? (mode === "win" ? 520 : 620);
    const fig = ph.querySelector(".fig");
    groups.forEach((g, i) =>
      g.forEach((el, k) => {
        if (mode === "loss") { el.classList.add("miss-wait"); }
        setTimeout(() => {
          if (mode === "win") { if (el.dataset.wa) el.dataset.t = "gold"; el.classList.add("lit-pop"); }
          else { el.classList.remove("miss-wait"); el.classList.add("miss-in"); }
        }, 500 + i * step + k * 55);
      }),
    );
    const end = 500 + groups.length * step + 400;
    setTimeout(() => {
      if (mode === "win") fig && fig.classList.add("gold");
      if (opts.figEnd && fig) fig.querySelector(".v").textContent = opts.figEnd;
      const st = ph.querySelector(".ph-stage");
      const j = h("div.juice" + (mode === "loss" ? ".lossj" : ""), opts.juice || (mode === "win" ? "Solved" : "Time"));
      st.append(j);
    }, end);
    return end;
  };

  /** A finish page: Win and Loss side by side, replayable. make(mode, w, h) → { phone, groups, opts }. */
  K.finishPage = (game, title, make, note) => {
    const page = {
      crumb: title + ", the finish",
      title: title + ": the finish",
      lede: "Win: the board lights word by word. Loss: the words you missed fade in. Both end on the board, with the figure where it always is; no banner over the board. Tap Play again to watch it again.",
      notes: note ? [note] : [],
      sections: [
        {
          title: "Win and loss",
          node: () => h("div.btnrow", h("button", { onclick: () => location.reload() }, "Play again"), h("a", { href: game + ".html", style: { alignSelf: "center", marginLeft: "8px" } }, "Back to " + title)),
          rows: [
            { title: "390 × 844", cols: ["win", "loss"].map((mode) => ({ id: `${game}-finish-${mode}`, cap: mode === "win" ? "Win" : "Loss", w: 390, h: 844, wait: 6000, make: () => { const r = make(mode, 390, 844); r.phone._finish = r; return r.phone; }, after: (p) => K.playFinish(p, p._finish.groups, mode, p._finish.opts) })) },
            { title: "375 × 667", cols: ["win", "loss"].map((mode) => ({ id: `${game}-finish-${mode}-375`, cap: mode === "win" ? "Win" : "Loss", w: 375, h: 667, wait: 6000, make: () => { const r = make(mode, 375, 667); r.phone._finish = r; return r.phone; }, after: (p) => K.playFinish(p, p._finish.groups, mode, p._finish.opts) })) },
          ],
        },
      ],
    };
    K.render(page);
  };
})();

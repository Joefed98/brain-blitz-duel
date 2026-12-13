/* Nucleus: Charge (mockups only). Each outer letter holds 3 charges (pips), a spent letter goes dark, the centre never
   runs out, and the word using every letter recharges everything once. The core glows, charges and flares. */
(function () {
  const { h } = K;
  const B = window.BOARDS.wordsmith;

  function setup(p) {
    const centre = [...new Set(p.letters)].find((ch) => p.words.every((w) => w.word.includes(ch)));
    const outer = [...p.letters];
    outer.splice(outer.indexOf(centre), 1);
    return { centre, outer };
  }
  /** Spend charges for a list of words: each outer letter used takes one charge from the fullest disc of that letter. */
  function spend(outer, words) {
    const ch = outer.map(() => 3);
    for (const w of words) {
      const counts = {};
      for (const c of w) counts[c] = (counts[c] || 0) + 1;
      for (const c in counts) {
        for (let n = 0; n < counts[c]; n++) {
          let best = -1;
          outer.forEach((o, i) => { if (o === c && (best < 0 || ch[i] > ch[best])) best = i; });
          if (best >= 0 && ch[best] > 0) ch[best]--;
        }
      }
    }
    return ch;
  }

  function board(level, w, hh, st) {
    const p = B[level];
    const { centre, outer } = setup(p);
    const pool = p.words.filter((x) => x.word.length <= 6).map((x) => x.word);
    const found = st.found ?? pool.slice(0, st.n ?? 6);
    let charges = st.full ? outer.map(() => 3) : spend(outer, found.map((x) => x.replaceAll(centre, "")));
    const q = Math.min(1, 0.35 + found.length / 14);
    const pts = found.reduce((s, x) => s + (x.length >= 7 ? 7 : x.length - 2), 0);
    const ph = K.phone({
      w, h: hh, game: "nucleus", name: "Nucleus", level, timer: 0.55,
      figure: { v: found.length, of: p.wordCount, lab: "words" },
      side: [h("span.chip.charge", "Recharge ", h("b", st.recharged ? "used" : "1")), h("span.chip.gold", "Points ", h("b", pts))],
      ctrlH: 52 + 10 + 52,
      ctrl: h("div", { style: { width: "100%", display: "flex", flexDirection: "column", gap: "10px" } }, h("div.nc-strip", h("div.nc-word", st.typing || "")), h("div.nc-btns", h("div.wbtn.navy.sq", "⤮"), h("div.wbtn.navy", "Clear"), h("div.wbtn.gold" + (st.typing ? "" : ".off"), "Enter"))),
      stage: (sw, sh, P) => {
        const R2 = !!window.R2;
        const size = R2 ? Math.min(sw, sh - 24 - (st.reserve || 0), 380) : Math.min(sw, sh - 30, 360);
        const R = R2 ? size / 2 - Math.max(36, size * 0.12) : size / 2 - 34;
        const d = Math.max(44, Math.min(64, Math.floor((2 * Math.PI * R) / outer.length - 12)));
        const ring = h("div.nc-ring", { style: { width: size + "px", height: size + "px", "--d": d + "px" } });
        // Round 2: today's lit ring (the turned tray and its fine gold orbit) round the wheel.
        if (R2) ring.append(h("div.nc-tray"), h("div.nc-orbit", { style: { width: 2 * R + "px", height: 2 * R + "px" } }));
        P._discs = outer.map((c, i) => {
          const a = (i / outer.length) * Math.PI * 2 - Math.PI / 2;
          const x = size / 2 + Math.cos(a) * R, y = size / 2 + Math.sin(a) * R;
          const typed = st.typing && st.typedIdx && st.typedIdx.includes(i);
          const el = h("div.d" + (charges[i] === 0 ? ".spent" : ""), { "data-wa": "disc", "data-t": typed ? "gold" : null, style: { left: x + "px", top: y + "px" } }, c);
          const pr = R2 ? R - d / 2 - 10 : R + d / 2 + 10; // round 2: the dots just inside each letter, on the tray
          const px = size / 2 + Math.cos(a) * pr, py = size / 2 + Math.sin(a) * pr;
          const pips = h("div.pips", { style: { left: px + "px", top: py + "px" } }, [0, 1, 2].map((k) => h("i" + (k < charges[i] ? "" : ".off"))));
          ring.append(el, pips);
          el._pips = pips;
          return el;
        });
        const k = Math.round(d * 1.45);
        const core = h("div.nc-core", { style: { left: size / 2 + "px", top: size / 2 + "px", "--k": k + "px", "--q": q } }, h("div.d", { "data-wa": "disc", "data-t": "sapphire" }, centre), h("span.inf", "∞"));
        ring.append(core);
        P._core = core;
        P._meta = { text: `discs ${d} px, core ${k} px`, bad: d < K.MIN_CELL };
        return ring;
      },
    });
    ph._nc = { p, centre, outer, charges };
    return ph;
  }

  const mid = (level, w, hh) => board(level, w, hh, { n: level === "expert" ? 2 : 4 });

  /** Live: a word goes in (letters lift gold, the core flares, pips drain); then the all-letters word recharges every pip. */
  function playCharge(ph) {
    const { p, outer, centre } = ph._nc;
    const pang = p.words.find((x) => x.word.length === p.letters.length) || p.words[0];
    const word = h("div");
    const strip = ph.querySelector(".nc-word");
    let t = 800;
    // type the pangram letter by letter
    const used = new Set();
    [...pang.word].forEach((c, k) => {
      setTimeout(() => {
        strip.textContent += c;
        if (c === centre) return;
        const i = outer.findIndex((o, j) => o === c && !used.has(j));
        used.add(i);
        if (i >= 0) ph._discs[i].dataset.t = "gold";
      }, t + k * 160);
    });
    t += pang.word.length * 160 + 500;
    setTimeout(() => {
      const core = ph._core;
      core.classList.remove("flare"); void core.offsetWidth; core.classList.add("flare");
      core.style.setProperty("--q", 1);
      strip.textContent = "";
      ph._discs.forEach((d, i) => {
        d.removeAttribute("data-t");
        d.classList.remove("spent");
        [...d._pips.children].forEach((pip, k) => setTimeout(() => pip.classList.remove("off"), 150 + i * 40 + k * 60));
      });
      const ch = ph.querySelector(".chip.charge b"); ch.textContent = "used";
      const fig = ph.querySelector(".fig .v"); fig.textContent = +fig.textContent + 1;
      ph.querySelector(".ph-stage").append(h("div.juice", "Full charge"));
    }, t);
  }

  function finish(mode, w, hh) {
    const p = B.normal;
    const { outer, centre } = setup(p);
    if (mode === "win") {
      const words = p.words.filter((x) => x.word.length <= 6).slice(0, 5).map((x) => x.word);
      const ph = board("normal", w, hh, { found: p.words.slice(0, 16).map((x) => x.word), full: true, recharged: true });
      const groups = words.map((wd) => {
        const used = new Set();
        return [...wd].filter((c) => c !== centre).map((c) => { const i = outer.findIndex((o, j) => o === c && !used.has(j)); used.add(i); return ph._discs[i]; }).filter(Boolean);
      });
      return { phone: ph, groups, opts: { juice: "16 words, every charge used", step: 600 } };
    }
    const ph = board("normal", w, hh, { n: 6 });
    const missed = [...p.words].sort((a, b) => b.word.length - a.word.length).slice(0, 6);
    const chips = h("div.miss-chips", missed.map((x) => h("span.miss-wait", x.word)));
    ph.querySelector(".nc-ring").after(chips);
    return { phone: ph, groups: [...chips.children].map((c) => [c]), opts: { juice: "The best you missed" } };
  }

  function page() {
    return {
      crumb: "Nucleus",
      title: "Nucleus: Charge",
      lede: "Every outer letter holds three charges, shown as pips just outside it; each use spends one, and a spent letter goes dark. The centre letter never runs out (∞). The word that uses every letter recharges everything, once a round. The core’s glow builds as you find words and flares on each one. Real deals at each level.",
      notes: [
        "<b>New stamp:</b> charges limit which words can be made, so Charge needs a new <code>wordsmithRev</code>, and the deal must prove enough words fit inside the charges (and that the all-letters word exists on every board).",
        "Repeated letters (two L’s, two N’s) are separate discs with their own three charges; a word spends from the fuller one.",
        "<b>Concern:</b> ten outer letters × 3 charges is 30 letter uses; an everyday word spends about 4, so a board goes dark after roughly 8 words, about 16 with the recharge. “Words of 53” then reads as a target nobody can reach. Either the figure counts against what the charges allow (about 16), or letters hold 5 charges. I’d want the bands measured before choosing.",
      ],
      sections: [
        { title: "Today beside the new layout", text: "Mid-play: a few words found, some letters running low or dark.", rows: K.compareRows("nucleus", "wordsmith", mid) },
        {
          title: "The recharge (live)",
          text: "A board low on charge; the all-letters word goes in, the core flares and every pip refills. The still on the right is the low board before it.",
          node: () => h("div.btnrow", h("button", { onclick: () => location.reload() }, "Play again")),
          rows: [
            { title: "Normal, 390 × 844", cols: [
              { id: "nucleus-recharge-normal-390x844", cap: "Recharge, live", w: 390, h: 844, wait: 4800, make: () => board("normal", 390, 844, { n: 16 }), after: playCharge },
              { id: "nucleus-low-normal-390x844", cap: "Low on charge", w: 390, h: 844, make: () => board("normal", 390, 844, { n: 16 }) },
            ] },
            { title: "Expert, 375 × 667", cols: [
              { id: "nucleus-recharge-expert-375x667", cap: "Recharge, live", w: 375, h: 667, wait: 4800, make: () => board("expert", 375, 667, { n: 9 }), after: playCharge },
              { id: "nucleus-low-expert-375x667", cap: "Low on charge", w: 375, h: 667, make: () => board("expert", 375, 667, { n: 9 }) },
            ] },
          ],
        },
      ],
      footer: '<a href="finish-nucleus.html">The finish: win and loss</a>',
    };
  }
  window.G = window.G || {};
  window.G.nucleus = { B, board, mid, finish, page, setup };
})();

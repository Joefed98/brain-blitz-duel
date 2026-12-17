/* Pattern galleries round 4: the page (round 3's, plus Heave's pusher close-up).
   index.html                       every game: Joe's note, the pick, its sheet
   index.html?game=<id>             one game
   ?solo=1&game=<id>&state=<s>      one round-3 phone filling the window (checks; &freeze=<0..1> stops the finish)
   ?sheet=1&game=<id>               the game's picture sheet: today | round 4 at Easy, Normal, Expert (390×844), the
                                    win and loss finishes as frames, and today | round 4 at Normal on 375×667.
   Each game's file may set GAMES[id].text = { joe, pick, stamp, notes } and GAMES[id].frames = { win: [..], loss: [..] }
   (points of the 4 s finish, 0..1) and GAMES[id].variants = [{ key, label }] (Heave's two pushers). */
(function () {
  "use strict";
  const { H, GAMES, LEVEL_NAME, freezeAt } = window.PG;
  const ORDER = ["gridlock", "tessellate", "pipeline", "chroma", "skid", "heave", "lightbender", "topsy"];
  const LEVELS = ["easy", "normal", "expert"];
  const FRAMES = [0.12, 0.36, 0.6, 0.86];
  const params = new URLSearchParams(location.search);
  const freeze = params.get("freeze");
  const later = (fn) => setTimeout(fn, 200);

  function today(id, level, W, H_) {
    const d = H("div", "today");
    d.style.width = W + "px"; d.style.height = H_ + "px";
    const img = document.createElement("img");
    img.src = `../round-2/assets/today/${id}-${level}-${W === 375 ? 375 : 390}.jpg`;
    img.alt = `Today's ${GAMES[id].name}, ${LEVEL_NAME[level]}, from the December audit`;
    d.append(img);
    return d;
  }
  // A phone frozen at one point of its finish (or of its idle loops).
  function phoneAt(id, st, W, H_, at) {
    const el = window.PG.phone(id, st, W, H_);
    if (at !== undefined && at !== null) later(() => freezeAt(at, el));
    return el;
  }
  const cell = (label, el, cls = "") => {
    const c = H("div", "cell " + cls);
    c.append(H("div", "lab", label));
    const z = H("div", "zoom"); z.append(el); c.append(z);
    return c;
  };

  function sheet(id) {
    const g = GAMES[id];
    const box = H("div", "r3sheet");
    const W = 390, H_ = 844;
    if (g.closeUp) { box.append(H("div", "sz", "Pusher close-up · pick one")); box.append(g.closeUp()); }
    const variants = g.variants ?? [{ key: null, label: "" }];
    for (const v of variants) {
      if (v.key) window.PG.variant = v.key;
      box.append(H("div", "sz", `390×844 · today | round 4${v.label ? " · " + v.label : ""}`));
      const r = H("div", "r3row");
      for (const lv of LEVELS) {
        const pair = H("div", "r3pair");
        pair.append(cell(`Today · ${LEVEL_NAME[lv]}`, today(id, lv, W, H_), "t"), cell(`Round 4 · ${LEVEL_NAME[lv]}`, phoneAt(id, lv, W, H_, 0.3)));
        r.append(pair);
      }
      box.append(r);
      for (const st of ["win", "loss"]) {
        const fr = g.frames?.[st] ?? FRAMES;
        box.append(H("div", "sz", `${st === "win" ? "Win" : "Loss"} · ${LEVEL_NAME[g.endLevel]} · frames of the 4 s finish${v.label ? " · " + v.label : ""}`));
        const rr = H("div", "r3row frames");
        fr.forEach((t, i) => rr.append(cell(`${st === "win" ? "Win" : "Loss"} ${i + 1} · ${(t * 4).toFixed(1)} s`, phoneAt(id, st, W, H_, t))));
        box.append(rr);
      }
      window.PG.variant = null;
    }
    box.append(H("div", "sz", "375×667 · today | round 4"));
    const r2 = H("div", "r3row");
    const pair = H("div", "r3pair");
    pair.append(cell("Today · Normal", today(id, "normal", 375, 667), "t"), cell("Round 4 · Normal", phoneAt(id, "normal", 375, 667, 0.3)));
    r2.append(pair);
    box.append(r2);
    return box;
  }

  if (params.get("solo")) {
    document.body.classList.add("solo");
    if (params.get("variant")) window.PG.variant = params.get("variant");
    const el = window.PG.phone(params.get("game"), params.get("state") || "normal", innerWidth, innerHeight);
    document.body.innerHTML = ""; document.body.append(el);
    if (freeze !== null) later(() => freezeAt(Number(freeze)));
    return;
  }

  if (params.get("sheet")) {
    const id = params.get("game");
    document.body.className = "sheet";
    document.body.innerHTML = "";
    document.body.append(H("h2", "", `${GAMES[id].name} · round 4 <span style="color:var(--jz-text-3);font-size:15px">today on the left of each pair, round 4 beside it</span>`));
    document.body.append(sheet(id));
    return;
  }

  const root = document.getElementById("gallery");
  const only = params.get("game");
  const nav = H("nav", "");
  for (const id of ORDER) { const a = H("a", "", GAMES[id].name); a.href = `?game=${id}`; nav.append(a); }
  if (only) { const a = H("a", "", "All eight"); a.href = "index.html"; nav.prepend(a); }
  root.append(nav);
  for (const id of only ? [only] : ORDER) {
    const g = GAMES[id], t = g.text ?? {};
    const sec = H("section", "");
    sec.id = id;
    sec.append(H("h2", "", `${g.name} <small>Pattern</small>${t.stamp ? ' <span class="stamp">new stamp</span>' : ""}`));
    if (t.joe) sec.append(H("p", "pick", `<b>Joe:</b> ${t.joe}`));
    if (t.pick) sec.append(H("p", "pick", t.pick));
    sec.append(sheet(id));
    root.append(sec);
  }
})();

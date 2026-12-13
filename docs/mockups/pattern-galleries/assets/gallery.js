/* Pattern galleries, round 2: the page. index.html shows every game; <game>.html one game. Every picture is a pair:
   TODAY on the left (a capture of the live app, assets/today/) and the upgrade beside it.
   ?game=<id>&state=<state>&solo=1 draws one upgrade phone filling the window (the screenshot script uses it;
   &freeze=0.6 stops the finish at 60 %). ?game=<id>&sheet=1 draws that game's gallery image alone. */
(function () {
  "use strict";
  const { H, phone, GAMES, STATES, LEVEL_NAME, freezeAt, restart } = window.PG;

  const ORDER = ["gridlock", "tessellate", "pipeline", "chroma", "skid", "heave", "lightbender", "topsy"];
  const TEXT = {
    gridlock: {
      pick: `<b>Agreed in round 1; kept.</b> Today's lot, upgraded: today's grey frame, lit, with today's lanes painted behind the cars; the cars lit (a roof sheen, glass windscreens, lamps, a contact shadow); the gold car <b>polished metal</b> as mocked (a five-stop gold, a moving sheen, a warm pool of light, a crest). The board fills the width, edge to edge with its exit tab: 360 px at 375×667 (today 350) and 378 at 390×844 (today 365); a full 10 % over today's would run off the phone. Expert grows by rows (7×9), up and down. <span class="stamp">new stamp</span> for Expert's 7×9 lot; the rest is look only.`,
      notes: { easy: "6×6, as today", normal: "7×7, as today", expert: "7×9: two rows more (today 7×7)",
        win: "The gold car drives out through the gate; the gate lamp goes green", loss: "Time: the cars still in its row outlined red" },
    },
    tessellate: {
      pick: `Today's cream board with brass studs, upgraded: a light over the board, bevelled cream squares, polished brass studs that cast shadows, glossy pieces (a bright band, a spot of light, a lit top edge, a shaded foot). The piece under the finger lifts, its landing squares dashed. <b>Today's big tray shelf stays</b>, now a lit shelf with the pieces sitting on it. Look only.`,
      notes: { easy: "5×5, as today", normal: "7×7, as today", expert: "8×8, as today",
        win: "Pieces press in, then a light sweeps the board", loss: "Time: today's “gaps left”, every empty square outlined" },
    },
    pipeline: {
      pick: `Today's grey steel network, upgraded with <b>real metal</b>: each pipe a lit steel cylinder (a bright line where the light falls, dark underneath), today's collars and hubs turned and lit, today's red valve wheel glossy. Water shows through a seam in every joined pipe, flowing out from the valve. Today's puzzle is kept: every tile is a pipe, all joined to the source. Look only.`,
      notes: { easy: "5×5, as today", normal: "7×7, as today", expert: "8×11, as today",
        win: "The water runs out through the whole network from the valve", loss: "The flow stops at the turned tile; it drips from the open pipe" },
    },
    chroma: {
      pick: `<b>Option B</b> on today's board. The ends are a hybrid: today's glossy ball (with its mark) at the start; the same ball, smaller, seated in round 1's ring at the end, so every line has a direction. The board fills the width at today's sizes (6×6, 9×9, 9×13), no dead space. <b>Bridge:</b> a raised steel deck, one line over it, one under. <b>One-way:</b> an engraved chevron plate that lights in the line's colour when used the right way. <span class="stamp">new stamp</span> (from Normal).`,
      notes: { easy: "6×6, no new squares", normal: "9×9: one bridge, two one-ways", expert: "9×13: two bridges, two one-ways",
        win: "Every line glows in turn", loss: "Time: the ends of the lines not joined pulse" },
    },
    skid: {
      pick: `Today's board and squares at today's sizes, lit better: frosted ice with a broad sheen and skate scratches, today's grey stone blocks now casting shadows down the ice, today's holes, thin ice, arrows and portal gems, a glossy ball with its reflection, a gold exit that flares. Today's arrows and Undo/Reset stay. Look only.`,
      notes: { easy: "8×8, as today", normal: "12×12, as today", expert: "11×13, as today",
        win: "The final slide into the gold exit, which flares", loss: "Today's dotted “last slide” line; the slide replays with ghosts" },
    },
    heave: {
      pick: `<b>Today's look, upgraded</b> (round 1 went too far): today's brick walls (now lit, with deep mortar and a shadow on the floor), today's cream floor (bevelled flagstones under a light), today's marks and gold pair. Wooden crates, lit; a crate home gets a <b>gold ring</b>. <b>A</b>: Undo costs a move, the button says “+1 move” <span class="stamp">new stamp</span>. <b>B</b>: a crate cornered for good gets an amber ring, “!” and “Stuck for good” (look only).`,
      notes: { easy: "9×9, three crates", normal: "9×9, five crates", expert: "9×9, seven crates: the B warning",
        win: "Each crate settles onto its mark with a gold ring", loss: "Time: the dead crate marked red and crossed" },
    },
    lightbender: {
      pick: `Today's purple bench and bricks at today's full width (10×10), upgraded: lit bricks that shadow the board, bombs with a lit fuse, today's silver gems that light cyan-white when the beam passes, gold-ringed mirrors in silver. <b>The beam is brighter</b>: a wide magenta glow round a white-hot core. Today's controls (mirror and splitter picker, FIRE, Undo, shots left). Look only.`,
      notes: { easy: "10×10, before the first shot", normal: "10×10: a shot fired, the beam stopped at a brick", expert: "10×10: more bricks and bombs",
        win: "The beam draws out; each gem lights as it reaches it", loss: "“Beam ends here”: the end sparks, ringed; missed gems dashed" },
    },
    topsy: {
      pick: `Today's dark board and coloured holes, in 3D: a slab with real edges that tips toward the swipe, today's grey blocks raised, glossy balls that roll (a turning band) and slide. <b>Swipe only on screen</b>: the arrow buttons are gone and the board grows into their space; the arrows stay an option under Controls, and a computer uses the arrow keys. <b>Today there is no swipe</b> (the stage takes the arrow pad and keys). Input only: no new stamp.`,
      notes: { easy: "10×9, three balls a board; the swipe hint", normal: "10×10, six balls", expert: "10×10, eight balls",
        win: "The board tips; the balls drop into their holes", loss: "Time: the balls left out ringed" },
    },
  };

  const params = new URLSearchParams(location.search);
  const only = document.body.dataset.game || params.get("game");

  function todayImg(id, state, W, H_) {
    const lvl = state === "win" || state === "loss" ? "normal" : state;
    const img = H("img", "today");
    img.src = `assets/today/${id}-${lvl}-${W}x${H_}.webp`;
    img.alt = `${GAMES[id].name} today, ${LEVEL_NAME[lvl]}`;
    img.style.width = W + "px"; img.style.height = H_ + "px";
    return img;
  }

  function pairFor(id, state) {
    const c = H("div", "cell");
    const label = state === "win" ? `<em>Win</em>` : state === "loss" ? `<em>Loss</em>` : LEVEL_NAME[state];
    c.append(H("div", "lab", label));
    const z = H("div", "zoom pair");
    const a = H("div", "side"), b = H("div", "side up");
    a.append(H("span", "tag", state === "win" || state === "loss" ? "Today · Normal (no finish)" : "Today"), todayImg(id, state, 375, 667));
    b.append(H("span", "tag", "Upgrade"), phone(id, state, 375, 667));
    z.append(a, b);
    c.append(z);
    c.append(H("div", "note", TEXT[id].notes[state] ?? ""));
    return c;
  }

  function section(id) {
    const g = GAMES[id];
    const sec = H("section", "");
    sec.id = id;
    const rel = document.body.dataset.game ? "" : `<a href="${id}.html" style="font-size:13px">open alone</a>`;
    sec.append(H("h2", "", `${g.name} <small>Pattern · today | upgrade</small> ${rel}`));
    sec.append(H("p", "pick", TEXT[id].pick));
    if (g.legend) {
      const lg = H("div", "legend");
      const [bridge, oneway] = g.legend();
      const f1 = H("figure", ""); f1.append(bridge); f1.append(H("figcaption", "", "<b>Bridge</b>One line over the deck (along the rails), one under it (through the tunnel mouths). A square two lines share."));
      const f2 = H("figure", ""); f2.append(oneway); f2.append(H("figcaption", "", "<b>One-way</b>Pass straight through, the way the chevrons point (from the ball to the ringed ball). Lights in the line's colour when used right."));
      lg.append(f1, f2);
      sec.append(lg);
    }
    const row = H("div", "row");
    for (const st of STATES) row.append(pairFor(id, st));
    sec.append(row);
    const rb = H("button", "replay", "Replay the finishes");
    rb.type = "button";
    rb.onclick = () => restart(row);
    sec.append(rb);
    return sec;
  }

  if (params.get("solo")) {
    document.body.classList.add("solo");
    const id = params.get("game"), st = params.get("state") || "normal";
    const el = phone(id, st, window.innerWidth, window.innerHeight);
    document.body.innerHTML = "";
    document.body.append(el);
    const f = params.get("freeze");
    if (f !== null) setTimeout(() => freezeAt(Number(f), document), 120);
    return;
  }

  const root = document.getElementById("gallery");
  if (params.get("sheet")) {
    // One game's gallery image: its five pairs in a row, today on the left of each.
    document.body.classList.add("sheet");
    root.innerHTML = "";
    root.append(H("h1", "", `${GAMES[only].name} <b>· today | upgrade</b>`));
    root.append(section(only));
    root.querySelector(".replay")?.remove();
    const f = params.get("freeze");
    if (f !== null) setTimeout(() => freezeAt(Number(f), document), 150);
    return;
  }
  const ids = only ? [only] : ORDER;
  const nav = H("nav", "");
  if (only) nav.append(H("a", "", `<a href="index.html">← All eight games</a>`).firstChild);
  for (const id of ORDER) { const a = H("a", "", GAMES[id].name); a.href = only ? `${id}.html` : `#${id}`; nav.append(a); }
  root.append(nav);
  for (const id of ids) root.append(section(id));
})();

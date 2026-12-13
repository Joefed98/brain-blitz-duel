/* Pattern galleries: the page. index.html shows every game; <game>.html one game; ?game=<id>&state=<state>&solo=1
   draws one phone filling the window (the screenshot script uses it; &freeze=0.6 stops the finish at 60 %). */
(function () {
  "use strict";
  const { H, phone, GAMES, STATES, LEVEL_NAME, freezeAt, restart } = window.PG;

  const ORDER = ["gridlock", "tessellate", "pipeline", "chroma", "skid", "heave", "lightbender", "topsy"];
  const TEXT = {
    gridlock: {
      pick: `<b>Pick:</b> a lit car park; every car painted and glazed, the gold car <b>polished metal</b> (a five-stop gold, a sheen that runs across it, a warm pool of light under it and a crest on the bonnet) so it can't be mistaken for a yellow car. The lot grows by rows, 6×6 → 7×7 → 7×8 → 7×9, because 7 columns is the most a 375 px phone holds at 44 px. <span class="stamp">new stamp</span> for Hard and Expert (non-square lots).`,
      notes: { easy: "6×6, par 6", normal: "7×7, par 14 (today's lot size)", hard: "7×8: one row more, up and down", expert: "7×9: two rows more",
        win: "The row clears; the gold car drives out through the gate, the gate lamps go green", loss: "Time: the cars still in the gold car's row outlined and marked" },
    },
    tessellate: {
      pick: `<b>Pick:</b> pieces as lit acrylic blocks (one gradient a piece, a bright top edge, a shaded foot, soft drop shadows) on a sunk tray; stone studs for blocked squares; the piece under the finger lifts with a deeper shadow and its landing squares dashed. The tray of pieces sits in the controls so the board stays centred. Presentation only.`,
      notes: { easy: "5×5", normal: "6×6", hard: "7×7", expert: "7×8",
        win: "Pieces press in one after another, then a light sweeps the board", loss: "Time: every empty square outlined in red; unused pieces greyed in the tray" },
    },
    pipeline: {
      pick: `<b>Pick:</b> brushed-steel pipes with brass flanges and a glass slot down the middle, so the water is seen moving through the run that's joined (live open ends, as the review asked). The source sits above the board and the drain below, so the run uses the phone's height. Presentation only, except Expert's 7×8 <span class="stamp">new stamp</span>.`,
      notes: { easy: "5×5", normal: "6×6", hard: "7×7 (today's size)", expert: "7×8",
        win: "Water runs the whole route and out of the drain", loss: "The flow stops at the break; it drips and pools under the open end" },
    },
    chroma: {
      pick: `<b>Pick: option B</b>, two new squares, from Normal up (Easy keeps the plain game). <b>Bridge:</b> a raised steel deck with rails on two sides and tunnel mouths on the others: one line rides over, one runs under. <b>One-way:</b> an engraved plate with a double chevron; it lights in the line's colour when a line runs through it the right way. Lines run from the bright dot to the ringed one, so a direction exists. <span class="stamp">new stamp</span>.`,
      notes: { easy: "5×5, no new squares", normal: "6×6: one bridge, two one-ways", hard: "7×7: a bridge, two one-ways", expert: "7×9: two bridges, two one-ways",
        win: "Every line glows in turn", loss: "Time: the ends of the lines not joined pulse" },
    },
    skid: {
      pick: `<b>Pick:</b> a real rink: lit ice with a broad sheen and fine skate scratches, boulders with snow caps, a polished red stone with its reflection, a gold-rimmed hole for the goal, and skate marks for the slides made. Expert drops to 6 columns so its squares are the biggest of the four (50 px on a 375×667 phone) and gets its difficulty from a longer route. <span class="stamp">new stamp</span> (today's 12×12 can't keep 44 px squares).`,
      notes: { easy: "6×6", normal: "6×7", hard: "7×8 (46 px squares)", expert: "6×8: bigger squares (50 px), longer route",
        win: "The final slide into the hole, which flares gold", loss: "The last slide replays, past the line it needed, with its ghosts" },
    },
    heave: {
      pick: `<b>Pick: A + B.</b> A warehouse with height: raised stone walls, plank floor, wooden crates with steel corners, brass target plates. <b>A</b>: Undo costs a move (the button says "+1 move"). <b>B</b>: the moment a crate is pushed into a corner it can never leave, it gets an amber ring and "!" and the words "Stuck for good". <span class="stamp">new stamp</span> for A (the count changes); B is presentation.`,
      notes: { easy: "6×6", normal: "7×7", hard: "7×8", expert: "7×9: the Option B warning on a cornered crate",
        win: "Each crate lifts and settles onto its plate with a gold ring", loss: "Time: the dead crate marked red and crossed" },
    },
    lightbender: {
      pick: `<b>Pick:</b> an anodised optics bench: mirrors as silver plates on brass turntables, crystal targets that stay dark glass until the beam passes through, bombs as today's hazard, the beam a cyan glow round a white core. Presentation only at today's rules, except boards of 7 columns or fewer (today 10×10) <span class="stamp">new stamp</span>.`,
      notes: { easy: "5×5", normal: "6×6", hard: "7×7", expert: "7×8",
        win: "The beam draws out and each crystal lights as it reaches it", loss: "The beam's end sparks, ringed; the crystals it missed ringed dashed" },
    },
    topsy: {
      pick: `<b>Pick:</b> a wooden tray on green felt, drawn in 3D with a real edge, that tips toward a swipe and rolls the balls (each with a turning band, so they roll and slide). <b>Today has no swipe</b>: the stage takes the four-arrow pad and, on a computer, the arrow keys. <b>New:</b> a swipe anywhere on the board tips it that way; the arrow pad stays as the fallback. Presentation and input only.`,
      notes: { easy: "5×5, three balls (two boards today)", normal: "6×6, four balls; the swipe hint", hard: "7×7", expert: "7×8, eight balls",
        win: "The board tips; the balls drop into their cups", loss: "Time: the balls left on the board ringed" },
    },
  };

  const params = new URLSearchParams(location.search);
  const only = document.body.dataset.game || params.get("game");

  function cellFor(id, state) {
    const c = H("div", "cell");
    const label = state === "win" ? `<em>Win</em>` : state === "loss" ? `<em>Loss</em>` : LEVEL_NAME[state];
    c.append(H("div", "lab", label));
    const z = H("div", "zoom");
    z.append(phone(id, state, 375, 667));
    c.append(z);
    c.append(H("div", "note", TEXT[id].notes[state] ?? ""));
    return c;
  }

  function section(id) {
    const g = GAMES[id];
    const sec = H("section", "");
    sec.id = id;
    const rel = document.body.dataset.game ? "" : `<a href="${id}.html" style="font-size:13px">open alone</a>`;
    sec.append(H("h2", "", `${g.name} <small>Pattern</small> ${rel}`));
    sec.append(H("p", "pick", TEXT[id].pick));
    if (g.legend) {
      const lg = H("div", "legend");
      const [bridge, oneway] = g.legend();
      const f1 = H("figure", ""); f1.append(bridge); f1.append(H("figcaption", "", "<b>Bridge</b>One line over the deck (along the rails), one under it (through the tunnel mouths). A square two lines share."));
      const f2 = H("figure", ""); f2.append(oneway); f2.append(H("figcaption", "", "<b>One-way</b>Pass straight through, the way the chevrons point (from the bright dot to the ringed one). Lights in the line's colour when used right."));
      lg.append(f1, f2);
      sec.append(lg);
    }
    const row = H("div", "row");
    for (const st of STATES) row.append(cellFor(id, st));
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
  const ids = only ? [only] : ORDER;
  const nav = H("nav", "");
  if (only) nav.append(H("a", "", `<a href="index.html">← All eight games</a>`).firstChild);
  for (const id of ORDER) { const a = H("a", "", GAMES[id].name); a.href = only ? `${id}.html` : `#${id}`; nav.append(a); }
  root.append(nav);
  for (const id of ids) root.append(section(id));
})();

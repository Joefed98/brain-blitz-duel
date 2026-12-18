// Turntable (rings): 3D brass rings linked like gears. Gallery scene only.
import * as THREE from "three";
import { woodTex, canvasTex, glowSprite, std, phys, gesture, pill, rng } from "../kit.js";

const COLOURS = ["#ff8a2a", "#3d8bff", "#ff3b5c", "#2fd27a", "#ffc93a", "#22d3e6"];
const NAMES = ["Orange", "Blue", "Red", "Green", "Yellow", "Teal"];
const TOP = 106; // goal line + figure slot, in canvas px

const game = {
  id: "rings",
  name: "Turntable",
  family: "pattern",
  familyName: "Pattern",
  kind: "puzzle",
  foot: "#2a1446",
  goal: "Turn the rings until every jewel meets its mark.",
  exposure: 1.0,
  envIntensity: 0.85,
  oneLine:
    "Brass rings linked like gears on a walnut plate. Turning one ring turns its neighbour the other way; a small pinion turns twice as far. Line every coloured jewel up with its mark in as few turns as you can: par counts.",
  round2:
    "Bigger gears on a tighter plate that fills the phone, cloisonné inlays in each ring’s own colour with a bright key segment, and a clear mark on what a turn moves: a dashed halo and a spark on each ring it touches, the rest dimmed.",
  motif:
    '<path fill-rule="evenodd" d="M8.5 2.6l1.3 1.9 2.2-.5.4 2.2 2.2.5-.5 2.2 1.9 1.3-1.9 1.3.5 2.2-2.2.5-.4 2.2-2.2-.5-1.3 1.9-1.3-1.9-2.2.5-.4-2.2-2.2-.5.5-2.2-1.9-1.3 1.9-1.3-.5-2.2 2.2-.5.4-2.2 2.2.5zM8.5 7.6a2.8 2.8 0 1 0 0 5.6a2.8 2.8 0 1 0 0-5.6z"/><path fill-rule="evenodd" d="M17.6 12.2l.9 1.4 1.6-.3.2 1.6 1.6.4-.4 1.6 1.4.9-1.4.9.4 1.6-1.6.4-.2 1.6-1.6-.3-.9 1.4-.9-1.4-1.6.3-.2-1.6-1.6-.4.4-1.6-1.4-.9 1.4-.9-.4-1.6 1.6-.4.2-1.6 1.6.3zM17.6 16a1.8 1.8 0 1 0 0 3.6a1.8 1.8 0 1 0 0-3.6z"/>',
  captions: {
    start:
      "Four rings dealt out of line, the layout turned to fill the plate. Picking a ring marks its reach: dashed halos and sparks on the rings it touches, the others dimmed. The coach shows the controls: tap a ring, then turn it with the arrows below.",
    play1:
      "Mid-turn: the picked ring turns and only the ring it touches (dashed halo, a spark where they mesh) turns the other way; the pinion swings twice as far. The rings that stay still are dimmed.",
    play2:
      "Three turns in: the jewels already on their marks are lit. The last ring that needs a turn is picked, and its reach is marked before the turn.",
    win: "Every jewel on its mark at par: the marks light, a sweep crosses the plate and the edge lights purple. In-world win.",
    loss: "The buzzer with rings still out: the plate dims under a red edge and each stray mark shows red. In-world loss.",
    reveal:
      "Reveal B: score strip on top, the solved plate as the stage, three pills: turns, par and time.",
    easy: "Easy: three big rings in a zigzag, all turning at the same speed, par 3. A hint arrow shows the way the next ring will move.",
    normal:
      "Normal: four rings with one small pinion (×2): it turns twice as far as the rings beside it. Par 4.",
    hard: "Hard: five rings, branched: the centre ring moves three others at once, and two pinions. Par 6.",
    expert:
      "Expert: six rings and a locked ring (padlock) you cannot turn yourself: only its neighbours move it. Par 8.",
  },
  controlsHeight: (f, H) => (H >= 800 ? 96 : 84),
};

// ---- layouts (plate angles: a point at angle a lies at (cos a, 0, -sin a)) ----
const BIG = { R: 1, n: 24, steps: 8, hole: 0.72 };
const PIN = { R: 0.5, n: 12, steps: 4, hole: 0.3 };
const LAYOUTS = {
  // [kind, parent, angle from parent (deg)]
  easy: [
    ["B", -1, 0],
    ["B", 0, -60],
    ["B", 1, -120],
  ],
  normal: [
    ["B", -1, 0],
    ["B", 0, -70],
    ["P", 1, -10],
    ["B", 2, -80],
  ],
  hard: [
    ["B", -1, 0],
    ["B", 0, 110],
    ["P", 0, 10],
    ["B", 0, -110],
    ["P", 3, -40],
  ],
  expert: [
    ["B", -1, 0],
    ["B", 0, -80],
    ["P", 1, 0],
    ["B", 2, -70],
    ["B", 1, -150],
    ["P", 3, -150],
  ],
};
const LOCKED = { expert: 4 };
const MARK_D = 0.32; // a mark sits this far outside its ring's teeth
const LEAN = (26 * Math.PI) / 180; // camera tilt from straight down
const regionFor = (ctx) =>
  ctx.frame === "reveal"
    ? { top: 8, h: ctx.H - (ctx.tall ? 128 : 112) }
    : { top: TOP, h: ctx.H - TOP - 4 };

/** The layout turned to fill a portrait region best (the puzzle is the same at any turn). */
function bestLayout(spec, aspect) {
  let best = null;
  for (let rot = 0; rot < 360; rot += 5) {
    const L = buildLayout(spec, rot);
    const s = Math.min(1 / (L.w + 0.4), aspect / ((L.h + 0.4) * Math.cos(LEAN * 0.9)));
    if (!best || s > best.s + 1e-6) best = { s, L };
  }
  return best.L;
}
// moves that the player makes in the shown run (ring, dir); the deal is these undone, so par = the count.
const RUNS = {
  easy: [
    [1, 1],
    [0, -1],
    [2, 1],
  ],
  normal: [
    [1, 1],
    [3, -1],
    [0, 1],
    [2, 1],
  ],
  hard: [
    [0, 1],
    [4, -1],
    [1, 1],
    [3, 1],
    [2, -1],
    [0, 1],
  ],
  expert: [
    [1, 1],
    [3, -1],
    [5, 1],
    [0, -1],
    [2, 1],
    [1, -1],
    [3, 1],
    [0, 1],
  ],
};

function buildLayout(spec, rot = 0) {
  const rings = [];
  spec.forEach(([k, parent, deg], i) => {
    const g = k === "B" ? BIG : PIN;
    let x = 0;
    let z = 0;
    if (parent >= 0) {
      const p = rings[parent];
      const d = p.g.R + g.R;
      const a = ((deg + rot) * Math.PI) / 180;
      x = p.x + Math.cos(a) * d;
      z = p.z - Math.sin(a) * d;
    }
    rings.push({ i, g, x, z, parent, angFromParent: (deg * Math.PI) / 180 });
  });
  // overlap guard (gallery sanity)
  for (let a = 0; a < rings.length; a++)
    for (let b = a + 1; b < rings.length; b++) {
      const A = rings[a];
      const B = rings[b];
      if (A.parent === b || B.parent === a) continue;
      const d = Math.hypot(A.x - B.x, A.z - B.z);
      if (d < A.g.R + B.g.R + 0.25) console.warn(`rings ${a} and ${b} overlap: ${d.toFixed(2)}`);
    }
  // neighbours + depth parity from each ring (tree)
  for (const r of rings) r.nb = [];
  for (const r of rings)
    if (r.parent >= 0) {
      r.nb.push(r.parent);
      rings[r.parent].nb.push(r.i);
    }
  // target marks: the free direction furthest from every neighbour
  for (const r of rings) {
    const dirs = r.nb.map((j) => Math.atan2(-(rings[j].z - r.z), rings[j].x - r.x));
    let best = 0;
    let bestD = -1;
    for (let k = 0; k < 8; k++) {
      const a = (k * Math.PI) / 4 + Math.PI / 8;
      let m = 9;
      for (const d of dirs) {
        let dd = Math.abs(((a - d + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
        m = Math.min(m, dd);
      }
      // prefer marks that face out of the cluster and down the screen slightly
      const score = m + 0.05 * Math.sin(-a);
      if (score > bestD) {
        bestD = score;
        best = a;
      }
    }
    r.target = best;
  }
  // centre on the gears and their marks
  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  const grow = (x, z, e) => {
    minX = Math.min(minX, x - e);
    maxX = Math.max(maxX, x + e);
    minZ = Math.min(minZ, z - e);
    maxZ = Math.max(maxZ, z + e);
  };
  for (const r of rings) {
    grow(r.x, r.z, r.g.R + 0.08);
    const md = r.g.R + MARK_D;
    grow(r.x + Math.cos(r.target) * md, r.z - Math.sin(r.target) * md, 0.24);
  }
  const cx = (minX + maxX) / 2;
  const cz = (minZ + maxZ) / 2;
  for (const r of rings) {
    r.x -= cx;
    r.z -= cz;
  }
  return { rings, w: maxX - minX, h: maxZ - minZ };
}

/** The turned ring moves one of its steps; each ring it meshes with moves one of its own steps the other way. */
function applyMove(rings, pos, ring, dir) {
  pos[ring] += dir;
  for (const j of rings[ring].nb) pos[j] -= dir;
}

function gearShape(g) {
  const s = new THREE.Shape();
  const n = g.n;
  const ro = g.R + 0.07;
  const rr = g.R - 0.07;
  const p = (Math.PI * 2) / n;
  for (let k = 0; k < n; k++) {
    const a = k * p;
    const pts = [
      [rr, a - p * 0.5],
      [rr, a - p * 0.3],
      [ro, a - p * 0.16],
      [ro, a + p * 0.16],
      [rr, a + p * 0.3],
    ];
    pts.forEach(([r, aa], m) => {
      const x = Math.cos(aa) * r;
      const y = Math.sin(aa) * r;
      if (k === 0 && m === 0) s.moveTo(x, y);
      else s.lineTo(x, y);
    });
  }
  s.closePath();
  const hole = new THREE.Path();
  hole.absarc(0, 0, g.hole, 0, Math.PI * 2, true);
  s.holes.push(hole);
  return s;
}

function shade(hex, k) {
  const c = new THREE.Color(hex);
  return `#${c.multiplyScalar(k).getHexString()}`;
}

function faceTex(colour, steps, seed) {
  // cloisonné enamel: every segment in the ring's own colour, deep and lighter in turn; the key segment
  // (along +x, the one that must meet the mark) in full bright colour with a white rim; guilloché rings, brass wires
  return canvasTex(512, 512, (c, w) => {
    const cx = w / 2;
    const seg = (Math.PI * 2) / steps;
    const r = rng(seed + 11);
    for (let k = 0; k < steps; k++) {
      const a0 = -seg / 2 + k * seg;
      c.beginPath();
      c.moveTo(cx, cx);
      c.arc(cx, cx, cx, -a0, -(a0 + seg), true);
      c.closePath();
      const gr = c.createRadialGradient(cx, cx, 20, cx, cx, cx);
      if (k === 0) {
        gr.addColorStop(0, shade(colour, 1.25));
        gr.addColorStop(0.6, colour);
        gr.addColorStop(1, shade(colour, 0.8));
      } else {
        const base = k % 2 ? 0.3 : 0.42;
        gr.addColorStop(0, shade(colour, base + 0.12));
        gr.addColorStop(1, shade(colour, base - 0.08));
      }
      c.fillStyle = gr;
      c.fill();
    }
    // guilloché: fine engraved rings and a wavy rosette over the dark segments
    c.save();
    c.beginPath();
    c.moveTo(cx, cx);
    c.arc(cx, cx, cx, seg / 2, Math.PI * 2 - seg / 2);
    c.closePath();
    c.clip();
    for (let k = 0; k < 26; k++) {
      c.strokeStyle = `rgba(255,255,255,${0.05 + r() * 0.05})`;
      c.lineWidth = 1.2;
      c.beginPath();
      for (let m = 0; m <= 180; m++) {
        const a = (m / 180) * Math.PI * 2;
        const rr = 40 + k * 8.6 + Math.sin(a * 24 + k * 0.6) * 3;
        const x = cx + Math.cos(a) * rr;
        const y = cx + Math.sin(a) * rr;
        m === 0 ? c.moveTo(x, y) : c.lineTo(x, y);
      }
      c.stroke();
    }
    c.restore();
    // the key segment: white rim and a chevron pointing out to the mark
    const k0 = -seg / 2;
    c.strokeStyle = "rgba(255,255,255,0.95)";
    c.lineWidth = 10;
    c.beginPath();
    c.arc(cx, cx, cx - 14, -k0 - 0.02, -(k0 + seg) + 0.02, true);
    c.stroke();
    c.fillStyle = "rgba(255,255,255,0.92)";
    c.beginPath();
    c.moveTo(cx + cx * 0.58, cx - cx * 0.11);
    c.lineTo(cx + cx * 0.8, cx);
    c.lineTo(cx + cx * 0.58, cx + cx * 0.11);
    c.lineTo(cx + cx * 0.64, cx);
    c.closePath();
    c.fill();
    // brass cloisonné wires
    c.strokeStyle = "#e2b558";
    c.lineWidth = 8;
    for (let k = 0; k < steps; k++) {
      const a = -seg / 2 + k * seg;
      c.beginPath();
      c.moveTo(cx, cx);
      c.lineTo(cx + Math.cos(a) * cx, cx - Math.sin(a) * cx);
      c.stroke();
    }
    c.lineWidth = 6;
    c.beginPath();
    c.arc(cx, cx, cx * 0.3, 0, Math.PI * 2);
    c.stroke();
  });
}

async function setup(ctx) {
  const { scene } = ctx;
  scene.background = null;
  const hemi = new THREE.HemisphereLight("#e8e2ff", "#2a1a10", 0.55);
  scene.add(hemi);
  const key = new THREE.DirectionalLight("#fff1dc", 2.6);
  key.position.set(-4, 9, 3);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.left = -6;
  key.shadow.camera.right = 6;
  key.shadow.camera.top = 6;
  key.shadow.camera.bottom = -6;
  key.shadow.bias = -0.0006;
  key.shadow.radius = 4;
  scene.add(key);
  const rim = new THREE.DirectionalLight("#c9a6ff", 0.8);
  rim.position.set(5, 3, -6);
  scene.add(rim);

  const root = new THREE.Group();
  scene.add(root);
  const brassM = new THREE.MeshStandardMaterial({
    color: "#d9a94e",
    roughness: 0.26,
    metalness: 1,
  });
  const brassDark = new THREE.MeshStandardMaterial({
    color: "#a77a2c",
    roughness: 0.35,
    metalness: 1,
  });
  const walnut = woodTex("#5e321a", "#1c0b03", 5, 1024, 1024);
  const sets = {};
  const region = regionFor(ctx);
  for (const lv of ["easy", "normal", "hard", "expert"]) {
    const L = bestLayout(LAYOUTS[lv], region.h / ctx.W);
    const grp = new THREE.Group();
    grp.visible = false;
    root.add(grp);
    // the plate: walnut slab in a brass bezel
    // a tight plate, grown in its short direction so it fills the phone between figure and controls
    let pw = L.w + 0.55;
    let ph = L.h + 0.55;
    const want = region.h / ctx.W / Math.cos(LEAN * 0.9);
    if (ph / pw < want) ph = pw * want;
    else pw = ph / want;
    ({ pw, ph } = solvePlate(ctx, L.w + 0.55, L.h + 0.55, pw, ph, region));
    const shape = new THREE.Shape();
    const rr = 0.45;
    shape.moveTo(-pw / 2 + rr, -ph / 2);
    shape.lineTo(pw / 2 - rr, -ph / 2);
    shape.quadraticCurveTo(pw / 2, -ph / 2, pw / 2, -ph / 2 + rr);
    shape.lineTo(pw / 2, ph / 2 - rr);
    shape.quadraticCurveTo(pw / 2, ph / 2, pw / 2 - rr, ph / 2);
    shape.lineTo(-pw / 2 + rr, ph / 2);
    shape.quadraticCurveTo(-pw / 2, ph / 2, -pw / 2, ph / 2 - rr);
    shape.lineTo(-pw / 2, -ph / 2 + rr);
    shape.quadraticCurveTo(-pw / 2, -ph / 2, -pw / 2 + rr, -ph / 2);
    const bezel = new THREE.Mesh(
      new THREE.ExtrudeGeometry(shape, {
        depth: 0.32,
        bevelEnabled: true,
        bevelSize: 0.06,
        bevelThickness: 0.06,
        bevelSegments: 3,
      }),
      brassDark,
    );
    bezel.rotation.x = -Math.PI / 2;
    bezel.position.y = -0.42;
    bezel.castShadow = true;
    grp.add(bezel);
    const inner = shape.clone ? shape : shape;
    const slabShape = new THREE.Shape(
      inner
        .getPoints(8)
        .map((p) => new THREE.Vector2(p.x * ((pw - 0.24) / pw), p.y * ((ph - 0.24) / ph))),
    );
    const wtex = walnut.clone();
    wtex.needsUpdate = true;
    wtex.wrapS = wtex.wrapT = THREE.RepeatWrapping;
    wtex.repeat.set(0.32, 0.32);
    const slab = new THREE.Mesh(
      new THREE.ExtrudeGeometry(slabShape, { depth: 0.08, bevelEnabled: false }),
      phys("#ffffff", {
        map: wtex,
        roughness: 0.45,
        clearcoat: 0.6,
        clearcoatRoughness: 0.25,
        envMapIntensity: 0.35,
      }),
    );
    slab.rotation.x = -Math.PI / 2;
    slab.position.y = -0.04;
    slab.receiveShadow = true;
    grp.add(slab);
    // brass stringing inlaid round the plate's edge
    const inset = (k) =>
      shape
        .getPoints(12)
        .map((p) => new THREE.Vector2(p.x * ((pw - k) / pw), p.y * ((ph - k) / ph)));
    const string = new THREE.Shape(inset(0.42));
    string.holes.push(new THREE.Path(inset(0.5).reverse()));
    const stringing = new THREE.Mesh(
      new THREE.ExtrudeGeometry(string, { depth: 0.012, bevelEnabled: false }),
      brassM,
    );
    stringing.rotation.x = -Math.PI / 2;
    stringing.position.y = 0.045;
    grp.add(stringing);

    // rings
    const items = [];
    // mesh phases: a child's gap meets its parent's tooth at the contact point
    for (const r of L.rings) {
      if (r.parent < 0) r.phase = 0;
      else {
        const p = L.rings[r.parent];
        const th = Math.atan2(-(r.z - p.z), r.x - p.x);
        const pp = (Math.PI * 2) / p.g.n;
        const near = p.phase + Math.round((th - p.phase) / pp) * pp;
        const d = th - near;
        const pc = (Math.PI * 2) / r.g.n;
        r.phase = th + Math.PI + (d * p.g.R) / r.g.R - pc * 0.5;
      }
    }
    for (const r of L.rings) {
      const g = r.g;
      const holder = new THREE.Group();
      holder.position.set(r.x, 0, r.z);
      grp.add(holder);
      const spin = new THREE.Group();
      holder.add(spin);
      const gear = new THREE.Mesh(
        new THREE.ExtrudeGeometry(gearShape(g), {
          depth: 0.16,
          bevelEnabled: true,
          bevelSize: 0.018,
          bevelThickness: 0.018,
          bevelSegments: 2,
          curveSegments: 6,
        }),
        brassM,
      );
      gear.rotation.x = -Math.PI / 2;
      gear.castShadow = true;
      gear.receiveShadow = true;
      const gearRot = new THREE.Group();
      gearRot.add(gear);
      spin.add(gearRot);
      // the enamel face, sunk inside the ring
      const face = new THREE.Mesh(
        new THREE.CircleGeometry(g.hole, 64),
        phys("#ffffff", {
          map: faceTex(COLOURS[r.i], g.steps, r.i),
          roughness: 0.3,
          clearcoat: 1,
          clearcoatRoughness: 0.08,
          envMapIntensity: 0.55,
        }),
      );
      face.rotation.x = -Math.PI / 2;
      face.position.y = 0.06;
      face.receiveShadow = true;
      spin.add(face);
      // hub
      const hub = new THREE.Mesh(
        new THREE.CylinderGeometry(g.R * 0.16, g.R * 0.19, 0.16, 32),
        brassM,
      );
      hub.position.y = 0.14;
      hub.castShadow = true;
      spin.add(hub);
      const screw = new THREE.Mesh(new THREE.BoxGeometry(g.R * 0.22, 0.02, 0.03), brassDark);
      screw.position.y = 0.225;
      spin.add(screw);
      // jewel at the inlay's rim
      const jewel = new THREE.Mesh(
        new THREE.SphereGeometry(g.R * 0.11, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2),
        phys(COLOURS[r.i], {
          roughness: 0.04,
          clearcoat: 1,
          emissive: COLOURS[r.i],
          emissiveIntensity: 0.35,
          metalness: 0.1,
        }),
      );
      jewel.position.set(g.hole * 0.78, 0.07, 0);
      jewel.castShadow = true;
      spin.add(jewel);
      // the mark on the plate
      const mark = new THREE.Group();
      const ma = r.target;
      const md = g.R + MARK_D;
      mark.position.set(r.x + Math.cos(ma) * md, 0.04, r.z - Math.sin(ma) * md);
      mark.rotation.y = ma;
      const tri = new THREE.Shape();
      tri.moveTo(-0.2, 0);
      tri.lineTo(0.16, 0.19);
      tri.lineTo(0.16, -0.19);
      tri.closePath();
      const markBase = new THREE.Mesh(
        new THREE.ExtrudeGeometry(tri, {
          depth: 0.05,
          bevelEnabled: true,
          bevelSize: 0.03,
          bevelThickness: 0.02,
        }),
        brassM,
      );
      markBase.rotation.x = -Math.PI / 2;
      markBase.castShadow = true;
      mark.add(markBase);
      const markGem = new THREE.Mesh(
        new THREE.CylinderGeometry(0.085, 0.095, 0.06, 24),
        std(COLOURS[r.i], 0.3, 0, { emissive: COLOURS[r.i], emissiveIntensity: 0.2 }),
      );
      markGem.position.set(0.04, 0.08, 0);
      mark.add(markGem);
      const markGlow = glowSprite(COLOURS[r.i], 0.9, 0.9);
      markGlow.position.set(0, 0.2, 0);
      markGlow.visible = false;
      mark.add(markGlow);
      grp.add(mark);
      // pick halo
      const halo = new THREE.Mesh(
        new THREE.RingGeometry(g.R + 0.1, g.R + 0.3, 96),
        new THREE.MeshBasicMaterial({
          color: "#c58cff",
          transparent: true,
          opacity: 0.85,
          toneMapped: false,
          depthWrite: false,
        }),
      );
      halo.rotation.x = -Math.PI / 2;
      halo.position.y = 0.06;
      halo.visible = false;
      holder.add(halo);
      // dashed lilac halo: "this ring moves too" (it touches the picked one)
      const moves = new THREE.Group();
      const dashM = new THREE.MeshBasicMaterial({
        color: "#e9d4ff",
        transparent: true,
        opacity: 0.95,
        toneMapped: false,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const nd = r.g === BIG ? 18 : 10;
      for (let k = 0; k < nd; k++) {
        const d = new THREE.Mesh(
          new THREE.RingGeometry(
            g.R + 0.12,
            g.R + 0.22,
            8,
            1,
            (k / nd) * Math.PI * 2,
            (Math.PI * 2) / nd / 1.8,
          ),
          dashM,
        );
        d.rotation.x = -Math.PI / 2;
        moves.add(d);
      }
      moves.position.y = 0.07;
      moves.visible = false;
      holder.add(moves);
      // "still": a dim veil over a ring the turn does not reach
      const veil = new THREE.Mesh(
        new THREE.CircleGeometry(g.R + 0.1, 48),
        new THREE.MeshBasicMaterial({
          color: "#05060c",
          transparent: true,
          opacity: 0.4,
          depthWrite: false,
        }),
      );
      veil.rotation.x = -Math.PI / 2;
      veil.position.y = 0.34;
      veil.visible = false;
      holder.add(veil);
      // padlock for a locked ring
      const lock = new THREE.Group();
      lock.visible = false;
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(0.26, 0.2, 0.12),
        new THREE.MeshStandardMaterial({ color: "#8f99b8", metalness: 1, roughness: 0.3 }),
      );
      body.position.y = 0.36;
      const shackle = new THREE.Mesh(
        new THREE.TorusGeometry(0.08, 0.025, 8, 24, Math.PI),
        body.material,
      );
      shackle.position.y = 0.46;
      lock.add(body, shackle);
      holder.add(lock);
      // turn arrow (arc with a head), shown while a ring moves
      const arrow = new THREE.Group();
      arrow.visible = false;
      holder.add(arrow);
      items.push({
        r,
        holder,
        spin,
        gearRot,
        gear,
        face,
        jewel,
        mark,
        markGem,
        markGlow,
        halo,
        lock,
        arrow,
        moves,
        veil,
      });
    }
    // a spark where each pair of rings meshes: lit on the pairs a turn drives
    const sparks = {};
    for (const r of L.rings)
      if (r.parent >= 0) {
        const p = L.rings[r.parent];
        const t = p.g.R / (p.g.R + r.g.R);
        const sp = glowSprite("#ffffff", 0.95, 1);
        sp.position.set(p.x + (r.x - p.x) * t, 0.3, p.z + (r.z - p.z) * t);
        sp.visible = false;
        grp.add(sp);
        sparks[`${Math.min(r.i, r.parent)}-${Math.max(r.i, r.parent)}`] = sp;
      }
    sets[lv] = { L, grp, items, pw, ph, sparks };
  }
  return { sets, key, root };
}

function arrowGeo(R, dir, frac = 0.38) {
  // an arc above the ring at radius R, dir +1 = clockwise seen from above
  const pts = [];
  const a0 = Math.PI * 0.75;
  for (let k = 0; k <= 24; k++) {
    const a = a0 - dir * frac * Math.PI * (k / 24);
    pts.push(new THREE.Vector3(Math.cos(a) * R, 0.32, -Math.sin(a) * R));
  }
  const tube = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.04, 8, false);
  const end = pts[pts.length - 1];
  const prev = pts[pts.length - 2];
  return { tube, end, dirv: end.clone().sub(prev).normalize() };
}

function setArrow(item, dir, colour = "#ffffff") {
  item.arrow.clear();
  item.arrow.visible = true;
  const R = item.r.g.R * 0.6;
  const { tube, end, dirv } = arrowGeo(R, dir);
  const m = new THREE.MeshBasicMaterial({ color: colour, toneMapped: false });
  item.arrow.add(new THREE.Mesh(tube, m));
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.24, 16), m);
  cone.position.copy(end);
  cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dirv);
  item.arrow.add(cone);
}

/** Positions after the first k moves of a level's run (fractional last move for in-between frames). */
function stateAt(set, run, k) {
  const n = set.L.rings.length;
  const pos = new Array(n).fill(0);
  // the deal: the run undone
  for (let m = run.length - 1; m >= 0; m--) applyMove(set.L.rings, pos, run[m][0], -run[m][1]);
  const whole = Math.floor(k);
  for (let m = 0; m < whole && m < run.length; m++)
    applyMove(set.L.rings, pos, run[m][0], run[m][1]);
  const frac = k - whole;
  const moving = new Array(n).fill(0);
  if (frac > 0 && whole < run.length) {
    const tmp = new Array(n).fill(0);
    applyMove(set.L.rings, tmp, run[whole][0], run[whole][1]);
    for (let j = 0; j < n; j++) moving[j] = tmp[j];
  }
  return { pos, frac, moving };
}

function applyState(set, st, ease = (x) => x) {
  const f = ease(st.frac);
  set.items.forEach((it, j) => {
    const g = it.r.g;
    const stepA = (Math.PI * 2) / g.steps;
    const p = st.pos[j] + st.moving[j] * f;
    // pos 0 = the inlay points at its mark; + = clockwise seen from above (negative plate angle)
    it.spin.rotation.y = it.r.target - p * stepA;
    it.gearRot.rotation.y = it.r.phase - it.r.target;
    const lined = Math.abs(((st.pos[j] % g.steps) + g.steps) % g.steps) === 0 && st.moving[j] === 0;
    it.markGlow.visible = lined;
    it.markGem.material.emissiveIntensity = lined ? 1.6 : 0.15;
    it.lined = lined;
  });
}

/** Grow the plate in one direction until, seen through the real camera, it fills the region edge to edge. */
function solvePlate(ctx, pw0, ph0, pw, ph, region) {
  const target = (region.h - 4) / (ctx.W - 10);
  for (let it = 0; it < 10; it++) {
    const bb = fit(ctx, { pw, ph }, region);
    const k = (bb.y1 - bb.y0) / (bb.x1 - bb.x0) / target;
    if (Math.abs(k - 1) < 0.003) break;
    if (k < 1) ph /= k;
    else if (ph > ph0) ph = Math.max(ph0, ph / k);
    else pw = Math.max(pw0, pw * k);
  }
  return { pw, ph };
}

function fit(ctx, set, region) {
  // region: canvas px rect the plate must fill, centred
  const { camera, W } = ctx;
  camera.fov = 32;
  camera.aspect = W / ctx.H;
  camera.clearViewOffset();
  const corners = [];
  for (const sx of [-1, 1])
    for (const sz of [-1, 1])
      for (const y of [-0.45, 0.4])
        corners.push(new THREE.Vector3((sx * (set.pw + 0.12)) / 2, y, (sz * (set.ph + 0.12)) / 2));
  const place = (d) => {
    camera.position.set(0, Math.cos(LEAN) * d, Math.sin(LEAN) * d);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    let x0 = Infinity;
    let x1 = -Infinity;
    let y0 = Infinity;
    let y1 = -Infinity;
    for (const c of corners) {
      const p = ctx.project(c);
      x0 = Math.min(x0, p.x);
      x1 = Math.max(x1, p.x);
      y0 = Math.min(y0, p.y);
      y1 = Math.max(y1, p.y);
    }
    return { x0, x1, y0, y1 };
  };
  let lo = 2;
  let hi = 200;
  for (let it = 0; it < 44; it++) {
    const d = (lo + hi) / 2;
    const bb = place(d);
    if (bb.x1 - bb.x0 > W - 10 || bb.y1 - bb.y0 > region.h - 4) lo = d;
    else hi = d;
  }
  const bb = place(hi);
  camera.setViewOffset(W, ctx.H, 0, (bb.y0 + bb.y1) / 2 - (region.top + region.h / 2), W, ctx.H);
  camera.updateProjectionMatrix();
  return bb;
}

function ctrls(picked, opts = {}) {
  const dis = opts.done ? ' style="opacity:0.45"' : "";
  return `<div style="display:flex;flex-direction:column;align-items:center;gap:6px;width:100%">
    <div style="display:flex;gap:8px;justify-content:center;width:100%">
      <div class="btn" data-control${dis}>Undo</div>
      <div class="btn big ${opts.left ? "on" : ""}" data-control style="min-width:92px${opts.done ? ";opacity:0.45" : ""}"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M9 5H4v5"/><path d="M4.5 9.5A8 8 0 1 1 6 17"/></svg>Left</div>
      <div class="btn big ${opts.right ? "on" : ""}" data-control style="min-width:92px${opts.done ? ";opacity:0.45" : ""}">Right<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M15 5h5v5"/><path d="M19.5 9.5A8 8 0 1 0 18 17"/></svg></div>
      <div class="btn" data-control${dis}>Reset</div>
    </div>
    <div class="hint">${picked ? `Picked: <b>${picked}</b>` : "Tap a ring to pick it"}</div></div>`;
}

function figure(moves, par, lined, total) {
  return `<div class="v">${moves}<small> / par ${par}</small></div><div class="l"><b>Turns</b>${lined} of ${total} jewels on their marks</div>`;
}

async function pose(ctx, w, frame, t) {
  const lvFrame = ["easy", "normal", "hard", "expert"].includes(frame);
  const lv = lvFrame ? frame : "normal";
  for (const k of Object.keys(w.sets)) w.sets[k].grp.visible = k === lv;
  const set = w.sets[lv];
  const run = RUNS[lv];
  const par = run.length;
  const total = set.items.length;
  const reveal = frame === "reveal";
  const region = regionFor(ctx);
  fit(ctx, set, region);
  ctx.renderer.toneMappingExposure = game.exposure;
  set.items.forEach((it) => {
    it.halo.visible = false;
    it.arrow.visible = false;
    it.lock.visible = LOCKED[lv] === it.r.i;
    it.moves.visible = false;
    it.veil.visible = false;
    it.markGem.material.color.set(COLOURS[it.r.i]);
  });
  for (const sp of Object.values(set.sparks)) sp.visible = false;
  const ease = (x) => x * x * (3 - 2 * x);
  const out = {
    header: {
      score: `<span style="font-size:13px;font-weight:600;font-stretch:100%;color:var(--jz-text-2)">Best</span> 172`,
      frac: 0.8,
    },
  };
  const tagAt = (v, html, dx = 0, dy = 0, cls = "") => {
    const p = ctx.project(v);
    return `<div class="tag3d" style="left:${p.x + dx}px;top:${p.y + dy}px">${pill(html, cls)}</div>`;
  };
  const ringTop = (it, dz = 0) => new THREE.Vector3(it.r.x, 0.3, it.r.z + dz);
  const pinTags = () =>
    set.items
      .filter((it) => it.r.g === PIN)
      .map((it) => tagAt(ringTop(it), `<b style="color:#d7b4ff">×2</b>`, 0, -24))
      .join("");
  // mark which rings a turn of ring i moves: its own halo, a dashed halo on each ring it touches, a spark where
  // they mesh, and a dim veil over the rings that stay still
  const markReach = (i) => {
    const nb = set.L.rings[i].nb;
    set.items[i].halo.visible = true;
    set.items.forEach((it, j) => {
      if (nb.includes(j)) it.moves.visible = true;
      else if (j !== i) it.veil.visible = true;
    });
    for (const j of nb) set.sparks[`${Math.min(i, j)}-${Math.max(i, j)}`].visible = true;
  };
  const linedCount = () => set.items.filter((it) => it.lined).length;
  const name = (i) => NAMES[i];
  const showMoveArrows = (st) => {
    set.items.forEach((it, j) => {
      if (st.moving[j])
        setArrow(
          it,
          st.moving[j] > 0 ? 1 : -1,
          st.moving[j] === run[Math.floor(st.k)]?.[1] && j === run[Math.floor(st.k)]?.[0]
            ? "#ffffff"
            : "#d7b4ff",
        );
    });
  };

  if (frame === "start") {
    const st = stateAt(set, run, 0);
    applyState(set, st);
    const it = set.items[1];
    markReach(1);
    const p = ctx.project(ringTop(it));
    out.world =
      gesture(
        [
          [p.x, p.y],
          [p.x, p.y],
        ],
        { hold: true },
      ) +
      `<div class="coach" style="left:50%;transform:translateX(-50%);bottom:12px;width:${Math.min(300, ctx.W - 40)}px">Tap a ring, then turn it<small>Only the rings it touches (dashed) turn, the other way. A small pinion turns twice as far.</small></div>` +
      pinTags();
    out.figure = figure(0, par, linedCount(), total);
    out.controls = ctrls(null);
    out.header.frac = 1;
  } else if (frame === "play1" || lvFrame) {
    const k = lvFrame ? (lv === "easy" ? 1.5 : lv === "normal" ? 1.5 : 2.5) : 1.5;
    const st = stateAt(set, run, k);
    st.k = k;
    applyState(set, st, () => 0.55);
    const mv = run[Math.floor(k)];
    markReach(mv[0]);
    showMoveArrows(st);
    let extra = pinTags();
    if (LOCKED[lv] !== undefined) extra += tagAt(ringTop(set.items[LOCKED[lv]], 0.55), "Locked");
    if (lv === "easy")
      extra += tagAt(ringTop(set.items[mv[0]], 0.7), `Next: ${mv[1] > 0 ? "right" : "left"}`);
    out.world = extra;
    out.figure = figure(Math.floor(k) + 1, par, linedCount(), total);
    out.controls = ctrls(name(mv[0]), { right: mv[1] > 0, left: mv[1] < 0 });
    out.header.frac = lvFrame ? 0.75 : 0.82;
  } else if (frame === "play2") {
    const st = stateAt(set, run, 3);
    applyState(set, st);
    markReach(run[3][0]);
    out.world =
      pinTags() + tagAt(ringTop(set.items[run[3][0]], 0.62), `${name(run[3][0])}: one more`);
    out.figure = figure(3, par, linedCount(), total);
    out.controls = ctrls(name(run[3][0]));
    out.header.frac = 0.58;
  } else if (frame === "win") {
    const st = stateAt(set, run, run.length);
    applyState(set, st);
    ctx.renderer.toneMappingExposure = 1.12;
    out.edge = "win";
    out.world =
      `<div style="position:absolute;inset:${TOP}px 0 0 0;overflow:hidden;z-index:3"><div style="position:absolute;top:-20%;bottom:-20%;left:38%;width:70px;transform:rotate(20deg);background:linear-gradient(90deg,rgba(255,255,255,0),rgba(230,205,255,0.28),rgba(255,255,255,0))"></div></div>` +
      `<div class="finish win" style="bottom:14px"><div class="big">Lined up!</div><div class="small">4 turns, at par, 34 s</div></div>`;
    out.figure = figure(par, par, total, total);
    out.controls = ctrls(null, { done: true });
    out.header.frac = 0.43;
  } else if (frame === "loss") {
    const st = stateAt(set, run, 3);
    applyState(set, st);
    ctx.renderer.toneMappingExposure = 0.55;
    const offs = set.items.filter((it) => !it.lined);
    offs.forEach((it) => it.markGem.material.color.set("#ff3b5c"));
    const off = offs[0];
    out.edge = "loss";
    out.world =
      (off ? tagAt(ringTop(off, 0.62), `<span class="rd">✕</span> one step out`) : "") +
      `<div class="finish loss" style="bottom:14px"><div class="big">Out of time</div><div class="small">${linedCount()} of ${total} jewels on their marks</div></div>`;
    out.figure = figure(5, par, linedCount(), total);
    out.controls = ctrls(null, { done: true });
    out.header = { ...out.header, frac: 0, seconds: 0 };
  } else if (frame === "reveal") {
    const st = stateAt(set, run, run.length);
    applyState(set, st);
    out.world = `<div class="hud" style="left:12px;bottom:${ctx.tall ? 84 : 70}px">${pill("<b>4</b> turns")}${pill("Par <b>4</b>")}${pill("<b>34</b> s")}</div>`;
    out.reveal = {
      score: 188,
      line: "At par, 34 s",
      outcome: "Supercharged",
      sub: "Practice, Normal",
    };
  } else if (frame === "clip") {
    // taps and turns on the clock; four turns solve it, then the finish
    const beats = [
      [0.2, 1.3],
      [1.7, 2.8],
      [3.2, 4.3],
      [4.7, 5.8],
    ];
    let k = 0;
    let picked = null;
    let tap = null;
    beats.forEach(([a, b], m) => {
      if (t >= b) k = m + 1;
      else if (t >= a + 0.45) k = m + Math.min(1, (t - a - 0.45) / (b - a - 0.45));
      if (t >= a && t < b + 0.2) picked = m;
      if (t >= a && t < a + 0.45) tap = m;
    });
    const st = stateAt(set, run, k);
    st.k = k;
    applyState(set, st, ease);
    let html = pinTags();
    if (picked !== null && k < run.length) {
      const it = set.items[run[picked][0]];
      markReach(run[picked][0]);
      if (st.frac > 0) showMoveArrows(st);
    }
    if (tap !== null) {
      const p = ctx.project(ringTop(set.items[run[tap][0]]));
      html += gesture(
        [
          [p.x, p.y],
          [p.x, p.y],
        ],
        { hold: true },
      );
    }
    const done = t >= 5.8;
    if (done) {
      out.edge = "win";
      const sw = Math.min(1, (t - 5.9) / 1.0);
      if (t > 5.9)
        html += `<div style="position:absolute;inset:${TOP}px 0 0 0;overflow:hidden;z-index:3"><div style="position:absolute;top:-20%;bottom:-20%;left:${-30 + sw * 130}%;width:70px;transform:rotate(20deg);background:linear-gradient(90deg,rgba(255,255,255,0),rgba(230,205,255,0.3),rgba(255,255,255,0))"></div></div>`;
      if (t > 6.3)
        html += `<div class="finish win" style="bottom:14px"><div class="big">Lined up!</div><div class="small">4 turns, at par</div></div>`;
      ctx.renderer.toneMappingExposure = 1.12;
    }
    const mv = picked !== null ? run[picked] : null;
    const turning = st.frac > 0 && mv;
    out.world = html;
    out.figure = figure(Math.min(run.length, Math.ceil(k)), par, linedCount(), total);
    out.controls = ctrls(mv && !done ? name(mv[0]) : null, {
      right: turning && mv[1] > 0,
      left: turning && mv[1] < 0,
      done,
    });
    out.header.frac = 0.9 - t * 0.02;
  }
  if (lvFrame) out.header.sub = `Practice, ${ctx.level}`;
  return out;
}

game.setup = setup;
game.pose = pose;
export default game;

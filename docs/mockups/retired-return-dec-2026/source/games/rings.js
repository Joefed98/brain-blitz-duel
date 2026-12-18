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
  motif:
    '<path fill-rule="evenodd" d="M8.5 2.6l1.3 1.9 2.2-.5.4 2.2 2.2.5-.5 2.2 1.9 1.3-1.9 1.3.5 2.2-2.2.5-.4 2.2-2.2-.5-1.3 1.9-1.3-1.9-2.2.5-.4-2.2-2.2-.5.5-2.2-1.9-1.3 1.9-1.3-.5-2.2 2.2-.5.4-2.2 2.2.5zM8.5 7.6a2.8 2.8 0 1 0 0 5.6a2.8 2.8 0 1 0 0-5.6z"/><path fill-rule="evenodd" d="M17.6 12.2l.9 1.4 1.6-.3.2 1.6 1.6.4-.4 1.6 1.4.9-1.4.9.4 1.6-1.6.4-.2 1.6-1.6-.3-.9 1.4-.9-1.4-1.6.3-.2-1.6-1.6-.4.4-1.6-1.4-.9 1.4-.9-.4-1.6 1.6-.4.2-1.6 1.6.3zM17.6 16a1.8 1.8 0 1 0 0 3.6a1.8 1.8 0 1 0 0-3.6z"/>',
  captions: {
    start:
      "Four rings dealt out of line. The coach shows the controls: tap a ring to pick it, then turn it with the arrows below.",
    play1:
      "Mid-turn: the picked ring turns, and only the rings it touches turn the other way; the small pinion swings twice as far. Arrows show each moving ring's way.",
    play2:
      "Three turns in: the jewels already on their marks are lit. The last ring that needs a turn is picked.",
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

function buildLayout(spec) {
  const rings = [];
  spec.forEach(([k, parent, deg], i) => {
    const g = k === "B" ? BIG : PIN;
    let x = 0;
    let z = 0;
    if (parent >= 0) {
      const p = rings[parent];
      const d = p.g.R + g.R;
      const a = (deg * Math.PI) / 180;
      x = p.x + Math.cos(a) * d;
      z = p.z - Math.sin(a) * d;
    }
    rings.push({ i, g, x, z, parent, angFromParent: (deg * Math.PI) / 180 });
  });
  // centre
  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  for (const r of rings) {
    minX = Math.min(minX, r.x - r.g.R);
    maxX = Math.max(maxX, r.x + r.g.R);
    minZ = Math.min(minZ, r.z - r.g.R);
    maxZ = Math.max(maxZ, r.z + r.g.R);
  }
  const cx = (minX + maxX) / 2;
  const cz = (minZ + maxZ) / 2;
  for (const r of rings) {
    r.x -= cx;
    r.z -= cz;
  }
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

function faceTex(colour, steps, seed) {
  // enamel face: one coloured inlay segment pointing along +x, the rest dark enamel, brass spokes
  return canvasTex(512, 512, (c, w, h) => {
    const cx = w / 2;
    const seg = (Math.PI * 2) / steps;
    for (let k = 0; k < steps; k++) {
      const a0 = -seg / 2 + k * seg;
      c.beginPath();
      c.moveTo(cx, cx);
      c.arc(cx, cx, cx, -a0, -(a0 + seg), true);
      c.closePath();
      if (k === 0) {
        const gr = c.createRadialGradient(cx, cx, 30, cx, cx, cx);
        gr.addColorStop(0, colour);
        gr.addColorStop(1, colour);
        c.fillStyle = gr;
      } else c.fillStyle = k % 2 ? "#141a2e" : "#1b2340";
      c.fill();
    }
    // a soft sheen on the coloured inlay
    c.globalAlpha = 0.0;
    c.fillStyle = "#ffffff";
    c.beginPath();
    c.moveTo(cx, cx);
    c.arc(cx, cx, cx * 0.92, seg * 0.1, -seg * 0.25, true);
    c.fill();
    c.globalAlpha = 1;
    c.strokeStyle = "#d9a94e";
    c.lineWidth = 7;
    for (let k = 0; k < steps; k++) {
      const a = -seg / 2 + k * seg;
      c.beginPath();
      c.moveTo(cx, cx);
      c.lineTo(cx + Math.cos(a) * cx, cx - Math.sin(a) * cx);
      c.stroke();
    }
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
  for (const lv of ["easy", "normal", "hard", "expert"]) {
    const L = buildLayout(LAYOUTS[lv]);
    const grp = new THREE.Group();
    grp.visible = false;
    root.add(grp);
    // the plate: walnut slab in a brass bezel
    const pw = L.w + 1.5;
    const ph = L.h + 1.5;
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
        std("#ffffff", 0.42, 0, {
          map: faceTex(COLOURS[r.i], g.steps, r.i),
          envMapIntensity: 0.25,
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
      const md = g.R + 0.36;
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
      });
    }
    sets[lv] = { L, grp, items, pw, ph };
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

function fit(ctx, set, region) {
  // region: canvas px rect the plate must sit centred in
  const { camera, W, H } = ctx;
  const lean = (30 * Math.PI) / 180;
  camera.fov = 32;
  const cy = region.top + region.h / 2;
  camera.setViewOffset(W, H, 0, H / 2 - cy, W, H);
  const corners = [];
  for (const sx of [-1, 1])
    for (const sz of [-1, 1])
      for (const y of [-0.45, 0.4])
        corners.push(
          new THREE.Vector3((sx * (set.L.w + 1.25)) / 2, y, (sz * (set.L.h + 1.25)) / 2),
        );
  let d = 30;
  for (let it = 0; it < 120; it++) {
    camera.position.set(0, Math.cos(lean) * d, Math.sin(lean) * d);
    camera.lookAt(0, 0, 0);
    camera.aspect = W / H;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    let ok = true;
    for (const c of corners) {
      const p = ctx.project(c);
      if (p.x < 10 || p.x > W - 10 || p.y < region.top + 4 || p.y > region.top + region.h - 4)
        ok = false;
    }
    if (!ok) {
      d += 0.25;
      break;
    }
    d -= 0.25;
  }
  camera.position.set(0, Math.cos(lean) * d, Math.sin(lean) * d);
  camera.lookAt(0, 0, 0);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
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
  const region = reveal
    ? { top: 8, h: ctx.H - (ctx.tall ? 128 : 112) }
    : { top: TOP, h: ctx.H - TOP - 6 };
  fit(ctx, set, region);
  ctx.renderer.toneMappingExposure = game.exposure;
  set.items.forEach((it) => {
    it.halo.visible = false;
    it.arrow.visible = false;
    it.lock.visible = LOCKED[lv] === it.r.i;
    it.markGem.material.color.set(COLOURS[it.r.i]);
  });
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
    const p = ctx.project(ringTop(it));
    out.world =
      gesture(
        [
          [p.x, p.y],
          [p.x, p.y],
        ],
        { hold: true },
      ) +
      `<div class="coach" style="left:50%;transform:translateX(-50%);bottom:12px;width:${Math.min(300, ctx.W - 40)}px">Tap a ring, then turn it<small>Its neighbours turn the other way. The small pinion turns twice as far.</small></div>` +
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
    set.items[mv[0]].halo.visible = true;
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
    set.items[run[3][0]].halo.visible = true;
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
      it.halo.visible = true;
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

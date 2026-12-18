// Swish (bintoss): 3D trick shots on the boardwalk at sunset. Gallery scene only.
import * as THREE from "three";
import { canvasTex, glowSprite, std, phys, brass, pill, rng, woodTex } from "../kit.js";

const game = {
  id: "bintoss",
  name: "Swish",
  family: "sports",
  familyName: "Sports",
  exposure: 1.0,
  envIntensity: 0.5,
  oneLine:
    "Trick shots into the galvanised bucket on the boardwalk at sunset. Every throw is a set-up: bank off the items to reach the bin. Each item shows its value and behaves its own way: the glass shelf doubles but cracks after one bank, the rubber pad bounces hard, the desk fan pushes the ball. Call your bank before you throw for more.",
  motif:
    '<path d="M6 10.5h12l-1.5 11h-9z"/><path d="M5 8.6h14v1.4H5z"/><path d="M13.5 5.4A2.6 2.6 0 1 0 18.7 5.4A2.6 2.6 0 1 0 13.5 5.4Z"/><path d="M2.5 3.5L4 2.5L12.4 6.2L11.6 7.4Z"/>',
  round2:
    "Round 2 polish: the sky gets lit cloud banks and gulls, the rail gets a string of warm bulbs, and the called item now carries a gold reticle on its bank spot with a gold Called tag. Hard and Expert show values only on the uncalled items, so 375 px is no longer crowded.",
  captions: {
    start:
      "Set-up 1: a crate blocks the straight throw and the called rubber pad (+10) wears the gold reticle on its bank spot. The coach shows the control: drag back from the ball, let go.",
    play1:
      "A called shot on its way to the glass shelf (×2): the gold reticle marks the bank spot and the gold tag says it is called. The call chip in the controls matches.",
    play2:
      "The called desk fan (gold reticle) pushes the ball sideways across the bucket’s mouth: wind lines show its push, +15 when it drops in.",
    win: "Tenth throw, called and sunk: the bucket rings, gold sparks rise and the pier lights chase. In-world win.",
    loss: "The glass shelf cracks on its second bank and the ball rims out onto the deck: the boardwalk dims under a red edge. In-world loss.",
    reveal:
      "Reveal B: score strip on top, the last set-up as the stage, pills for called shots and bank points.",
    easy: "Easy: one item a set-up, no glass, a long aim guide; the bucket stays put.",
    normal: "Normal: two items a set-up, glass, rubber pads and fans; calls pay more.",
    hard: "Hard: three items, one moving (the shelf slides on a rail, the fan swings); the guide is short. Only the called glass carries a full tag; the others show their values.",
    expert:
      "Expert: the bucket rolls on a cart, items work in combos (fan, then pad: both tagged gold), and bank points only count on a called shot.",
  },
  controlsHeight: (f, H) => (H >= 800 ? 112 : 100),
};

function plankTex() {
  const r = rng(3);
  const t = canvasTex(
    512,
    512,
    (g) => {
      for (let i = 0; i < 8; i++) {
        const base = ["#8a6a4a", "#7e5f42", "#94724f", "#836446"][i % 4];
        g.fillStyle = base;
        g.fillRect(i * 64, 0, 64, 512);
        for (let k = 0; k < 40; k++) {
          g.strokeStyle = "rgba(40,24,12,0.25)";
          g.lineWidth = 0.6 + r();
          const x = i * 64 + r() * 64;
          g.beginPath();
          g.moveTo(x, 0);
          g.lineTo(x + (r() - 0.5) * 6, 512);
          g.stroke();
        }
        g.fillStyle = "rgba(20,10,4,0.85)";
        g.fillRect(i * 64, 0, 3, 512);
        for (const y of [60, 300]) {
          g.fillStyle = "#3a3a3a";
          g.beginPath();
          g.arc(i * 64 + 14, y + r() * 40, 2.5, 0, 7);
          g.arc(i * 64 + 50, y + r() * 40, 2.5, 0, 7);
          g.fill();
        }
      }
    },
    { repeat: [3, 3] },
  );
  return t;
}

function skyTex() {
  // round 2: the sunset sky gets long lit cloud banks and a few gulls, so it reads as evening
  // over the sea rather than a flat gradient.
  const r = rng(61);
  return canvasTex(2048, 512, (g) => {
    const gr = g.createLinearGradient(0, 0, 0, 512);
    gr.addColorStop(0, "#1c1f4a");
    gr.addColorStop(0.3, "#6a3f7a");
    gr.addColorStop(0.44, "#e0665a");
    gr.addColorStop(0.5, "#ffb36a");
    gr.addColorStop(0.53, "#ffd890");
    gr.addColorStop(0.56, "#4a3a5a");
    gr.addColorStop(1, "#141629");
    g.fillStyle = gr;
    g.fillRect(0, 0, 2048, 512);
    // cloud banks: dark violet bodies with lit undersides, thinning towards the horizon
    for (let i = 0; i < 70; i++) {
      const y = 120 + Math.pow(r(), 0.8) * 125;
      const x = r() * 2048;
      const wdt = 120 + r() * 420;
      const hgt = 5 + r() * 12 * (1 - (y - 120) / 160);
      const lit = (y - 120) / 125;
      g.globalAlpha = 0.5 + r() * 0.35;
      g.fillStyle = lit > 0.6 ? "#8a3f5e" : "#4a2a5e";
      g.beginPath();
      g.ellipse(x, y, wdt / 2, hgt, 0, 0, Math.PI * 2);
      g.fill();
      g.globalAlpha = 0.7 + r() * 0.3;
      g.fillStyle = lit > 0.55 ? "#ffc27a" : "#ff8a6a";
      g.beginPath();
      g.ellipse(
        x + wdt * 0.04,
        y + hgt * 0.55,
        wdt * 0.44,
        Math.max(1.2, hgt * 0.32),
        0,
        0,
        Math.PI * 2,
      );
      g.fill();
    }
    g.globalAlpha = 1;
    // gulls
    g.strokeStyle = "#1c1a2e";
    g.lineWidth = 2;
    g.lineCap = "round";
    for (let i = 0; i < 26; i++) {
      const x = r() * 2048;
      const y = 90 + r() * 120;
      const s = 4 + r() * 5;
      g.beginPath();
      g.moveTo(x - s, y - s * 0.3);
      g.quadraticCurveTo(x - s * 0.45, y - s * 0.75, x, y);
      g.quadraticCurveTo(x + s * 0.45, y - s * 0.75, x + s, y - s * 0.3);
      g.stroke();
    }
  });
}

function seaTex() {
  const r = rng(8);
  return canvasTex(512, 512, (g) => {
    const gr = g.createLinearGradient(0, 0, 0, 512);
    gr.addColorStop(0, "#c8705a");
    gr.addColorStop(0.15, "#5a3a5e");
    gr.addColorStop(1, "#141a33");
    g.fillStyle = gr;
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 700; i++) {
      const y = Math.pow(r(), 2) * 512;
      const x = 256 + (r() - 0.5) * (40 + y * 0.9);
      g.fillStyle = `rgba(255,${190 + r() * 50},120,${0.5 * (1 - y / 512)})`;
      g.fillRect(x, y, 6 + r() * 20, 1.5);
    }
  });
}

function baseballTex() {
  return canvasTex(512, 256, (g) => {
    g.fillStyle = "#f4efe4";
    g.fillRect(0, 0, 512, 256);
    g.strokeStyle = "#c8243a";
    g.lineWidth = 6;
    for (const off of [0, 256]) {
      g.beginPath();
      for (let x = 0; x <= 256; x += 4) {
        const y = 128 + Math.sin((x / 256) * Math.PI * 2) * 70 * (off ? -1 : 1);
        x === 0 ? g.moveTo(x + off, y) : g.lineTo(x + off, y);
      }
      g.stroke();
      g.setLineDash([3, 7]);
      g.lineWidth = 3;
      for (const d of [-12, 12]) {
        g.beginPath();
        for (let x = 0; x <= 256; x += 4) {
          const y = 128 + d + Math.sin((x / 256) * Math.PI * 2) * 70 * (off ? -1 : 1);
          x === 0 ? g.moveTo(x + off, y) : g.lineTo(x + off, y);
        }
        g.stroke();
      }
      g.setLineDash([]);
      g.lineWidth = 6;
    }
  });
}

function galvTex() {
  const r = rng(21);
  return canvasTex(512, 256, (g) => {
    g.fillStyle = "#a9b0b6";
    g.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 260; i++) {
      g.fillStyle = r() < 0.5 ? "rgba(255,255,255,0.18)" : "rgba(60,70,80,0.16)";
      const x = r() * 512;
      const y = r() * 256;
      g.beginPath();
      g.ellipse(x, y, 6 + r() * 20, 4 + r() * 12, r() * 3, 0, 7);
      g.fill();
    }
    for (const y of [40, 216]) {
      g.fillStyle = "rgba(40,48,56,0.35)";
      g.fillRect(0, y, 512, 10);
    }
  });
}

function bucket() {
  const g = new THREE.Group();
  const prof = [
    new THREE.Vector2(0.001, 0),
    new THREE.Vector2(0.24, 0),
    new THREE.Vector2(0.3, 0.62),
    new THREE.Vector2(0.315, 0.63),
    new THREE.Vector2(0.315, 0.65),
    new THREE.Vector2(0.29, 0.64),
    new THREE.Vector2(0.23, 0.03),
    new THREE.Vector2(0.001, 0.03),
  ];
  const m = new THREE.MeshStandardMaterial({
    map: galvTex(),
    metalness: 0.85,
    roughness: 0.42,
    side: THREE.DoubleSide,
    color: "#e8eef2",
  });
  const body = new THREE.Mesh(new THREE.LatheGeometry(prof, 64), m);
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);
  for (const y of [0.12, 0.5]) {
    const rr = 0.24 + (0.06 * y) / 0.62 + 0.006;
    const band = new THREE.Mesh(new THREE.TorusGeometry(rr, 0.01, 8, 64), m);
    band.rotation.x = Math.PI / 2;
    band.position.y = y;
    g.add(band);
  }
  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(0.312, 0.014, 10, 64),
    new THREE.MeshStandardMaterial({ color: "#dfe6ea", metalness: 1, roughness: 0.25 }),
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.645;
  g.add(rim);
  const handle = new THREE.Mesh(
    new THREE.TorusGeometry(0.3, 0.008, 6, 40, Math.PI),
    std("#7a8288", 0.4, 0.9),
  );
  handle.position.y = 0.62;
  handle.rotation.z = 0.05;
  handle.rotation.y = 0.5;
  handle.rotation.x = -1.2;
  g.add(handle);
  const inside = new THREE.Mesh(new THREE.CircleGeometry(0.235, 40), std("#2a3036", 0.7, 0.6));
  inside.rotation.x = -Math.PI / 2;
  inside.position.y = 0.035;
  g.add(inside);
  return { g, rim };
}

function crate() {
  const m = std("#ffffff", 0.8, 0, { map: woodTex("#b07a44", "#6a4220", 14) });
  const g = new THREE.Group();
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.5, 0.5), m);
  box.position.y = 0.25;
  box.castShadow = true;
  box.receiveShadow = true;
  g.add(box);
  const slatM = std("#ffffff", 0.8, 0, { map: woodTex("#8a5a2c", "#4a2a10", 15) });
  for (const y of [0.06, 0.44]) {
    const s = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.07, 0.52), slatM);
    s.position.y = y;
    s.castShadow = true;
    g.add(s);
  }
  return g;
}

function rubberPad() {
  const g = new THREE.Group();
  const pad = new THREE.Mesh(
    new THREE.BoxGeometry(0.5, 0.7, 0.08),
    phys("#e0303a", { roughness: 0.75, sheen: 0.6, sheenColor: "#ff9aa0" }),
  );
  pad.castShadow = true;
  g.add(pad);
  const dots = canvasTex(256, 256, (c) => {
    c.fillStyle = "#c3202e";
    c.fillRect(0, 0, 256, 256);
    c.fillStyle = "#a8141f";
    for (let y = 10; y < 256; y += 24)
      for (let x = 10 + ((y / 24) % 2) * 12; x < 256; x += 24) {
        c.beginPath();
        c.arc(x, y, 6, 0, 7);
        c.fill();
      }
  });
  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(0.48, 0.68),
    std("#ffffff", 0.85, 0, { map: dots }),
  );
  face.position.z = 0.041;
  g.add(face);
  const leg = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.55, 0.04), std("#2a2c33", 0.5, 0.6));
  leg.position.set(0, -0.15, -0.22);
  leg.rotation.x = 0.6;
  g.add(leg);
  return g;
}

function glassShelf() {
  const g = new THREE.Group();
  const glass = new THREE.Mesh(
    new THREE.BoxGeometry(0.7, 0.025, 0.34),
    new THREE.MeshPhysicalMaterial({
      color: "#bfe8ff",
      roughness: 0.05,
      metalness: 0,
      transmission: 0.75,
      thickness: 0.02,
      transparent: true,
      opacity: 0.6,
      clearcoat: 1,
      ior: 1.5,
    }),
  );
  glass.castShadow = false;
  g.add(glass);
  const edge = new THREE.Mesh(
    new THREE.BoxGeometry(0.7, 0.026, 0.006),
    new THREE.MeshBasicMaterial({
      color: "#9ff0ff",
      toneMapped: false,
      transparent: true,
      opacity: 0.8,
    }),
  );
  edge.position.z = 0.17;
  g.add(edge);
  for (const sx of [-0.28, 0.28]) {
    const br = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.12, 0.25), brass());
    br.position.set(sx, -0.07, -0.04);
    g.add(br);
  }
  const post = new THREE.Mesh(
    new THREE.CylinderGeometry(0.025, 0.03, 1.6, 10),
    std("#e7dcc6", 0.5),
  );
  post.position.set(0, -0.8, -0.2);
  post.castShadow = true;
  g.add(post);
  const crack = new THREE.Mesh(
    new THREE.PlaneGeometry(0.7, 0.34),
    new THREE.MeshBasicMaterial({
      transparent: true,
      depthWrite: false,
      map: canvasTex(256, 128, (c) => {
        const r = rng(4);
        c.strokeStyle = "rgba(255,255,255,0.95)";
        c.lineWidth = 2;
        for (let i = 0; i < 9; i++) {
          c.beginPath();
          c.moveTo(150, 60);
          let x = 150;
          let y = 60;
          const a = (i / 9) * Math.PI * 2;
          for (let k = 0; k < 6; k++) {
            x += Math.cos(a + (r() - 0.5)) * 18;
            y += Math.sin(a + (r() - 0.5)) * 12;
            c.lineTo(x, y);
          }
          c.stroke();
        }
      }),
    }),
  );
  crack.rotation.x = -Math.PI / 2;
  crack.position.y = 0.014;
  crack.visible = false;
  g.add(crack);
  return { g, crack };
}

function deskFan() {
  const g = new THREE.Group();
  const baseM = phys("#2fa6a0", { roughness: 0.3, clearcoat: 1 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 0.05, 32), baseM);
  base.castShadow = true;
  g.add(base);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.3, 12), baseM);
  stem.position.y = 0.16;
  g.add(stem);
  const head = new THREE.Group();
  head.position.y = 0.36;
  g.add(head);
  const motor = new THREE.Mesh(new THREE.SphereGeometry(0.07, 20, 14), baseM);
  motor.scale.z = 1.3;
  motor.position.z = -0.06;
  head.add(motor);
  const cageM = std("#d8dde2", 0.3, 1);
  for (let i = 0; i < 4; i++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.06 + i * 0.05, 0.004, 6, 48), cageM);
    ring.position.z = 0.03;
    head.add(ring);
  }
  for (let i = 0; i < 12; i++) {
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.2, 0.004), cageM);
    spoke.position.z = 0.03;
    spoke.rotation.z = (i / 12) * Math.PI * 2;
    spoke.translateY(0.1);
    head.add(spoke);
  }
  const blades = new THREE.Group();
  blades.position.z = 0.01;
  head.add(blades);
  for (let i = 0; i < 3; i++) {
    const b = new THREE.Mesh(
      new THREE.CircleGeometry(0.085, 20, 0, 0.9),
      new THREE.MeshStandardMaterial({
        color: "#eef6f6",
        transparent: true,
        opacity: 0.75,
        side: THREE.DoubleSide,
        roughness: 0.4,
      }),
    );
    b.rotation.z = (i / 3) * Math.PI * 2;
    blades.add(b);
  }
  return { g, head, blades };
}

function books() {
  const g = new THREE.Group();
  const cols = ["#2d4a8a", "#a8343a", "#d9a24a", "#2a6a4a"];
  let y = 0;
  for (let i = 0; i < 4; i++) {
    const h = 0.06 + (i % 2) * 0.02;
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.36 - i * 0.02, h, 0.26), std(cols[i], 0.7));
    b.position.set(i % 2 ? 0.02 : -0.02, y + h / 2, 0);
    b.rotation.y = (i - 1.5) * 0.08;
    b.castShadow = true;
    b.receiveShadow = true;
    g.add(b);
    y += h;
  }
  return g;
}

function cart() {
  const g = new THREE.Group();
  const top = new THREE.Mesh(
    new THREE.BoxGeometry(0.8, 0.05, 0.6),
    std("#ffffff", 0.6, 0, { map: woodTex("#b98a52", "#704a24", 33) }),
  );
  top.position.y = 0.14;
  top.castShadow = true;
  g.add(top);
  for (const [x, z] of [
    [-0.32, -0.22],
    [0.32, -0.22],
    [-0.32, 0.22],
    [0.32, 0.22],
  ]) {
    const wheel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.06, 0.04, 20),
      std("#1d1f26", 0.6),
    );
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(x, 0.06, z);
    g.add(wheel);
  }
  return g;
}

async function setup(ctx) {
  const { scene } = ctx;
  const r = rng(5);
  scene.fog = new THREE.Fog("#5a3a5e", 30, 160);

  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(300, 32, 16),
    new THREE.MeshBasicMaterial({
      map: skyTex(),
      side: THREE.BackSide,
      fog: false,
      depthWrite: false,
    }),
  );
  scene.add(sky);
  const sunDisc = glowSprite("#ffe1a0", 70, 0.95);
  sunDisc.material.fog = false;
  sunDisc.position.set(-30, 4, -260);
  scene.add(sunDisc);
  const sea = new THREE.Mesh(
    new THREE.PlaneGeometry(800, 400),
    new THREE.MeshBasicMaterial({ map: seaTex(), fog: false }),
  );
  sea.rotation.x = -Math.PI / 2;
  sea.position.set(-20, -1.5, -205);
  scene.add(sea);

  const hemi = new THREE.HemisphereLight("#ffc2a8", "#2a1a30", 0.7);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight("#ffb072", 2.6);
  sun.position.set(-6, 5, -8);
  sun.target.position.set(0, 0, -2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -4;
  sun.shadow.camera.right = 4;
  sun.shadow.camera.top = 4;
  sun.shadow.camera.bottom = -4;
  sun.shadow.bias = -0.0006;
  scene.add(sun, sun.target);
  const front = new THREE.DirectionalLight("#ffe7d0", 1.4);
  front.position.set(2, 4, 4);
  scene.add(front);
  const lamp = new THREE.PointLight("#ffcf88", 6, 6, 1.6);
  lamp.position.set(0, 2.6, -1.2);
  scene.add(lamp);

  // boardwalk deck
  const deck = new THREE.Mesh(
    new THREE.PlaneGeometry(9, 14),
    std("#ffffff", 0.82, 0, { map: plankTex() }),
  );
  deck.rotation.x = -Math.PI / 2;
  deck.position.set(0, 0, -2);
  deck.receiveShadow = true;
  scene.add(deck);
  // railing at the back
  const railM = std("#f1e7d6", 0.6);
  const topRail = new THREE.Mesh(new THREE.BoxGeometry(9, 0.08, 0.12), railM);
  topRail.position.set(0, 1.05, -4.6);
  topRail.castShadow = true;
  scene.add(topRail);
  const midRail = new THREE.Mesh(new THREE.BoxGeometry(9, 0.05, 0.08), railM);
  midRail.position.set(0, 0.55, -4.6);
  scene.add(midRail);
  for (let i = 0; i < 13; i++) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.1, 0.09), railM);
    p.position.set(-4.4 + i * 0.73, 0.55, -4.6);
    p.castShadow = true;
    scene.add(p);
  }
  // round 2: a string of warm bulbs along the top rail, so the boardwalk glows against the sea
  const railBulbs = [];
  const rbM = new THREE.MeshBasicMaterial({ color: "#fff0c8", toneMapped: false });
  for (let i = 0; i < 25; i++) {
    const x = -4.4 + i * 0.365;
    const sag = Math.sin(((i % 2) * Math.PI) / 2) * 0.05;
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 8), rbM);
    b.position.set(x, 1.17 - sag, -4.58);
    const gl = glowSprite("#ffc070", 0.32, 0.8);
    gl.position.copy(b.position);
    scene.add(b, gl);
    railBulbs.push(gl);
  }
  const railCable = new THREE.Mesh(new THREE.BoxGeometry(9, 0.006, 0.006), std("#1c1a22", 0.6));
  railCable.position.set(0, 1.2, -4.58);
  scene.add(railCable);

  // the call mark: a gold reticle on the bank spot of the called item
  const callMark = new THREE.Group();
  const cmM = new THREE.MeshBasicMaterial({
    color: "#ffd24a",
    toneMapped: false,
    transparent: true,
    depthTest: false,
  });
  const cmRing = new THREE.Mesh(new THREE.RingGeometry(0.085, 0.1, 48), cmM);
  callMark.add(cmRing);
  for (let i = 0; i < 4; i++) {
    const tick = new THREE.Mesh(new THREE.PlaneGeometry(0.012, 0.05), cmM);
    const a = (i / 4) * Math.PI * 2;
    tick.position.set(Math.cos(a) * 0.13, Math.sin(a) * 0.13, 0);
    tick.rotation.z = a + Math.PI / 2;
    callMark.add(tick);
  }
  const cmDot = new THREE.Mesh(new THREE.CircleGeometry(0.018, 20), cmM);
  callMark.add(cmDot);
  const cmGlow = glowSprite("#ffc24a", 0.5, 0.55);
  callMark.add(cmGlow);
  callMark.renderOrder = 10;
  callMark.traverse((o) => (o.renderOrder = 10));
  callMark.visible = false;
  scene.add(callMark);

  // the pier going out to sea, lights on it
  const pier = new THREE.Group();
  pier.position.set(4, -1, -10);
  pier.rotation.y = -0.38;
  scene.add(pier);
  const pierDeck = new THREE.Mesh(new THREE.BoxGeometry(3, 0.3, 120), std("#2a1e2a", 0.9));
  pierDeck.position.set(0, 1.2, -60);
  pier.add(pierDeck);
  for (let i = 0; i < 40; i++) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.25, 3, 0.25), std("#1e1620", 0.9));
    leg.position.set(i % 2 ? -1.3 : 1.3, -0.3, -i * 3);
    pier.add(leg);
    if (i % 2 === 0) {
      const s = glowSprite(i % 4 ? "#ffd38a" : "#ff8aa8", 1.2, 0.85);
      s.material.fog = false;
      s.position.set(0, 2.6, -i * 3);
      pier.add(s);
    }
  }
  const pavilion = new THREE.Mesh(new THREE.BoxGeometry(6, 3, 5), std("#2c1f30", 0.9));
  pavilion.position.set(0, 2.8, -120);
  pier.add(pavilion);
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(2, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2),
    std("#2c1f30", 0.9),
  );
  dome.position.set(0, 4.3, -120);
  pier.add(dome);
  // ferris wheel far left
  const wheel = new THREE.Group();
  wheel.position.set(-22, 8, -70);
  wheel.rotation.y = 0.35;
  scene.add(wheel);
  const wm = std("#2a1e30", 0.9);
  wheel.add(new THREE.Mesh(new THREE.TorusGeometry(8, 0.15, 6, 64), wm));
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const sp = new THREE.Mesh(new THREE.BoxGeometry(0.1, 8, 0.1), wm);
    sp.rotation.z = a;
    sp.position.set(Math.cos(a + Math.PI / 2) * 4, Math.sin(a + Math.PI / 2) * 4, 0);
    wheel.add(sp);
    const l = glowSprite(i % 2 ? "#ff7aa8" : "#7ad8ff", 1.6, 0.9);
    l.material.fog = false;
    l.position.set(Math.cos(a) * 8, Math.sin(a) * 8, 0.2);
    wheel.add(l);
  }
  for (const sx of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.3, 12, 0.3), wm);
    leg.position.set(sx * 3, -5, 0);
    leg.rotation.z = sx * 0.25;
    wheel.add(leg);
  }

  // the booth: a striped canopy edge across the top with bulbs, and two posts
  const canopyTex = canvasTex(512, 64, (g) => {
    for (let i = 0; i < 16; i++) {
      g.fillStyle = i % 2 ? "#f4efe4" : "#d8323e";
      g.fillRect(i * 32, 0, 32, 64);
    }
  });
  canopyTex.wrapS = THREE.RepeatWrapping;
  const canopy = new THREE.Mesh(
    new THREE.BoxGeometry(5, 0.35, 0.05),
    std("#ffffff", 0.7, 0, { map: canopyTex }),
  );
  canopy.position.set(0, 2.75, -0.6);
  scene.add(canopy);
  const scallop = new THREE.Group();
  for (let i = 0; i < 16; i++) {
    const sc = new THREE.Mesh(
      new THREE.CircleGeometry(0.16, 16, Math.PI, Math.PI),
      std(i % 2 ? "#f4efe4" : "#d8323e", 0.7, 0, { side: THREE.DoubleSide }),
    );
    sc.position.set(-2.4 + i * 0.32, 2.575, -0.58);
    scallop.add(sc);
  }
  scene.add(scallop);
  const bulbs = [];
  for (let i = 0; i < 14; i++) {
    const p = new THREE.Vector3(-2.3 + i * 0.355, 2.5, -0.5);
    const b = new THREE.Mesh(
      new THREE.SphereGeometry(0.035, 10, 8),
      std("#ffe2a0", 0.3, 0, { emissive: "#ffd080", emissiveIntensity: 1.4 }),
    );
    b.position.copy(p);
    const s = glowSprite("#ffd080", 0.35, 0.55);
    s.position.copy(p);
    scene.add(b, s);
    bulbs.push({ b, s });
  }
  for (const sx of [-2.45, 2.45]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.9, 0.14), std("#d8323e", 0.5));
    post.position.set(sx, 1.4, -0.6);
    post.castShadow = true;
    scene.add(post);
  }

  // props
  const bk = bucket();
  scene.add(bk.g);
  const cr = crate();
  scene.add(cr);
  const pad = rubberPad();
  scene.add(pad);
  const glass = glassShelf();
  scene.add(glass.g);
  const fan = deskFan();
  scene.add(fan.g);
  const bks = books();
  scene.add(bks);
  const crt = cart();
  scene.add(crt);
  const stool = new THREE.Mesh(
    new THREE.CylinderGeometry(0.2, 0.22, 0.55, 24),
    std("#ffffff", 0.7, 0, { map: woodTex("#9a6a3a", "#5a3a1a", 44) }),
  );
  stool.castShadow = true;
  scene.add(stool);
  const rail2 = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.04, 0.05), std("#3a3f4a", 0.4, 0.8));
  scene.add(rail2);

  // ball, trail, guide
  const ball = new THREE.Mesh(
    new THREE.SphereGeometry(0.075, 40, 24),
    phys("#ffffff", { map: baseballTex(), roughness: 0.55, clearcoat: 0.2 }),
  );
  ball.castShadow = true;
  scene.add(ball);
  const trail = new THREE.Mesh(
    new THREE.BufferGeometry(),
    new THREE.MeshBasicMaterial({
      color: "#ffffff",
      transparent: true,
      opacity: 0.35,
      depthWrite: false,
    }),
  );
  scene.add(trail);
  const guide = new THREE.Group();
  scene.add(guide);
  const windLines = new THREE.Group();
  scene.add(windLines);
  const wl = rng(9);
  for (let i = 0; i < 9; i++) {
    const c = new THREE.Mesh(
      new THREE.PlaneGeometry(0.5 + wl() * 0.4, 0.012),
      new THREE.MeshBasicMaterial({
        color: "#bff6ff",
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
        side: THREE.DoubleSide,
        toneMapped: false,
      }),
    );
    c.position.set(wl() * 0.9, (wl() - 0.5) * 0.35, (wl() - 0.5) * 0.3);
    windLines.add(c);
  }
  const sparks = new THREE.Group();
  for (let i = 0; i < 46; i++) {
    const s = glowSprite(i % 3 ? "#ffd36a" : "#ffffff", 0.05 + wl() * 0.12, 0.95);
    const a = wl() * Math.PI * 2;
    const d = wl() * 0.35;
    s.position.set(Math.cos(a) * d, 0.7 + wl() * 1.2, Math.sin(a) * d);
    sparks.add(s);
  }
  scene.add(sparks);
  return {
    bk,
    cr,
    pad,
    glass,
    fan,
    bks,
    crt,
    stool,
    rail2,
    ball,
    trail,
    guide,
    windLines,
    sparks,
    bulbs,
    railBulbs,
    callMark,
    sun,
    hemi,
    lamp,
    front,
  };
}

// ---- helpers ----
function hideAll(w) {
  for (const o of [
    w.cr,
    w.pad,
    w.glass.g,
    w.fan.g,
    w.bks,
    w.crt,
    w.stool,
    w.rail2,
    w.windLines,
    w.sparks,
  ])
    o.visible = false;
  w.glass.crack.visible = false;
  w.callMark.visible = false;
  w.trail.visible = false;
  w.guide.visible = false;
  w.ball.visible = true;
}

function curveOf(pts) {
  return new THREE.CatmullRomCurve3(pts);
}

function setTrail(w, c, u0, u1, r = 0.018, opacity = 0.35) {
  u0 = Math.max(0, Math.min(1, u0));
  u1 = Math.max(u0 + 0.002, Math.min(1, u1));
  const pts = [];
  for (let k = 0; k <= 40; k++) pts.push(c.getPoint(u0 + ((u1 - u0) * k) / 40));
  w.trail.geometry.dispose();
  w.trail.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, r, 6, false);
  w.trail.material.opacity = opacity;
  w.trail.visible = true;
}

function setGuide(w, c, u0, u1, n = 9) {
  w.guide.clear();
  for (let k = 0; k < n; k++) {
    const d = new THREE.Mesh(
      new THREE.SphereGeometry(0.011, 10, 8),
      new THREE.MeshBasicMaterial({
        color: "#ffffff",
        transparent: true,
        opacity: 0.9 - k * 0.06,
        toneMapped: false,
      }),
    );
    d.position.copy(c.getPoint(u0 + ((u1 - u0) * k) / (n - 1)));
    w.guide.add(d);
  }
  w.guide.visible = true;
}

const START = new THREE.Vector3(0.05, 1.02, 0.75);

// round 2: the called item's bank spot gets a gold reticle facing the camera
function markCall(ctx, w, v, scale = 1) {
  w.callMark.visible = true;
  w.callMark.position.copy(v);
  w.callMark.quaternion.copy(ctx.camera.quaternion);
  w.callMark.scale.setScalar(scale);
}

function tagAt(ctx, v, html, cls = "") {
  const p = ctx.project(v);
  p.x = Math.max(58, Math.min(ctx.W - 58, p.x));
  return `<div class="tag3d" style="left:${p.x}px;top:${p.y}px">${pill(html, cls)}</div>`;
}

function hud(l, r) {
  return `<div class="hud" style="left:10px;top:10px">${l}</div><div class="hud" style="right:10px;top:10px">${r}</div>`;
}

function controls(options, on, hint) {
  const seg = `<div class="seg">${options.map((o, i) => `<span class="${i === on ? "on" : ""}" data-control>${o}</span>`).join("")}</div>`;
  return `<div style="display:flex;flex-direction:column;align-items:center;gap:7px;width:100%"><div style="display:flex;align-items:center;gap:10px"><span class="hint" style="white-space:nowrap"><b>Call</b></span>${seg}</div><div class="hint">${hint}</div></div>`;
}

// The set-ups. Each returns the throw's path and the value tags.
function setupA(w) {
  // crate in front, rubber pad leaning on the left: bank off the pad
  w.bk.g.position.set(0.15, 0, -2.2);
  w.cr.visible = true;
  w.cr.position.set(0.1, 0, -1.35);
  w.cr.rotation.y = 0.12;
  w.pad.visible = true;
  w.pad.position.set(-0.72, 0.45, -2.0);
  w.pad.rotation.set(0, 0.95, 0);
  return curveOf([
    START,
    new THREE.Vector3(-0.35, 1.5, -0.4),
    new THREE.Vector3(-0.78, 0.75, -1.9),
    new THREE.Vector3(-0.2, 1.05, -2.15),
    new THREE.Vector3(0.15, 0.55, -2.2),
  ]);
}

function setupB(w) {
  // glass shelf on the right above the bucket, books on a stool on the left
  w.bk.g.position.set(-0.1, 0, -2.4);
  w.glass.g.visible = true;
  w.glass.g.position.set(0.62, 1.6, -2.5);
  w.glass.g.rotation.set(0, -0.35, 0.22);
  w.stool.visible = true;
  w.stool.position.set(-0.72, 0.275, -2.0);
  w.bks.visible = true;
  w.bks.position.set(-0.72, 0.55, -2.0);
  w.bks.rotation.y = 0.3;
  return curveOf([
    START,
    new THREE.Vector3(0.3, 1.9, -0.6),
    new THREE.Vector3(0.6, 1.66, -2.45),
    new THREE.Vector3(0.2, 1.4, -2.45),
    new THREE.Vector3(-0.1, 0.6, -2.4),
  ]);
}

function setupC(w) {
  // desk fan on a crate to the right blowing left across the bucket's mouth
  w.bk.g.position.set(0.0, 0, -2.3);
  w.cr.visible = true;
  w.cr.position.set(0.85, 0, -2.45);
  w.cr.rotation.y = -0.4;
  w.fan.g.visible = true;
  w.fan.g.position.set(0.82, 0.52, -2.45);
  w.fan.g.rotation.y = -Math.PI / 2 - 0.2;
  w.fan.blades.rotation.z = 0.7;
  w.windLines.visible = true;
  w.windLines.position.set(0.25, 0.95, -2.3);
  w.pad.visible = true;
  w.pad.position.set(-0.75, 0.45, -2.6);
  w.pad.rotation.set(0, 0.7, 0);
  return curveOf([
    START,
    new THREE.Vector3(0.55, 1.6, -0.6),
    new THREE.Vector3(0.6, 1.25, -2.0),
    new THREE.Vector3(0.25, 0.95, -2.3),
    new THREE.Vector3(0.0, 0.55, -2.3),
  ]);
}

async function pose(ctx, w, frame, t) {
  const { camera } = ctx;
  const H = ctx.H;
  const W = ctx.W;
  camera.fov = ctx.tall ? 50 : 47;
  camera.position.set(0.05, 1.55, 2.1);
  camera.lookAt(0, 0.95, -2.2);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  hideAll(w);
  ctx.renderer.toneMappingExposure = game.exposure;
  w.sun.intensity = 2.6;
  w.hemi.intensity = 0.7;
  w.front.intensity = 1.4;
  w.bulbs.forEach(({ b, s }) => {
    b.material.emissiveIntensity = 1.4;
    s.material.opacity = 0.55;
  });
  w.railBulbs.forEach((g) => (g.material.opacity = 0.8));
  const out = { header: { score: 0, frac: 0.95 } };
  const lv = ["easy", "normal", "hard", "expert"].includes(frame) ? frame : null;
  const bucketTag = () => w.bk.g.position.clone().add(new THREE.Vector3(0, 0.95, 0));

  if (frame === "start") {
    setupA(w);
    w.ball.position.copy(START);
    markCall(ctx, w, new THREE.Vector3(-0.7, 0.62, -1.95), 1.1);
    const p = ctx.project(START);
    out.world =
      hud(pill(`Throw <b>1</b> of 10`), pill(`Set-up <b>bank</b>`)) +
      tagAt(
        ctx,
        w.pad.position.clone().add(new THREE.Vector3(0, 0.55, 0)),
        `Called <b>+10</b> pad`,
        "gold",
      ) +
      `<svg class="gesture" style="left:0;top:0" width="1" height="1">
        <path d="M${p.x} ${p.y} L${p.x + 30} ${p.y + H * 0.17}" stroke="rgba(6,8,15,0.6)" stroke-width="8" stroke-linecap="round" stroke-dasharray="2 10"/>
        <path d="M${p.x} ${p.y} L${p.x + 30} ${p.y + H * 0.17}" stroke="#EEF2FF" stroke-width="4" stroke-linecap="round" stroke-dasharray="2 10"/>
        <circle cx="${p.x + 30}" cy="${p.y + H * 0.17}" r="22" fill="rgba(238,242,255,0.16)" stroke="#EEF2FF" stroke-width="2.5"/><circle cx="${p.x + 30}" cy="${p.y + H * 0.17}" r="9" fill="#EEF2FF"/>
        <path d="M${p.x - 10} ${p.y - 40} L${p.x - 50} ${p.y - 110}" stroke="#EEF2FF" stroke-width="4" stroke-linecap="round"/><path d="M${p.x - 50} ${p.y - 110} l2 16 M${p.x - 50} ${p.y - 110} l13 9" stroke="#EEF2FF" stroke-width="4" stroke-linecap="round"/>
      </svg>` +
      `<div class="coach" style="left:50%;transform:translateX(-50%);top:${H * 0.08 + 34}px;width:${Math.min(310, W - 40)}px">Drag back from the ball, let go<small>Bank off an item to reach the bucket. Tap Call first to call your bank for more.</small></div>`;
    out.controls = controls(
      ["No call", "Pad"],
      1,
      "Called: the pad. Bank off it and sink it for +7",
    );
    out.header = { score: 0, frac: 1 };
    return out;
  }

  if (frame === "play1" || frame === "normal") {
    const c = setupB(w);
    const u = 0.38;
    w.ball.position.copy(c.getPoint(u));
    setTrail(w, c, 0.05, u - 0.01, 0.018, 0.5);
    markCall(ctx, w, new THREE.Vector3(0.6, 1.68, -2.45));
    out.world =
      hud(pill(`Throw <b>4</b> of 10`), pill(`Called <b class="gd">glass</b>`)) +
      tagAt(
        ctx,
        w.glass.g.position.clone().add(new THREE.Vector3(-0.05, -0.3, 0.15)),
        `Called <b>×2</b> glass`,
        "gold",
      ) +
      tagAt(ctx, w.bks.position.clone().add(new THREE.Vector3(0, 0.5, 0)), `<b>+5</b> books`) +
      tagAt(ctx, bucketTag(), `Bucket <b>10</b>`);
    out.controls = controls(
      ["No call", "Glass", "Books"],
      1,
      "Called: the glass shelf. It cracks after one bank",
    );
    out.header = { score: 44, frac: 0.72 };
    if (frame === "normal") out.header.sub = "Practice, Normal";
    return out;
  }

  if (frame === "play2") {
    const c = setupC(w);
    const u = 0.82;
    w.ball.position.copy(c.getPoint(u));
    setTrail(w, c, 0.05, u - 0.01, 0.018, 0.5);
    w.fan.blades.rotation.z = 1.9;
    markCall(ctx, w, w.fan.g.position.clone().add(new THREE.Vector3(-0.12, 0.36, 0.05)), 0.9);
    out.world =
      hud(pill(`Throw <b>7</b> of 10`), pill(`Streak <b class="cy">4</b>`)) +
      tagAt(
        ctx,
        w.fan.g.position.clone().add(new THREE.Vector3(0.0, 0.7, 0)),
        `Called <b>+15</b> fan`,
        "gold",
      ) +
      tagAt(ctx, w.pad.position.clone().add(new THREE.Vector3(0, 0.55, 0)), `<b>+10</b> pad`) +
      tagAt(
        ctx,
        w.windLines.position.clone().add(new THREE.Vector3(0.05, -0.12, 0.2)),
        `<span class="cy">Push</span>`,
      );
    out.controls = controls(
      ["No call", "Fan", "Pad"],
      1,
      "The fan pushes left: aim right of the bucket",
    );
    out.header = { score: 112, frac: 0.42 };
    return out;
  }

  if (frame === "win") {
    const c = setupB(w);
    w.ball.position.copy(w.bk.g.position.clone().add(new THREE.Vector3(0, 0.5, 0)));
    setTrail(w, c, 0.35, 0.96, 0.018, 0.5);
    w.sparks.visible = true;
    w.sparks.position.copy(w.bk.g.position);
    w.bk.rim.material.emissive = new THREE.Color("#a87a18");
    w.bulbs.forEach(({ b, s }) => {
      b.material.emissiveIntensity = 3;
      s.material.opacity = 0.95;
    });
    w.railBulbs.forEach((g) => (g.material.opacity = 1));
    ctx.renderer.toneMappingExposure = 1.12;
    out.edge = "win";
    out.world =
      `<div class="finish win" style="top:${H * 0.64}px"><div class="big">Called it!</div><div class="small">Ten from ten, five called banks</div></div>` +
      tagAt(ctx, bucketTag().add(new THREE.Vector3(0, 0.1, 0)), `<b>+30</b>`, "gold");
    out.controls = controls(["No call", "Glass", "Books"], 1, "Round over");
    out.header = { score: 192, frac: 0.1, seconds: 6 };
    return out;
  }

  if (frame === "loss") {
    const c = setupB(w);
    w.glass.crack.visible = true;
    w.ball.position.set(0.55, 0.075, -1.6);
    setTrail(
      w,
      curveOf([
        c.getPoint(0.6),
        new THREE.Vector3(0.1, 0.75, -2.3),
        new THREE.Vector3(0.35, 0.4, -1.9),
        new THREE.Vector3(0.55, 0.075, -1.6),
      ]),
      0,
      1,
      0.014,
      0.3,
    );
    w.bulbs.forEach(({ b, s }) => {
      b.material.emissiveIntensity = 0.2;
      s.material.opacity = 0.05;
    });
    w.railBulbs.forEach((g) => (g.material.opacity = 0.12));
    w.sun.intensity = 1.0;
    w.front.intensity = 0.6;
    ctx.renderer.toneMappingExposure = 0.62;
    out.edge = "loss";
    out.world =
      `<div class="finish loss" style="top:${H * 0.62}px"><div class="big">Rimmed out</div><div class="small">The glass cracked on its second bank</div></div>` +
      tagAt(
        ctx,
        w.glass.g.position.clone().add(new THREE.Vector3(0.05, 0.3, 0)),
        `<span class="rd">Cracked</span>`,
      );
    out.controls = controls(["No call", "Glass", "Books"], 1, "Round over");
    out.header = { score: 76, frac: 0, seconds: 0 };
    return out;
  }

  if (frame === "reveal") {
    setupB(w);
    w.ball.position.copy(w.bk.g.position.clone().add(new THREE.Vector3(0, 0.5, 0)));
    camera.position.set(0.4, 1.9, 1.3);
    camera.lookAt(0, 0.8, -2.3);
    camera.updateProjectionMatrix();
    out.world = `<div class="hud" style="left:12px;bottom:${ctx.tall ? 84 : 70}px">${pill(`<b>9</b> of 10 in`)}${pill(`<b>4</b> called`)}${pill(`<b>85</b> bank points`)}</div>`;
    out.reveal = {
      score: 168,
      line: "9 of 10 in, 4 called",
      outcome: "Charged",
      sub: "Practice, Normal",
    };
    return out;
  }

  if (lv === "easy") {
    w.bk.g.position.set(0.15, 0, -2.3);
    w.stool.visible = true;
    w.stool.position.set(-0.7, 0.275, -2.1);
    w.bks.visible = true;
    w.bks.position.set(-0.7, 0.55, -2.1);
    const c = curveOf([
      START,
      new THREE.Vector3(-0.3, 1.6, -0.5),
      new THREE.Vector3(-0.66, 0.88, -2.05),
      new THREE.Vector3(-0.2, 1.0, -2.3),
      new THREE.Vector3(0.15, 0.55, -2.3),
    ]);
    w.ball.position.copy(START);
    setGuide(w, c, 0.06, 0.55, 14);
    out.world =
      hud(pill(`Throw <b>2</b> of 10`), pill(`One item`)) +
      tagAt(ctx, w.bks.position.clone().add(new THREE.Vector3(0, 0.45, 0)), `<b>+5</b> books`);
    out.controls = controls(["No call", "Books"], 0, "Long aim guide on: the dots show your throw");
    out.header = { score: 22, frac: 0.86, sub: "Practice, Easy" };
    return out;
  }

  if (lv === "hard") {
    // round 2: fewer, shorter tags at 375. The called glass carries the one full tag; the books
    // and the swinging fan show their values only, and the fan stands clear of the books.
    const c = setupB(w);
    w.fan.g.visible = true;
    w.fan.g.position.set(0.62, 0, -1.55);
    w.fan.g.rotation.y = -Math.PI / 2 - 0.5;
    w.fan.g.scale.setScalar(1.2);
    w.fan.blades.rotation.z = 0.4;
    w.rail2.visible = true;
    w.rail2.position.set(0.62, 1.46, -2.6);
    w.rail2.rotation.z = 0.0;
    w.glass.g.position.x = 0.85;
    w.glass.g.rotation.z = 0.15;
    w.ball.position.copy(START);
    setGuide(w, c, 0.02, 0.2, 5);
    markCall(ctx, w, new THREE.Vector3(0.78, 1.7, -2.5));
    const g1 = ctx.project(w.glass.g.position.clone().add(new THREE.Vector3(0, -0.2, 0)));
    const f1 = ctx.project(w.fan.g.position.clone().add(new THREE.Vector3(0, 0.55, 0)));
    out.world =
      hud(pill(`Throw <b>6</b> of 10`), pill(`<span class="rd">Moving</span> shelf`)) +
      `<svg class="gesture" style="left:0;top:0" width="1" height="1"><path d="M${g1.x - 50} ${g1.y + 18} L${g1.x + 40} ${g1.y + 18}" stroke="#ff9a6a" stroke-width="4" stroke-linecap="round"/><path d="M${g1.x + 40} ${g1.y + 18} l-10 -8 M${g1.x + 40} ${g1.y + 18} l-10 8 M${g1.x - 50} ${g1.y + 18} l10 -8 M${g1.x - 50} ${g1.y + 18} l10 8" stroke="#ff9a6a" stroke-width="4" stroke-linecap="round"/>
        <path d="M${f1.x - 34} ${f1.y - 6} A40 40 0 0 1 ${f1.x + 34} ${f1.y - 6}" fill="none" stroke="#ff9a6a" stroke-width="3" stroke-linecap="round" stroke-dasharray="4 6"/></svg>` +
      tagAt(
        ctx,
        w.glass.g.position.clone().add(new THREE.Vector3(-0.1, 0.34, 0)),
        `Called <b>×2</b> glass`,
        "gold",
      ) +
      tagAt(ctx, w.bks.position.clone().add(new THREE.Vector3(0, 0.45, 0)), `<b>+5</b>`) +
      tagAt(ctx, w.fan.g.position.clone().add(new THREE.Vector3(0.0, 0.95, 0)), `<b>+15</b>`);
    out.controls = controls(
      ["No call", "Glass", "Fan"],
      1,
      "Short guide: read the shelf’s slide yourself",
    );
    out.header = { score: 70, frac: 0.55, sub: "Practice, Hard" };
    return out;
  }

  if (lv === "expert") {
    const c = setupC(w);
    w.crt.visible = true;
    w.crt.position.set(0.0, 0, -2.3);
    w.bk.g.position.set(0.0, 0.17, -2.3);
    w.glass.g.visible = true;
    w.glass.g.position.set(-0.75, 1.5, -2.7);
    w.glass.g.rotation.set(0, 0.4, -0.25);
    w.ball.position.copy(START);
    setGuide(w, c, 0.02, 0.16, 4);
    markCall(ctx, w, w.pad.position.clone().add(new THREE.Vector3(0.05, 0.08, 0.05)));
    const b1 = ctx.project(w.crt.position.clone().add(new THREE.Vector3(0, -0.02, 0.4)));
    out.world =
      hud(pill(`Throw <b>8</b> of 10`), pill(`Calls only`)) +
      `<svg class="gesture" style="left:0;top:0" width="1" height="1"><path d="M${b1.x - 60} ${b1.y + 14} L${b1.x + 60} ${b1.y + 14}" stroke="#ff9a6a" stroke-width="4" stroke-linecap="round"/><path d="M${b1.x + 60} ${b1.y + 14} l-10 -8 M${b1.x + 60} ${b1.y + 14} l-10 8 M${b1.x - 60} ${b1.y + 14} l10 -8 M${b1.x - 60} ${b1.y + 14} l10 8" stroke="#ff9a6a" stroke-width="4" stroke-linecap="round"/></svg>` +
      tagAt(
        ctx,
        w.crt.position.clone().add(new THREE.Vector3(0, -0.05, 0.75)),
        `<span style="color:#ff9a6a">Rolling cart</span>`,
      ) +
      tagAt(ctx, w.glass.g.position.clone().add(new THREE.Vector3(0.0, 0.3, 0)), `<b>×2</b>`) +
      tagAt(
        ctx,
        w.fan.g.position.clone().add(new THREE.Vector3(0.0, 0.72, 0)),
        `Called <b>+15</b>`,
        "gold",
      ) +
      tagAt(
        ctx,
        w.pad.position.clone().add(new THREE.Vector3(0, 0.55, 0)),
        `Then <b>+10</b>`,
        "gold",
      );
    out.controls = controls(
      ["Fan", "Glass", "Fan + pad"],
      2,
      "Combo called: fan then pad, then the cart",
    );
    out.header = { score: 96, frac: 0.36, sub: "Practice, Expert" };
    return out;
  }

  if (frame === "clip") {
    // 0–0.7 drag back; 0.7–2.5 flight off the glass into the bucket; 3.4–4.1 drag; 4.1–6.2 fan shot; 6.2–8 celebrate.
    const ease = (x) => {
      const c = Math.max(0, Math.min(1, x));
      return c * c * (3 - 2 * c);
    };
    let html = "";
    let score = 44;
    if (t < 3.3) {
      const c = setupB(w);
      if (t < 1.75) markCall(ctx, w, new THREE.Vector3(0.6, 1.68, -2.45));
      if (t < 0.7) {
        const k = t / 0.7;
        const p = ctx.project(START);
        w.ball.position.copy(START).add(new THREE.Vector3(0.03 * k, -0.1 * k, 0.1 * k));
        html += `<svg class="gesture" style="left:0;top:0" width="1" height="1"><path d="M${p.x} ${p.y} L${p.x + 20 * k} ${p.y + 110 * k}" stroke="#EEF2FF" stroke-width="4" stroke-linecap="round" stroke-dasharray="2 10"/><circle cx="${p.x + 20 * k}" cy="${p.y + 110 * k}" r="20" fill="rgba(238,242,255,0.18)" stroke="#EEF2FF" stroke-width="2.5"/><circle cx="${p.x + 20 * k}" cy="${p.y + 110 * k}" r="8" fill="#EEF2FF"/></svg>`;
        setGuide(w, c, 0.02, 0.3, 7);
      } else {
        const u = Math.min(1, ease((t - 0.7) / 1.8));
        w.ball.position.copy(c.getPoint(u * 0.98));
        if (u > 0.03) setTrail(w, c, Math.max(0, u - 0.3), u * 0.98 - 0.005);
        if (u > 0.5)
          html += tagAt(
            ctx,
            w.glass.g.position.clone().add(new THREE.Vector3(0.05, 0.3, 0)),
            `<b class="cy">×2</b> bank`,
          );
        if (u >= 1) {
          score = 74;
          html += tagAt(ctx, bucketTag(), `<b>+27</b>`, "gold");
          w.glass.crack.visible = true;
        }
      }
      html += tagAt(
        ctx,
        w.bks.position.clone().add(new THREE.Vector3(0, 0.5, 0)),
        `<b>+5</b> books`,
      );
      out.controls = controls(["No call", "Glass", "Books"], 1, "Called: the glass shelf");
    } else {
      score = 74;
      const c = setupC(w);
      w.fan.blades.rotation.z = t * 25;
      if (t < 5.6)
        markCall(ctx, w, w.fan.g.position.clone().add(new THREE.Vector3(-0.12, 0.36, 0.05)), 0.9);
      if (t < 4.1) {
        const k = (t - 3.3) / 0.8;
        const p = ctx.project(START);
        w.ball.position.copy(START);
        html += `<svg class="gesture" style="left:0;top:0" width="1" height="1"><path d="M${p.x} ${p.y} L${p.x - 25 * k} ${p.y + 100 * k}" stroke="#EEF2FF" stroke-width="4" stroke-linecap="round" stroke-dasharray="2 10"/><circle cx="${p.x - 25 * k}" cy="${p.y + 100 * k}" r="20" fill="rgba(238,242,255,0.18)" stroke="#EEF2FF" stroke-width="2.5"/><circle cx="${p.x - 25 * k}" cy="${p.y + 100 * k}" r="8" fill="#EEF2FF"/></svg>`;
      } else {
        const u = Math.min(1, ease((t - 4.1) / 2.0));
        w.ball.position.copy(c.getPoint(u * 0.98));
        if (u > 0.03) setTrail(w, c, Math.max(0, u - 0.3), u * 0.98 - 0.005);
        if (u > 0.55 && u < 1)
          html += tagAt(
            ctx,
            w.windLines.position.clone().add(new THREE.Vector3(0.05, -0.12, 0.2)),
            `<span class="cy">Push</span>`,
          );
        if (u >= 1) {
          score = 96;
          html += tagAt(ctx, bucketTag(), `<b>+25</b>`, "gold");
          w.sparks.visible = true;
          w.sparks.position.copy(w.bk.g.position);
          w.sparks.scale.setScalar(Math.min(1, (t - 6.1) * 1.5));
        }
      }
      html += tagAt(
        ctx,
        w.fan.g.position.clone().add(new THREE.Vector3(0.0, 0.7, 0)),
        `<b>+15</b> fan`,
      );
      out.controls = controls(["No call", "Fan", "Pad"], 1, "Called: the fan");
    }
    out.world =
      hud(
        pill(`Throw <b>${t < 3.3 ? 4 : 5}</b> of 10`),
        pill(`Called <b class="gd">${t < 3.3 ? "glass" : "fan"}</b>`),
      ) + html;
    out.header = { score, frac: 0.72 - t * 0.012 };
    return out;
  }
  return out;
}

game.setup = setup;
game.pose = pose;
export default game;

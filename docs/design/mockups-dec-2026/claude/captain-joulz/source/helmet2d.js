// Captain Joulz's helmet, drawn flat from four sides: the smooth-domed soldier's helmet with the deep visor, laid shape for shape over the 3D one (helmets_soldier.py, "s2").
// Units: the 3D close-up at 1,000 px a unit, 700 x 600, his head's centre at 350, 270. The front and the three-quarter are in soldier2d.js; the side and the back are here.
import { cel, poly, curve } from "./captain2d.js";
import { headFront, headQuarter } from "./soldier2d.js";
const TAU = Math.PI * 2, INK = "#05060A", CYAN = "#35E6FF";
const ARMOUR = { base: "#2B313B", shade: "#161A20", light: "#8592A3" }, HEAVY = { base: "#39424F", shade: "#1D232B", light: "#A9B5C4" }, SHELL = { base: "#232831", shade: "#11141A", light: "#C9D4E0" };
const line = (g, p, w, c) => { g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.lineWidth = w; g.strokeStyle = c; g.lineCap = "round"; g.lineJoin = "round"; g.stroke(); };
const fill = (g, P, c, a = 1) => { g.save(); g.globalAlpha = a; g.fillStyle = c; g.fill(P); g.restore(); };
const inside = (g, P, fn) => { g.save(); g.clip(P); fn(); g.restore(); };
const ring = (x, y, r) => { const p = new Path2D(); p.arc(x, y, r, 0, TAU); return p; };

function headSide(g, { k = 1, plain = false } = {}) {
  const shell = curve([[193, 250], [198, 200], [216, 158], [254, 131], [310, 121], [365, 121], [412, 129], [452, 148], [476, 176], [486, 210, 1], [490, 330, 1], [330, 400, 1], [268, 384], [218, 356], [202, 316]]);
  const band = poly([[350, 202], [385, 198], [482, 191], [490, 188], [497, 214], [462, 221], [400, 226], [350, 229]]), side = poly([[310, 236], [417, 236], [414, 328], [396, 361], [334, 361], [294, 324], [294, 252]]);
  const jaw = poly([[424, 250], [424, 366], [336, 372], [336, 402], [462, 408], [482, 384], [495, 350], [489, 336], [470, 326]]), chin = poly([[486, 340], [496, 350], [488, 378], [468, 404], [456, 408], [470, 380]]);
  g.lineWidth = 20 * k; g.lineJoin = "round"; g.strokeStyle = INK; for (const p of [shell, band, jaw]) g.stroke(p);
  cel(g, shell, SHELL, { ink: 0, ds: 12, dl: 8 }); fill(g, curve([[231, 184], [240, 160], [288, 141], [340, 139], [378, 148], [372, 162], [320, 172], [252, 198]]), "#59646F"); if (!plain) line(g, [[203, 254], [240, 260], [284, 262]], 2.6, INK);
  cel(g, jaw, HEAVY, { ink: 3.2 * k, ds: 0, dl: 0 }); inside(g, jaw, () => { fill(g, poly([[330, 380], [430, 384], [446, 372], [500, 376], [500, 420], [330, 420]]), HEAVY.shade); line(g, [[338, 376], [424, 378], [436, 366], [433, 296]], 6, HEAVY.light); });
  for (const [x, y] of [[446, 338], [455, 351], [465, 363]]) { fill(g, ring(x, y, plain ? 7.6 : 6.6), "#5B6675"); fill(g, ring(x, y - 0.8, plain ? 6.6 : 5.4), "#07080C"); }
  cel(g, chin, HEAVY, { ink: 2.8 * k, ds: 0, dl: 0 }); line(g, [[491, 350], [484, 376], [466, 401]], 4.5, HEAVY.light);
  const pane = [[424, 246], [440, 235], [466, 232], [490, 226], [491, 270], [490, 300], [485, 332], [470, 318], [444, 292], [426, 270]], P = poly(pane);
  g.lineWidth = 15 * k; g.strokeStyle = INK; g.stroke(P); g.save(); g.shadowColor = CYAN; g.shadowBlur = 34; g.globalAlpha = 0.9; g.fillStyle = "#4FE4FF"; g.fill(P); g.fill(P); g.restore();
  g.fillStyle = "#5BEAFF"; g.fill(P); inside(g, P, () => { fill(g, poly([[420, 220], [500, 210], [500, 246], [420, 254]]), "#2CC4F4"); fill(g, poly([[438, 220], [462, 220], [488, 340], [470, 340]]), "#FFFFFF", 0.62); fill(g, poly([[470, 220], [477, 220], [496, 310], [492, 320]]), "#FFFFFF", 0.62); });
  cel(g, side, ARMOUR, { ink: 3.2 * k, ds: 0, dl: 0 }); g.lineJoin = "round"; g.lineWidth = 4.4; g.strokeStyle = ARMOUR.light; g.stroke(poly([[311, 238.6], [414, 238.6], [411.6, 327], [394.6, 358.4], [335, 358.4], [296.6, 323], [296.6, 253]]));
  cel(g, ring(355, 295, 23), ARMOUR, { ink: 3 * k, ds: 0, dl: 0 }); g.lineWidth = 4; g.strokeStyle = ARMOUR.light; g.stroke(ring(355, 295, 21));
  cel(g, band, HEAVY, { ink: 3.2 * k, ds: 0, dl: 0 }); inside(g, band, () => { line(g, [[352, 230], [352, 204], [400, 200], [488, 192]], 7, HEAVY.light); line(g, [[350, 228], [400, 225], [462, 220], [497, 213]], 3, "#6D7A8A"); });
  g.save(); g.shadowColor = CYAN; g.shadowBlur = 12; line(g, [[451, 143], [465, 154], [476, 169]], 4.4, CYAN); g.restore(); // the forehead bolt, edge on
}

function headBack(g, { k = 1, plain = false } = {}) {
  g.save(); g.translate(350, 0); const M = (p) => p.map(([x, y, c]) => [-x, y, c]), two = (p) => [...p, ...M(p).filter(([x]) => x).reverse()], both = (fn) => [1, -1].forEach((s) => fn((p) => (s > 0 ? p : M(p))));
  const shell = curve(two([[0, 116], [48, 121], [90, 142], [115, 178], [125, 220], [127, 290], [120, 340], [98, 374, 1], [60, 390], [0, 396]])), plate = [[118, 236], [134, 236], [143, 252], [142, 324], [130, 350], [118, 356]], ear = [[140, 274], [147, 280], [147, 310], [140, 316]], lip = [[118, 200], [132, 200], [133, 226], [118, 228]];
  g.lineWidth = 20 * k; g.lineJoin = "round"; g.strokeStyle = INK; g.stroke(shell); both((m) => [plate, ear, lip].forEach((p) => g.stroke(poly(m(p)))));
  both((m) => { cel(g, poly(m(ear)), ARMOUR, { ink: 2.4 * k, ds: 3, dl: 2 }); cel(g, poly(m(plate)), ARMOUR, { ink: 3.2 * k, ds: 4, dl: 4 }); cel(g, poly(m(lip)), HEAVY, { ink: 3 * k, ds: 3, dl: 4 }); });
  cel(g, shell, SHELL, { ink: 3.2 * k, ds: 15, dl: 8 }); fill(g, curve([[-94, 188], [-86, 158], [-46, 140], [14, 142], [42, 156], [18, 176], [-34, 194], [-74, 204]]), "#59646F");
  if (!plain) { both((m) => line(g, m([[50, 124], [57, 180], [58, 250]]), 2.6, INK)); line(g, [[-124, 246], [-60, 254], [0, 256], [60, 254], [124, 246]], 2.6, INK); }
  fill(g, curve([[-70, 368], [0, 374], [70, 368], [46, 383], [0, 387], [-46, 383]]), "#4A545F"); g.restore();
}

// each picture was drawn over a head already leaning a little: that lean, in radians, is taken off before his own is put on
const DEG = Math.PI / 180;
export const HELMET = {
  quarter: [-3.8 * DEG, (g, o) => headQuarter(g, "s2", o)], front: [0, (g, o) => headFront(g, "s2", o)],
  side: [1.0 * DEG, headSide], back: [0, headBack],
};

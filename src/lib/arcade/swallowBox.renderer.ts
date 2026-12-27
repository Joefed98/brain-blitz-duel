/** Swallow the Sun's performance box (display only): the black hole, 304 px across, with bands of light winding round it (the mockup's). Painted once. */
import { additive, glow, hash, TAU, type Ctx } from "./joulzArt.renderer";
import { neonRing } from "./spaceArt.renderer";

/** The picture's side; the hole is in its middle. */
export const SWALLOW_BOX_ART = 460;
const R = 152;

export function paintSwallowBox(c: Ctx): void {
  const m = SWALLOW_BOX_ART / 2;
  c.save();
  additive(c, true);
  glow(c, m, m, m, [255, 150, 30], 1);
  glow(c, m, m, m * 0.86, [255, 206, 110], 0.7);
  c.lineCap = "round";
  for (let q = 0; q < 240; q++) {
    const a = hash(q, 1) * TAU;
    const r = R + 6 + hash(q, 2) ** 2 * 62;
    const long = 0.4 + hash(q, 3) * 1.3;
    c.strokeStyle = ["rgba(255,176,64,", "rgba(255,122,42,", "rgba(255,240,176,", "rgba(255,84,30,"][q % 4] + (0.12 + hash(q, 4) * 0.34).toFixed(3) + ")";
    c.lineWidth = 0.8 + hash(q, 5) * 5;
    c.beginPath();
    for (let i = 0; i <= 16; i++) {
      const t = i / 16;
      const d = r * (1 - 0.05 * t);
      const x = m + Math.cos(a + long * t) * d;
      const y = m + Math.sin(a + long * t) * d;
      if (i) c.lineTo(x, y);
      else c.moveTo(x, y);
    }
    c.stroke();
  }
  neonRing(c, m, m, R + 4, 5, [255, 206, 110], 1);
  neonRing(c, m, m, R + 24, 2, [255, 122, 42], 0.6);
  additive(c, false);
  c.fillStyle = "#0A0301";
  c.beginPath();
  c.arc(m, m, R, 0, TAU);
  c.fill();
  c.restore();
}

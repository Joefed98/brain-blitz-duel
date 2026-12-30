import { type Idea, type Key, type Scene, thumb, seg, lerp, smooth, P } from "../kit";
import { baize, count, deal, face, lay, slot } from "../cards";
import { card } from "../cards";

// ---------------------------------------------------------------- A: two hands, one throw
const AW = 92, AH = 130, TOP = 176, BOT = 640, MIDY = 408, MID = { x: 149, y: MIDY, z: 50 };
const two: Key[] = [
  { t: 0, to: { ...lay("C4 C5 C6 D11 S11 C11 H9 D2", AW, 42, TOP), ...lay("H7 H8 D1 D3 D4 H11 S9", AW, 46, BOT), C4: { ...lay("C4 C5 C6 D11 S11 C11 H9 D2", AW, 42, TOP).C4, glow: 1 }, C5: { ...lay("C4 C5 C6 D11 S11 C11 H9 D2", AW, 42, TOP).C5, glow: 1 }, C6: { ...lay("C4 C5 C6 D11 S11 C11 H9 D2", AW, 42, TOP).C6, glow: 1 } } },
  { t: 0.15, ms: 250, to: { D11: { glow: 1 }, S11: { glow: 1 }, C11: { glow: 1 } } },
  { t: 0.7, ms: 380, arc: -10, to: { H9: MID } },
  { t: 0.95, ms: 300, to: lay("C4 C5 C6 D11 S11 C11 D2", AW, 46, TOP) },
  { t: 1.55, ms: 420, arc: 10, to: { ...lay("H7 H8 H9 D1 D3 D4 H11 S9", AW, 42, BOT), H7: { ...lay("H7 H8 H9 D1 D3 D4 H11 S9", AW, 42, BOT).H7, glow: 1 }, H8: { ...lay("H7 H8 H9 D1 D3 D4 H11 S9", AW, 42, BOT).H8, glow: 1 }, H9: { ...lay("H7 H8 H9 D1 D3 D4 H11 S9", AW, 42, BOT).H9, glow: 1 } } },
  { t: 2.3, ms: 380, arc: 10, to: { H11: { ...MID, z: 51 } } },
  { t: 2.5, ms: 300, to: lay("H7 H8 H9 D1 D3 D4 S9", AW, 46, BOT) },
  { t: 3.0, ms: 420, arc: -10, to: lay("C4 C5 C6 D11 S11 C11 H11 D2", AW, 42, TOP) },
  { t: 3.25, ms: 200, to: { H11: { glow: 1 } } },
  { t: 3.65, ms: 380, to: { D2: { ...MID, z: 52 } } },
  { t: 3.85, ms: 300, to: lay("C4 C5 C6 D11 S11 C11 H11", AW, 46, TOP) },
  { t: 4.35, ms: 420, to: lay("H7 H8 H9 D1 D2 D3 D4 S9", AW, 42, BOT) },
  { t: 4.7, ms: 200, to: { D1: { glow: 1 }, D2: { glow: 1 }, D3: { glow: 1 }, D4: { glow: 1 } } },
  { t: 5.05, ms: 380, to: { S9: { ...MID, z: 53 } } },
  { t: 5.3, ms: 500, to: lay("H7 H8 H9 D1 D2 D3 D4", AW, 46, BOT - 24) },
  { t: 5.3, ms: 500, to: lay("C4 C5 C6 D11 S11 C11 H11", AW, 46, TOP + 24) },
];
const A: Idea = {
  from: 1, secs: 6.6, at: [0.55, 1.4, 2.25, 3.55, 4.95, 6.3], score: (t) => (t < 2 ? 60 : t < 3.3 ? 90 : t < 4.7 ? 100 : t < 5.4 ? 140 : 200),
  draw: (e) => {
    baize(e);
    const g = e.g;
    for (let i = 3; i > 0; i--) face(g, "back", { x: 280, y: 18 + i * 2 }, 78, 110);
    face(g, "back", { x: 280, y: 18 }, 78, 110);
    const turn = e.t < 0.7 ? 5 : e.t < 2.3 ? 6 : e.t < 3.65 ? 7 : e.t < 5.05 ? 8 : 9;
    count(g, String(turn), 67, 58, 37, 60); count(g, "/ 9", 67, 87, 18, 60);
    slot(g, MID.x, MID.y, AW, AH);
    deal(e, two, AW, AH);
    const taps: [number, number, number][] = [[0.62, 300, TOP + 60], [1.45, 195, MIDY + 65], [2.2, 295, BOT + 60], [2.95, 195, MIDY + 65], [3.55, 345, TOP + 60], [4.28, 195, MIDY + 65], [4.95, 345, BOT + 60]];
    for (const [t, x, y] of taps) { const k = Math.abs(e.t - t); if (k < 0.2) thumb(e.o, x, y + 52, k < 0.1 ? 1 : 0.3, { a: 1 - k * 3 }); }
  },
};

// ---------------------------------------------------------------- B: dive the pile
const BW = 88, BH = 124, FY = 42, fan = (i: number, more = {}) => ({ x: 118 + i * 45, y: FY, z: i, ...more });
const R1 = 206, R2 = 400, R3 = 612;
const dive: Key[] = [
  { t: 0, to: { H8: fan(0), C12: fan(1), D5: fan(2), H9: fan(3), S2: fan(4), ...lay("H7 H10 S5 C5", BW, 70, 330), ...lay("S12 D13 C3", BW, 70, 540) } },
  { t: 0.5, ms: 260, to: { H8: { y: FY + 12, glow: 1 }, C12: { y: FY + 12 }, D5: { y: FY + 12 }, H9: { y: FY + 12 }, S2: { y: FY + 12 } } },
  { t: 1.25, ms: 520, gap: 0.05, arc: 20, to: { S2: lay("C12 S12 D13 C3 S2", BW, 70, R3).S2!, H9: { ...lay("H7 H8 H9 H10", BW, 78, R1).H9!, glow: 0 }, D5: lay("S5 C5 D5", BW, 78, R2).D5!, C12: lay("C12 S12 D13 C3 S2", BW, 70, R3).C12!, H8: lay("H7 H8 H9 H10", BW, 78, R1).H8! } },
  { t: 1.3, ms: 520, to: { H7: lay("H7 H8 H9 H10", BW, 78, R1).H7!, H10: lay("H7 H8 H9 H10", BW, 78, R1).H10!, S5: lay("S5 C5 D5", BW, 78, R2).S5!, C5: lay("S5 C5 D5", BW, 78, R2).C5!, S12: lay("C12 S12 D13 C3 S2", BW, 70, R3).S12!, D13: lay("C12 S12 D13 C3 S2", BW, 70, R3).D13!, C3: lay("C12 S12 D13 C3 S2", BW, 70, R3).C3! } },
  { t: 2.05, ms: 250, to: { H7: { glow: 1 }, H8: { glow: 1 }, H9: { glow: 1 }, H10: { glow: 1 }, S5: { glow: 1 }, C5: { glow: 1 }, D5: { glow: 1 } } },
  { t: 2.7, ms: 380, to: { S2: fan(0) } },
  { t: 2.75, ms: 300, to: lay("C12 S12 D13 C3", BW, 74, R3) },
  { t: 3.2, ms: 380, to: { C3: fan(1) } },
  { t: 3.25, ms: 300, to: lay("C12 S12 D13", BW, 78, R3) },
  { t: 3.7, ms: 420, to: { D12: { ...lay("C12 S12 D12 D13", BW, 74, R3).D12!, down: 0 }, C12: lay("C12 S12 D12 D13", BW, 74, R3).C12!, S12: lay("C12 S12 D12 D13", BW, 74, R3).S12!, D13: lay("C12 S12 D12 D13", BW, 74, R3).D13! } },
  { t: 4.3, ms: 380, to: { D13: fan(2) } },
  { t: 4.55, ms: 350, to: { ...lay("C12 S12 D12", BW, 78, R3), C12: { ...lay("C12 S12 D12", BW, 78, R3).C12, glow: 1 }, S12: { ...lay("C12 S12 D12", BW, 78, R3).S12, glow: 1 }, D12: { ...lay("C12 S12 D12", BW, 78, R3).D12, glow: 1 } } },
];
dive[0]!.to.D12 = { x: 14, y: FY, down: 1, a: 1, z: -1 };
const B: Idea = {
  from: 1, secs: 5.8, at: [0.1, 0.95, 1.62, 2.55, 4.15, 5.5], score: (t) => (t < 2.1 ? 0 : t < 4.6 ? 98 : 200),
  draw: (e) => {
    baize(e);
    const g = e.g;
    for (let i = 3; i > 0; i--) face(g, "back", { x: 14, y: FY + i * 2.4 }, BW, BH);
    deal(e, dive, BW, BH);
    if (e.t < 3.7) face(g, "back", { x: 14, y: FY }, BW, BH);
    const turn = e.t < 2.7 ? 4 : e.t < 3.2 ? 5 : e.t < 4.3 ? 6 : 7;
    count(g, `${turn}`, 40, FY + BH + 24, 22, 40); count(g, "/ 9", 72, FY + BH + 26, 14, 40);
    if (e.t < 1.25) { const k = smooth(seg(e.t, 0.35, 0.6)); thumb(e.o, 138, 52 + lerp(200, 128, k), k); }
    for (const [t, x, y] of [[2.62, 336, R3 + 80], [3.12, 300, R3 + 80], [3.62, 58, FY + 80], [4.22, 300, R3 + 80]] as const) { const k = Math.abs(e.t - t); if (k < 0.2) thumb(e.o, x, y + 52, 1, { a: 1 - k * 3 }); }
  },
};

// ---------------------------------------------------------------- C: three cards ahead
const CW = 100, CH = 141, QY = 112, q = (i: number) => ({ x: 146 + [0, 5, 10][i]!, y: QY - [0, 34, 65][i]!, w: [84, 74, 64][i]!, h: [118, 104, 90][i]!, z: 10 - i, shade: [0, 0.2, 0.4][i]!, down: 0, a: 1 });
const PILE = { x: 282, y: QY, w: 84, h: 118 };
const ahead: Key[] = [
  { t: 0, to: { S1: { ...PILE, z: 0 }, C8: { ...PILE, z: 1 }, C9: q(0), H4: q(1), S13: q(2), S3: { x: 24, y: QY, w: 84, h: 118, down: 1, z: 0 }, ...lay("C6 C7 S4 D4", CW, 84, 290), ...lay("D10 H12 C2", CW, 84, 520) } },
  { t: 0.8, ms: 420, to: { ...lay("C6 C7 C8", CW, 84, 290), C8: { ...lay("C6 C7 C8", CW, 84, 290).C8, w: CW, h: CH, z: 3 }, ...lay("S4 D4 D10 H12 C2", CW, 68, 520) } },
  { t: 1.2, ms: 200, to: { C6: { glow: 1 }, C7: { glow: 1 }, C8: { glow: 1 } } },
  { t: 1.6, ms: 380, to: { H12: { ...PILE, z: 2 } } }, { t: 1.7, ms: 300, to: lay("S4 D4 D10 C2", CW, 84, 520) },
  { t: 2.2, ms: 420, to: { ...lay("C6 C7 C8 C9", CW, 84, 290), C9: { ...lay("C6 C7 C8 C9", CW, 84, 290).C9, w: CW, h: CH, z: 4 } } },
  { t: 2.45, ms: 350, to: { H4: q(0), S13: q(1), S3: q(2) } }, { t: 2.6, ms: 200, to: { C9: { glow: 1 } } },
  { t: 3.0, ms: 380, to: { D10: { ...PILE, z: 3 } } }, { t: 3.1, ms: 300, to: lay("S4 D4 C2", CW, 84, 520) },
  { t: 3.6, ms: 420, to: { ...lay("S4 D4 H4 C2", CW, 84, 520), H4: { ...lay("S4 D4 H4 C2", CW, 84, 520).H4, w: CW, h: CH, z: 3 } } },
  { t: 3.9, ms: 350, to: { S13: q(0), S3: q(1) } },
  { t: 4.3, ms: 380, to: { C2: { ...PILE, z: 4 } } },
  { t: 4.6, ms: 350, to: { ...lay("S4 D4 H4", CW, 84, 520), S4: { ...lay("S4 D4 H4", CW, 84, 520).S4, glow: 1 }, D4: { ...lay("S4 D4 H4", CW, 84, 520).D4, glow: 1 }, H4: { ...lay("S4 D4 H4", CW, 84, 520).H4, glow: 1 } } },
];
const Cc: Idea = {
  from: 1, secs: 5.8, at: [0.3, 1.5, 2.9, 4.2, 5.4], score: (t) => (t < 1.2 ? 0 : t < 2.6 ? 60 : t < 4.6 ? 80 : 200),
  draw: (e) => {
    baize(e);
    const g = e.g;
    for (let i = 3; i >= 0; i--) face(g, "back", { x: 24, y: QY + i * 2.4 }, 84, 118);
    deal(e, ahead, CW, CH);
    const turn = e.t < 1.6 ? 1 : e.t < 3 ? 2 : 3;
    count(g, `${turn} / 3`, 66, QY - 30, 22, 80);
    for (const [t, x, y] of [[0.72, 332, QY + 70], [1.52, 263, 610], [2.12, 188, QY + 70], [2.92, 279, 610], [3.52, 188, QY + 70], [4.22, 321, 610]] as const) { const k = Math.abs(e.t - t); if (k < 0.2) thumb(e.o, x, y + 52, 1, { a: 1 - k * 3 }); }
  },
};
export default { a: A, b: B, c: Cc } satisfies Scene;

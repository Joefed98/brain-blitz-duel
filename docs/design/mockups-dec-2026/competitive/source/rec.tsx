/** Real footage: a frame of a real game screen (footage.ts), found by the moment it shows. Tall phones have 30 frames a second, short ones a frame a second. */
import type { CSSProperties } from "react";
import RUNS from "./runs.json";
export const small = () => innerHeight < 700;
const frame = (id: string, ms: number) => { const s = small() && !id.startsWith("flow-a") && !id.startsWith("flow-b"); const i = s ? Math.max(0, Math.min(7, Math.round(ms / 1000) - 1)) : Math.max(0, Math.min(239, Math.round(ms / 33.333) - 1)); return `/rec/${s ? "s-" : ""}${id}/${String(i).padStart(4, "0")}.jpg`; };
const Hs: Record<string, number> = { "596": 443, "776": 599, "648": 495, "746": 569, "716": 563 };
/** `id` names the tall recording; the short phone's own is used on a short phone. */
export const Rec = ({ id, ms, style }: { id: string; ms: number; style?: CSSProperties }) => { const h = id.split("-").pop()!, sid = small() && !id.startsWith("flow-a") && !id.startsWith("flow-b") ? id.replace(/\d+$/, String(Hs[h])) : id; return <img className="rec" src={frame(sid, ms)} alt="" style={style} decoding="sync" />; };
/** The puzzle's board, cut from its screen to fill w × h whole. */
export const Board = ({ id, ms, w, h, top }: { id: string; ms: number; w: number; h: number; /** The first row of the picture to show; left out, the board is centred. */ top?: number }) => { const k = Math.min(w / 382, h / 594); return <div className="brd" style={{ width: w, height: h }}><img className="rec" src={frame(id, ms)} alt="" decoding="sync" style={{ position: "absolute", width: 382 * k, height: 776 * k, left: (w - 382 * k) / 2, top: top === undefined ? -86 * k + (h - 594 * k) / 2 : -top * k }} /></div>; };
const FROM: Record<string, number> = { breaker: 1500, racing: 2400 };
const R = RUNS.runs as Record<string, { score: number[]; lives: number[] }>;
export const live = (run: string, ms: number, from = FROM[run.split("-")[0]!]!) => { const i = Math.round((from + ms * 0.06) / 6), r = R[run]!; return { score: r.score[Math.min(i, r.score.length - 1)]!, lives: r.lives[Math.min(i, r.lives.length - 1)]! }; };

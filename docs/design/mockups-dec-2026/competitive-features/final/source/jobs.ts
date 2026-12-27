import type { Job } from "../../source/jobs";
const one = (k: string, base = "bare", o?: Record<string, unknown>): Job => ({ id: k, page: k, base, ...(o ? { o } : {}) });
const P: Record<number, string[]> = { 1: ["a", "b", "c", "s1", "s2", "s3", "s4"], 2: ["a", "b"], 3: ["a", "b", "c", "d", "e"], 4: ["a", "b", "c", "d"] };
export const JOBS: Job[] = [...[1, 2, 3, 4].flatMap((f) => [...P[f]!.map((d) => one(`${f}${d}`)), one(`${f}home`, "home"), one(`${f}career`, f === 2 ? "bare" : "career"), one(`${f}report`)]), { ...one("all"), tall: true },
  ...["spark", "charge", "volt", "surge", "storm", "lightning", "top500"].map((t) => ({ ...one(`tier-${t}`, "bare", { t }), page: "tier" }))];

import type { Job } from "../../source/jobs";
const one = (k: string, base = "bare", o?: Record<string, unknown>): Job => ({ id: k, page: k, base, ...(o ? { o } : {}) });
export const JOBS: Job[] = [...[1, 2, 3, 4].flatMap((f) => [...(f === 3 ? ["a", "b", "c", "d"] : f === 4 ? ["a", "b", "c"] : ["a", "b"]).map((d) => one(`${f}${d}`)), one(`${f}home`, "home"), one(`${f}career`, f === 2 ? "bare" : "career"), one(`${f}report`)]), { ...one("all"), tall: true },
  ...["spark", "charge", "surge", "storm", "lightning", "top500"].map((t) => ({ ...one(`ground-${t}`, "bare", { t }), page: "ground" })), { ...one("ground-storm-fixed", "bare", { t: "storm", fixed: true }), page: "ground" }];

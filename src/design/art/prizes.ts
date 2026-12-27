import type { TournamentKind } from "@/lib/tournaments/rules";

export { prizeUrl } from "./prizeUrl";

export type MedalFamily = "flight" | "orbit" | "velocity" | "regalia";
export type CupFamily = Exclude<MedalFamily, "velocity">;
export type PodiumFamily = Exclude<MedalFamily, "orbit">;

/** Presentation only. The event supplies the earned metal and place. */
export const eventArt = {
  arena: { cup: "flight", medal: "velocity", podium: "velocity" },
  score_attack: { cup: "flight", medal: "flight", podium: "flight" },
  category_cup: { cup: "orbit", medal: "orbit", podium: "regalia" },
  championship: { cup: "regalia", medal: "regalia", podium: "regalia" },
} as const satisfies Record<TournamentKind, { cup: CupFamily; medal: MedalFamily; podium: PodiumFamily }>;

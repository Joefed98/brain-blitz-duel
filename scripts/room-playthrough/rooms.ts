/** The rooms the playthrough plays: who is in each, how they behave and what the followed phone does each round. */

/** How the followed phone (or the second phone) plays a round. `solve` plays the board by hand where a driver can. */
export type Play = "solve" | "fast" | "slow" | "half" | "idle";

export interface Bot {
  name: string;
  /** fast / slow finish; mixed; never sends an answer (phone on, nobody playing). */
  plays: "fast" | "slow" | "mixed" | "never";
  /** Taps Leave this many seconds into this round's play. */
  leaves?: { round: number; at: number };
  /** The phone dies (no heartbeats, no taps) in this round and comes back in a later one. */
  drops?: { round: number; at: number; backRound: number };
}

export interface RoomPlan {
  id: string;
  size: number;
  picks: string[];
  scoring: "placings" | "total";
  /** The followed phone creates the room on the Rooms page and starts it. */
  heroHosts: boolean;
  hero: { name: string; plays: Play[] };
  /** A second real phone in the room: closes its tab and opens the link again, and reloads in the middle of a round. */
  second?: { name: string; plays: Play[]; close?: { round: number; at: number; backRound: number; backPhase: string; backAt: number }; reload?: { round: number; at: number } };
  bots: Bot[];
  /** Somebody opens the room's link in this round's play. */
  lateRound?: number;
  /** After the podium: the host taps Play again, the late player joins, and a second game starts. */
  again?: { rounds: number; leaver: "second" };
}

export const ROOMS: Record<string, RoomPlan> = {
  "2": {
    id: "2",
    size: 2,
    picks: ["word", "number", "speed", "attention", "pattern", "logic"],
    scoring: "placings",
    heroHosts: true,
    hero: { name: "Ali", plays: ["solve", "slow", "half", "fast", "idle", "solve"] },
    second: {
      name: "Bo",
      plays: ["slow", "fast", "fast", "slow", "fast", "idle"],
      close: { round: 2, at: 8, backRound: 3, backPhase: "puzzle", backAt: 6 },
      reload: { round: 4, at: 5 },
    },
    bots: [],
    lateRound: 2,
    again: { rounds: 3, leaver: "second" },
  },
  "4": {
    id: "4",
    size: 4,
    picks: ["retro", "sports", "cards", "action", "strategy", "speed"],
    scoring: "total",
    heroHosts: false,
    hero: { name: "Mia", plays: ["fast", "solve", "slow", "idle", "fast", "slow"] },
    second: { name: "Theo", plays: ["slow", "slow", "fast", "fast", "slow", "fast"], close: { round: 3, at: 12, backRound: 3, backPhase: "result", backAt: 1 }, reload: { round: 5, at: 8 } },
    bots: [
      { name: "Host Hana", plays: "mixed" },
      { name: "Never Ned", plays: "never" },
    ],
    lateRound: 4,
  },
  "8": {
    id: "8",
    size: 8,
    picks: ["action", "strategy", "cards", "word", "number", "attention"],
    scoring: "placings",
    heroHosts: true,
    hero: { name: "Zara", plays: ["fast", "slow", "solve", "fast", "half", "solve"] },
    second: { name: "Omar", plays: ["fast", "idle", "slow", "fast", "fast", "slow"], close: { round: 4, at: 10, backRound: 5, backPhase: "intro", backAt: 2 }, reload: { round: 2, at: 6 } },
    bots: [
      { name: "Fast Freya", plays: "fast" },
      { name: "Slow Sol", plays: "slow" },
      { name: "Leaver Lee", plays: "fast", leaves: { round: 3, at: 7 } },
      { name: "Never Ned", plays: "never" },
      { name: "Dropper Dee", plays: "mixed", drops: { round: 2, at: 9, backRound: 4 } },
      { name: "Bartholomew-James", plays: "mixed" },
    ],
    lateRound: 3,
    again: { rounds: 3, leaver: "second" },
  },
  "16": {
    id: "16",
    size: 16,
    picks: ["word", "number", "speed", "attention", "pattern", "logic", "retro", "sports", "cards", "action", "strategy"],
    scoring: "placings",
    heroHosts: false,
    hero: { name: "Kit", plays: ["solve", "fast", "slow", "solve", "idle", "fast"] },
    second: { name: "Priya", plays: ["slow", "fast", "fast", "slow", "fast", "fast"], close: { round: 5, at: 6, backRound: 6, backPhase: "puzzle", backAt: 8 }, reload: { round: 1, at: 6 } },
    bots: [
      { name: "Host Hana", plays: "mixed" },
      { name: "Fast Freya", plays: "fast" },
      { name: "Fast Finn", plays: "fast" },
      { name: "Slow Sol", plays: "slow" },
      { name: "Slow Sam", plays: "slow" },
      { name: "Never Ned", plays: "never" },
      { name: "Never Nia", plays: "never" },
      { name: "Leaver Lee", plays: "fast", leaves: { round: 2, at: 6 } },
      { name: "Leaver Lou", plays: "slow", leaves: { round: 5, at: 12 } },
      { name: "Dropper Dee", plays: "mixed", drops: { round: 1, at: 9, backRound: 3 } },
      { name: "Dropper Dan", plays: "mixed", drops: { round: 4, at: 5, backRound: 6 } },
      { name: "Bartholomew-James", plays: "mixed" },
      { name: "Uma", plays: "mixed" },
      { name: "Vic", plays: "mixed" },
    ],
    lateRound: 2,
  },
};

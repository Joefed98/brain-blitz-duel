import { playCargo } from "../../cross-cargo-bands";
import { play, stampOf } from "../bands";
import { SKILL_OF, type Player } from "../lib";

/** Spacewalk: the cargo runner of scripts/cross-cargo-bands.ts. */
export const player: Player = (p, strength, level) => play(p, playCargo(p.seed, level, stampOf(p)!, SKILL_OF[strength], true));

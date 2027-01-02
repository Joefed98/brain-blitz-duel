import { versusAfter } from "../versus/after";
import { circuitSpec } from "./spec";

export const { Result, Replay } = versusAfter(circuitSpec);

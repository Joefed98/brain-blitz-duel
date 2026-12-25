/**
 * The server's own marking code, once the phone's own score is on (docs/offline-practice.md "The phone's own score").
 * This file is what it is while the switch is off, on the server, and in a check's own dev server: nothing. With the
 * switch on, phoneGradePlugin.ts writes the real code in its place in the phone's build. Load it only through phoneGrade.ts.
 */
import type { Marking } from "./phoneGrade";

export const gradeAnswer: Marking["gradeAnswer"] | null = null;
export const practiceTrustedMs: Marking["practiceTrustedMs"] | null = null;

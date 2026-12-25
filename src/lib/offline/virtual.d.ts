/** Written at build time by phoneGradePlugin.ts; null with the switch off and on the server. */
declare module "virtual:phone-grade" {
  export const gradeAnswer: import("./phoneGrade").Marking["gradeAnswer"] | null;
  export const practiceTrustedMs: import("./phoneGrade").Marking["practiceTrustedMs"] | null;
}

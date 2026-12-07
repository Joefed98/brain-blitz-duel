/** Lane D's moments: one file a group, so the four groups' pull requests never touch the same lines. */
import { GROUP1_MOMENTS } from "./group1";
import { GROUP2_MOMENTS } from "./group2";
import { GROUP3_MOMENTS } from "./group3";
import { GROUP4_MOMENTS } from "./group4";
import { DECISION_MOMENTS } from "./decisions";

export const MOMENT_SLOTS = { ...GROUP1_MOMENTS, ...GROUP2_MOMENTS, ...GROUP3_MOMENTS, ...GROUP4_MOMENTS, ...DECISION_MOMENTS };

import { useEffect, type ReactNode } from "react";

import { Count } from "./parts";
import type { Lesson } from "./useLesson";

export function useOver(lesson: Lesson, onOver: () => void): ReactNode {
  useEffect(() => {
    if (lesson.over) onOver();
  }, [lesson.over]); // eslint-disable-line react-hooks/exhaustive-deps
  return lesson.count === null ? null : <Count n={lesson.count} />;
}

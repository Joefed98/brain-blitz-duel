import type { HTMLAttributes, ReactNode } from "react";

import { podiumRender } from "./podiumArt";

/**
 * A podium step as the approved wide block (S5 lane E, PR C): the place's render (gold, silver, bronze) with its
 * recessed panel carrying `children` (the player's name and total), and any other direct children (the medal) laid
 * over it. Without a render it is today's flat step, panel and all, so nothing is lost. The block keeps its image's
 * proportions at any width; the panel's place in it is `--pod-*` (podium.css rules in room-screens.css).
 */
export function PodiumBlock({
  place,
  panel,
  className,
  children,
  ...rest
}: {
  place: 1 | 2 | 3;
  /** What the recessed panel holds. */
  panel?: ReactNode;
  className?: string;
  children?: ReactNode;
} & Omit<HTMLAttributes<HTMLDivElement>, "className" | "children">) {
  const render = podiumRender(place);
  return (
    <div
      {...rest}
      data-pod-block={place}
      data-pod-render={render ? "" : undefined}
      className={`pod-block${className ? ` ${className}` : ""}`}
      style={render ? { aspectRatio: `${render.width} / ${render.height}` } : undefined}
    >
      {render && (
        <img
          src={render.href}
          alt=""
          aria-hidden="true"
          width={render.width}
          height={render.height}
          decoding="async"
          draggable={false}
          className="pod-block-img"
        />
      )}
      <div className="pod-panel">{panel}</div>
      {children}
    </div>
  );
}

import type { SVGProps } from "react";

import { DIFFY_WORDMARK_PATH, DIFFY_WORDMARK_VIEWBOX } from "./diffyWordmarkPath";

export function DiffyWordmark(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      {...props}
      viewBox={`${DIFFY_WORDMARK_VIEWBOX.x} ${DIFFY_WORDMARK_VIEWBOX.y} ${DIFFY_WORDMARK_VIEWBOX.width} ${DIFFY_WORDMARK_VIEWBOX.height}`}
      xmlns="http://www.w3.org/2000/svg"
    >
      <path d={DIFFY_WORDMARK_PATH} fill="currentColor" />
    </svg>
  );
}

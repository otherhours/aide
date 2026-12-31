import type { SVGProps } from "react";

import { PLATY_WORDMARK_PATH, PLATY_WORDMARK_VIEWBOX } from "./platyWordmarkPath";

export function PlatyWordmark(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      {...props}
      viewBox={`${PLATY_WORDMARK_VIEWBOX.x} ${PLATY_WORDMARK_VIEWBOX.y} ${PLATY_WORDMARK_VIEWBOX.width} ${PLATY_WORDMARK_VIEWBOX.height}`}
      xmlns="http://www.w3.org/2000/svg"
    >
      <path d={PLATY_WORDMARK_PATH} fill="currentColor" />
    </svg>
  );
}

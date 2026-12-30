import type { SVGProps } from "react";

import { AIDE_WORDMARK_PATH, AIDE_WORDMARK_VIEWBOX } from "./aideWordmarkPath";

export function AideWordmark(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      {...props}
      viewBox={`${AIDE_WORDMARK_VIEWBOX.x} ${AIDE_WORDMARK_VIEWBOX.y} ${AIDE_WORDMARK_VIEWBOX.width} ${AIDE_WORDMARK_VIEWBOX.height}`}
      xmlns="http://www.w3.org/2000/svg"
    >
      <path d={AIDE_WORDMARK_PATH} fill="currentColor" />
    </svg>
  );
}

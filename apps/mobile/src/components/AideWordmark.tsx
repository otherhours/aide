import type { ColorValue } from "react-native";
import Svg, { Path } from "react-native-svg";
import { withUniwind } from "uniwind";

const ThemedPath = withUniwind(Path);

const AIDE_MARK_PATH =
  "M53.5 37A27 27 0 1 0 53.5 91A27 27 0 0 0 67.5 87.1L67.5 91L80.5 91L80.5 37L67.5 37L67.5 40.9A27 27 0 0 0 53.5 37ZM53.5 50A14 14 0 1 1 53.5 78A14 14 0 1 1 53.5 50ZM94 76A7.5 7.5 0 1 1 94 91A7.5 7.5 0 1 1 94 76Z";

export function AideWordmark(props: {
  readonly height: number;
  readonly color?: ColorValue;
  readonly colorClassName?: string;
}) {
  const aspectRatio = 80 / 60;
  return (
    <Svg
      accessibilityLabel="aide"
      height={props.height}
      width={props.height * aspectRatio}
      viewBox="24 34 80 60"
    >
      <ThemedPath
        d={AIDE_MARK_PATH}
        color={props.color}
        colorClassName={props.colorClassName}
        fill="currentColor"
      />
    </Svg>
  );
}

import * as Exit from "effect/Exit";
import * as Schema from "effect/Schema";

import { AideProjectFile } from "@aide/contracts/aideProjectFile";

import { fromLenientJson } from "./schemaJson.ts";

export const AideProjectFileFromJson = fromLenientJson(AideProjectFile);

const decodeAideProjectFile = Schema.decodeExit(AideProjectFileFromJson);

export function parseAideProjectFile(contents: string): AideProjectFile | null {
  const decoded = decodeAideProjectFile(contents);
  return Exit.isSuccess(decoded) ? decoded.value : null;
}

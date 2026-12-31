import * as Exit from "effect/Exit";
import * as Schema from "effect/Schema";

import { PlatyProjectFile } from "@platy/contracts/platyProjectFile";

import { fromLenientJson } from "./schemaJson.ts";

export const PlatyProjectFileFromJson = fromLenientJson(PlatyProjectFile);

const decodePlatyProjectFile = Schema.decodeExit(PlatyProjectFileFromJson);

export function parsePlatyProjectFile(contents: string): PlatyProjectFile | null {
  const decoded = decodePlatyProjectFile(contents);
  return Exit.isSuccess(decoded) ? decoded.value : null;
}

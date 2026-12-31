import * as Exit from "effect/Exit";
import * as Schema from "effect/Schema";

import { DiffyProjectFile } from "@diffy/contracts/diffyProjectFile";

import { fromLenientJson } from "./schemaJson.ts";

export const DiffyProjectFileFromJson = fromLenientJson(DiffyProjectFile);

const decodeDiffyProjectFile = Schema.decodeExit(DiffyProjectFileFromJson);

export function parseDiffyProjectFile(contents: string): DiffyProjectFile | null {
  const decoded = decodeDiffyProjectFile(contents);
  return Exit.isSuccess(decoded) ? decoded.value : null;
}

import * as Exit from "effect/Exit";
import * as Schema from "effect/Schema";

import { AideProjectFile, AIDE_PROJECT_FILE_SCHEMA_URL } from "@aide/contracts/aideProjectFile";

import { fromLenientJson } from "./schemaJson.ts";

export const AideProjectFileFromJson = fromLenientJson(AideProjectFile);

const decodeAideProjectFile = Schema.decodeExit(AideProjectFileFromJson);

export function parseAideProjectFile(contents: string): AideProjectFile | null {
  const decoded = decodeAideProjectFile(contents);
  return Exit.isSuccess(decoded) ? decoded.value : null;
}

export function buildAideProjectFileJsonSchema(): Record<string, unknown> {
  const document = Schema.toJsonSchemaDocument(AideProjectFile, { onExcessProperty: "error" });
  const jsonSchema: Record<string, unknown> = {
    $schema: "https://json-schema.org/draft/2020-12/schema",
    $id: AIDE_PROJECT_FILE_SCHEMA_URL,
    ...document.schema,
  };
  if (document.definitions && Object.keys(document.definitions).length > 0) {
    jsonSchema.$defs = document.definitions;
  }
  return jsonSchema;
}

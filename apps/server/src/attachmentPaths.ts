// oxlint-disable effecttsgo/node-builtin-import -- pure synchronous path containment helpers with no Effect context to yield Path from
import * as NodePath from "node:path";

// Bump only the formats whose extracted text changed. The original .txt sidecar has no version suffix.
const TEXT_VERSIONS = new Map([
  [".docx", 38],
  [".pptx", 31],
  [".xlsx", 10],
]);

// Agents read these formats themselves. Extracts from earlier releases still go with their attachment.
const RETIRED_TEXT_VERSIONS = new Map([
  [".epub", 27],
  [".ipynb", 12],
  [".odp", 13],
  [".ods", 8],
  [".odt", 25],
  [".rtf", 21],
]);

export function hasVersionedText(extension: string) {
  return TEXT_VERSIONS.has(extension);
}

function textCache(path: string) {
  const extension = NodePath.extname(path).toLowerCase();
  const version = TEXT_VERSIONS.get(extension) ?? RETIRED_TEXT_VERSIONS.get(extension);
  return version === undefined
    ? undefined
    : { base: path.slice(0, -extension.length) + extension, version };
}

export function extractedTextPath(path: string) {
  const cache = textCache(path);
  return cache ? `${cache.base}-v${cache.version}.txt` : `${path}.txt`;
}

export function attachmentTextSidecarPaths(path: string): [string, ...string[]] {
  const paths: string[] = [];
  const cache = textCache(path);
  if (cache) {
    for (let v = cache.version; v >= 2; v--) paths.push(`${cache.base}-v${v}.txt`);
  }
  paths.push(`${path}.txt`);
  return paths as [string, ...string[]];
}

const THREAD_VIEWS_DIR = "threads";
const ATTACHMENT_ID_THREAD_SEGMENT =
  /^([a-z0-9_-]+)-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}(?:-[a-z0-9]{1,10})?$/i;

/** The folder agents are pointed at: it holds links to one thread's attachments only. */
export function threadAttachmentViewDir(attachmentsDir: string, threadSegment: string) {
  return NodePath.join(NodePath.resolve(attachmentsDir), THREAD_VIEWS_DIR, threadSegment);
}

/** The per-thread link for a file stored flat in the attachments folder. */
export function threadAttachmentViewPath(storedPath: string): string | null {
  const fileName = NodePath.basename(storedPath);
  const attachmentId = fileName.split(".", 1)[0] ?? "";
  const segment = attachmentId.match(ATTACHMENT_ID_THREAD_SEGMENT)?.[1]?.toLowerCase();
  return segment === undefined
    ? null
    : NodePath.join(threadAttachmentViewDir(NodePath.dirname(storedPath), segment), fileName);
}

export function attachmentStoragePaths(path: string) {
  const stored = [path, ...attachmentTextSidecarPaths(path)];
  return [
    ...stored,
    ...stored.flatMap((file) => {
      const view = threadAttachmentViewPath(file);
      return view === null ? [] : [view];
    }),
  ];
}

export function normalizeAttachmentRelativePath(rawRelativePath: string): string | null {
  const normalized = NodePath.normalize(rawRelativePath).replace(/^[/\\]+/, "");
  if (normalized.length === 0 || normalized.startsWith("..") || normalized.includes("\0")) {
    return null;
  }
  return normalized.replace(/\\/g, "/");
}

export function resolveAttachmentRelativePath(input: {
  readonly attachmentsDir: string;
  readonly relativePath: string;
}): string | null {
  const normalizedRelativePath = normalizeAttachmentRelativePath(input.relativePath);
  if (!normalizedRelativePath) {
    return null;
  }

  const attachmentsRoot = NodePath.resolve(input.attachmentsDir);
  const filePath = NodePath.resolve(NodePath.join(attachmentsRoot, normalizedRelativePath));
  if (!filePath.startsWith(`${attachmentsRoot}${NodePath.sep}`)) {
    return null;
  }
  return filePath;
}

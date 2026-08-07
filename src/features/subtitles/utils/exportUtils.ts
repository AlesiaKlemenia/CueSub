export type ExportPostfix = "_subs" | "_signs";

/**
 * Generates an export filename given an original filename, a postfix, and a target extension.
 *
 * @param originalFileName The original file name (e.g. "subtitles.srt" or "episode.1.ass")
 * @param postfix The export type postfix ("_subs" or "_signs")
 * @param extension The target file extension without leading dot (e.g. "vtt" or "ass")
 * @returns The formatted export filename (e.g. "subtitles_subs.vtt" or "episode.1_signs.ass")
 */
export function generateExportFileName(
  originalFileName: string,
  postfix: ExportPostfix,
  extension: string
): string {
  if (!originalFileName) {
    return `untitled${postfix}.${extension}`;
  }

  const lastDotIndex = originalFileName.lastIndexOf(".");
  const baseName =
    lastDotIndex > 0 ? originalFileName.substring(0, lastDotIndex) : originalFileName;

  const cleanExtension = extension.replace(/^\.+/, "");

  return `${baseName}${postfix}.${cleanExtension}`;
}

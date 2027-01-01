import { type SubtitleFile, type SubtitleItem } from "@types";
import { stripTags } from "@utils/validation";

import { serializeToASS } from "./assSerializer";

export type ExportPostfix = "" | "_captions";

export type ExportComposition = "vtt" | "captions" | "combined";

/**
 * Generates an export filename given an original filename, a postfix, and a target extension.
 *
 * @param originalFileName The original file name (e.g. "subtitles.srt" or "episode.1.ass")
 * @param postfix The export type postfix ("" for VTT or "_captions" for ASS signs)
 * @param extension The target file extension without leading dot (e.g. "vtt" or "ass")
 * @returns The formatted export filename (e.g. "subtitles.vtt" or "episode.1_captions.ass")
 */
export function generateExportFileName(
  originalFileName: string,
  postfix: ExportPostfix,
  extension: string
): string {
  const cleanExtension = extension.replace(/^\.+/, "");

  if (!originalFileName) {
    return `untitled${postfix}.${cleanExtension}`;
  }

  const lastDotIndex = originalFileName.lastIndexOf(".");
  const baseName =
    lastDotIndex > 0 ? originalFileName.substring(0, lastDotIndex) : originalFileName;

  return `${baseName}${postfix}.${cleanExtension}`;
}

/** Returns rows that belong in a VTT file: normal and ignored items. */
export function getExportableVttItems(items: SubtitleItem[]): SubtitleItem[] {
  return items.filter((item) => item.status === "normal" || item.status === "ignored");
}

/** Returns rows that belong in an ASS signs file, sorted by start time. */
export function getExportableSignItems(items: SubtitleItem[]): SubtitleItem[] {
  return items
    .filter((item) => item.status === "confirmed_sign" || item.status === "suspected")
    .sort((a, b) => a.startTime.localeCompare(b.startTime));
}

/** Builds VTT file content (with UTF-8 BOM) from already filtered exportable items. */
export function buildVttContent(items: SubtitleItem[]): string {
  let vttText = "\uFEFF" + "WEBVTT\n\n";
  items.forEach((item) => {
    const cleanContent = stripTags(item.content).replace(/\\N/gi, "\n").replace(/\n+$/, "");
    // Always use full HH:MM:SS.mmm format for maximum compatibility
    vttText += `${item.startTime} --> ${item.endTime}\n`;
    vttText += `${cleanContent}\n\n`;
  });
  return vttText;
}

/** Builds ASS signs file content (with UTF-8 BOM) from already filtered exportable items. */
export function buildSignsAssContent(file: SubtitleFile, items: SubtitleItem[]): string {
  return "\uFEFF" + serializeToASS(items, file.name);
}

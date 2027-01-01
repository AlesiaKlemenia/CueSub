import { type SubtitleFile } from "@types";
import { strToU8, zipSync } from "fflate";

import {
  buildSignsAssContent,
  buildVttContent,
  type ExportComposition,
  generateExportFileName,
  getExportableSignItems,
  getExportableVttItems,
} from "./exportUtils";

export interface ExportZipEntry {
  path: string;
  data: Uint8Array;
}

/** Adds a numeric suffix (`_2`, `_3`, ...) before the extension when a path is already used. */
function resolveUniquePath(path: string, usedPaths: Set<string>): string {
  if (!usedPaths.has(path)) {
    usedPaths.add(path);
    return path;
  }

  const lastDotIndex = path.lastIndexOf(".");
  const hasExtension = lastDotIndex > 0;
  const baseName = hasExtension ? path.slice(0, lastDotIndex) : path;
  const extension = hasExtension ? path.slice(lastDotIndex) : "";

  let suffix = 2;
  let candidate = `${baseName}_${suffix}${extension}`;
  while (usedPaths.has(candidate)) {
    suffix += 1;
    candidate = `${baseName}_${suffix}${extension}`;
  }
  usedPaths.add(candidate);
  return candidate;
}

/**
 * Builds ZIP entries for the selected composition. Files without rows for a given
 * output are skipped. Name collisions get `_2`, `_3`, ... suffixes before the extension.
 */
export function buildExportZipEntries(
  files: SubtitleFile[],
  composition: ExportComposition
): ExportZipEntry[] {
  const usedPaths = new Set<string>();
  const entries: ExportZipEntry[] = [];

  const addEntry = (path: string, content: string): void => {
    entries.push({ path: resolveUniquePath(path, usedPaths), data: strToU8(content) });
  };

  files.forEach((file) => {
    if (composition === "vtt" || composition === "combined") {
      const vttItems = getExportableVttItems(file.items);
      if (vttItems.length > 0) {
        addEntry(generateExportFileName(file.name, "", "vtt"), buildVttContent(vttItems));
      }
    }

    if (composition === "captions" || composition === "combined") {
      const signItems = getExportableSignItems(file.items);
      if (signItems.length > 0) {
        addEntry(
          generateExportFileName(file.name, "_captions", "ass"),
          buildSignsAssContent(file, signItems)
        );
      }
    }
  });

  return entries;
}

/** Builds a ZIP archive, or returns `null` when there is nothing to export. */
export function buildExportZip(
  files: SubtitleFile[],
  composition: ExportComposition
): Uint8Array | null {
  const entries = buildExportZipEntries(files, composition);
  if (entries.length === 0) return null;

  const zipInput: Record<string, Uint8Array> = {};
  entries.forEach(({ path, data }) => {
    zipInput[path] = data;
  });
  return zipSync(zipInput);
}

/** Builds the archive filename for a composition, e.g. `cuesub_vtt_2026-12-29_14-05.zip`. */
export function generateZipFileName(
  composition: ExportComposition,
  date: Date = new Date()
): string {
  const prefix =
    composition === "vtt" ? "vtt" : composition === "captions" ? "captions" : "combined";
  const pad = (value: number): string => String(value).padStart(2, "0");
  const year = date.getFullYear();
  const month = pad(date.getMonth() + 1);
  const day = pad(date.getDate());
  const hours = pad(date.getHours());
  const minutes = pad(date.getMinutes());
  return `cuesub_${prefix}_${year}-${month}-${day}_${hours}-${minutes}.zip`;
}

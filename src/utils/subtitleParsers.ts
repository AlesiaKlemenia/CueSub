import { type SubtitleItem } from "@types";
import { generateId } from "@utils/idGenerator";

/**
 * Normalizes any parsed timecode to HH:MM:SS.mmm format.
 *
 * Handles various input formats:
 * - Full: "01:23:45.678" → "01:23:45.678"
 * - No hours: "23:45.678" → "00:23:45.678"
 * - ASS centiseconds: "0:12:34.56" → "00:12:34.560" (`.56` = 56cs = 560ms)
 * - SRT comma separator: "00:01:02,500" → "00:01:02.500"
 *
 * Single-digit fractional parts are treated as tenths of a second (e.g. `.5` = 500ms),
 * two-digit as centiseconds (`.15` = 150ms), consistent with ASS format semantics.
 */
export function tryNormalizeTime(timeStr: string): string | null {
  try {
    if (typeof timeStr !== "string") {
      console.warn("[Timecode] Cannot normalize non-string timecode:", timeStr);
      return null;
    }

    const cleanTime = timeStr.trim();
    if (!cleanTime) {
      console.warn("[Timecode] Cannot normalize empty timecode");
      return null;
    }

    const parts = cleanTime.split(":");
    if (parts.length > 3) {
      console.warn(`[Timecode] Unrecognized timecode format: "${timeStr}"`);
      return null;
    }

    const secondsWithMs = parts[parts.length - 1] ?? "";
    const secParts = secondsWithMs.split(/[.,]/);
    if (secParts.length > 2) {
      console.warn(`[Timecode] Unrecognized timecode format: "${timeStr}"`);
      return null;
    }

    const secondsRaw = secParts[0] ?? "";
    const fractionRaw = secParts[1];
    const numericParts = [...parts.slice(0, -1), secondsRaw];
    if (
      numericParts.some((part) => !/^\d+$/.test(part)) ||
      (fractionRaw !== undefined && !/^\d+$/.test(fractionRaw))
    ) {
      console.warn(`[Timecode] Unrecognized timecode format: "${timeStr}"`);
      return null;
    }

    let hours = "00";
    let minutes = "00";
    let seconds = secondsRaw;

    if (parts.length === 3) {
      hours = parts[0] ?? "00";
      minutes = parts[1] ?? "00";
    } else if (parts.length === 2) {
      minutes = parts[0] ?? "00";
    }

    hours = hours.padStart(2, "0");
    minutes = minutes.padStart(2, "0");
    seconds = seconds.padStart(2, "0");

    let ms = "000";
    if (fractionRaw !== undefined) {
      ms = fractionRaw;
      if (ms.length === 2) {
        // e.g. .15 in ASS centiseconds is 150ms
        ms = ms + "0";
      } else if (ms.length === 1) {
        ms = ms + "00";
      } else if (ms.length > 3) {
        ms = ms.slice(0, 3);
      } else {
        ms = ms.padEnd(3, "0");
      }
    }

    return `${hours}:${minutes}:${seconds}.${ms}`;
  } catch (error) {
    console.warn("Error normalizing timecode:", timeStr, error);
    return null;
  }
}

export function normalizeTime(timeStr: string): string {
  return tryNormalizeTime(timeStr) ?? "00:00:00.000";
}

// generateId is imported from @utils/idGenerator (crypto.randomUUID with fallback)

/**
 * Parses an SRT file content
 */
export function parseSRT(content: string): SubtitleItem[] {
  const items: SubtitleItem[] = [];
  try {
    const blocks = content.split(/\r?\n\r?\n/);
    let indexCounter = 1;

    for (const block of blocks) {
      const lines = block
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);
      if (lines.length < 2) continue;

      // First line might be the index
      let lineIndex = 0;
      let rawIndex = indexCounter;
      const firstLine = lines[0] ?? "";
      if (/^\d+$/.test(firstLine)) {
        rawIndex = parseInt(firstLine, 10);
        lineIndex = 1;
      }

      // Check if this line has the timing format
      const timingLine = lines[lineIndex];
      if (!timingLine || !timingLine.includes("-->")) {
        continue;
      }

      const timeParts = timingLine.split("-->").map((p) => p.trim());
      if (timeParts.length < 2) continue;

      const startTime = normalizeTime(timeParts[0] ?? "");
      const endTime = normalizeTime(timeParts[1] ?? "");

      // Subtitle text is the remaining lines
      const subtitleText = lines.slice(lineIndex + 1).join("\n");

      items.push({
        id: generateId(),
        index: rawIndex,
        startTime,
        endTime,
        style: "",
        actor: "",
        effect: "",
        content: subtitleText,
        status: "normal",
        manualDecision: "none",
      });

      indexCounter++;
    }
  } catch (error) {
    console.error("Critical error parsing SRT file:", error);
    throw error;
  }
  return items;
}

/**
 * Parses a WebVTT (.vtt) file content
 */
export function parseVTT(content: string): SubtitleItem[] {
  const items: SubtitleItem[] = [];
  try {
    const lines = content.split(/\r?\n/);
    if (lines.length === 0) return items;

    // Check header
    if (!(lines[0] ?? "").trim().startsWith("WEBVTT")) {
      console.warn("VTT file does not start with WEBVTT signature");
    }

    let i = 1;
    let indexCounter = 1;

    while (i < lines.length) {
      const line = (lines[i] ?? "").trim();
      if (!line) {
        i++;
        continue;
      }

      // If it's a metadata block (like NOTE or Style block), skip it
      if (line.startsWith("NOTE") || line.startsWith("STYLE") || line.startsWith("REGION")) {
        while (i < lines.length && (lines[i] ?? "").trim() !== "") {
          i++;
        }
        i++;
        continue;
      }

      // If it's a timing line or an identifier followed by a timing line
      let timingLine = "";
      let rawIndex = indexCounter;

      const nextLine = lines[i + 1];
      if (line.includes("-->")) {
        timingLine = line;
      } else if (nextLine !== undefined && nextLine.trim().includes("-->")) {
        // The current line is an identifier
        timingLine = nextLine.trim();
        const possibleIndex = parseInt(line, 10);
        if (!isNaN(possibleIndex)) {
          rawIndex = possibleIndex;
        }
        i++; // skip identifier
      }

      if (timingLine) {
        const timeParts = timingLine.split("-->").map((p) => p.trim());
        if (timeParts.length >= 2) {
          // Normalize VTT timings which may include settings e.g. "00:00.000 --> 00:02.000 align:middle"
          const startPart = timeParts[0] ?? "";
          const endPart = (timeParts[1] ?? "").split(/\s+/)[0] ?? ""; // strip VTT layout settings

          const startTime = normalizeTime(startPart);
          const endTime = normalizeTime(endPart);

          // Read subtitle text lines until empty line
          i++;
          const textLines: string[] = [];
          while (i < lines.length) {
            const textLine = (lines[i] ?? "").trim();
            if (!textLine) break;
            textLines.push(textLine);
            i++;
          }

          items.push({
            id: generateId(),
            index: rawIndex,
            startTime,
            endTime,
            style: "",
            actor: "",
            effect: "",
            content: textLines.join("\n"),
            status: "normal",
            manualDecision: "none",
          });

          indexCounter++;
        }
      }
      i++;
    }
  } catch (error) {
    console.error("Critical error parsing VTT file:", error);
    throw error;
  }
  return items;
}

export type AssParseWarning = "missing_events" | "missing_format" | "invalid_format";

const REQUIRED_EVENT_COLUMNS = ["start", "end", "text"] as const;

export interface ParseASSResult {
  items: SubtitleItem[];
  warnings: AssParseWarning[];
}

/**
 * Parses an ASS (.ass) file content and reports any structural warnings
 */
export function parseASSWithWarnings(content: string, fileName?: string): ParseASSResult {
  const items: SubtitleItem[] = [];
  const warnings: AssParseWarning[] = [];
  const safeFileName = fileName ? String(fileName).replace(/[\r\n\t]/g, " ") : "unknown.ass";

  try {
    const lines = content.split(/\r?\n/);
    let inEventsSection = false;
    let eventsSectionFound = false;
    let formatFound = false;
    let formatInvalid = false;
    let invalidFormatWarned = false;
    let formatColumns: string[] = [];
    let indexCounter = 1;

    const warnInvalidFormat = (message: string): void => {
      if (invalidFormatWarned) return;
      invalidFormatWarned = true;
      warnings.push("invalid_format");
      console.warn(message);
    };

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line) continue;

      // Check section header
      if (line.startsWith("[") && line.endsWith("]")) {
        const sectionName = line.slice(1, -1).toLowerCase();
        inEventsSection = sectionName === "events";
        if (inEventsSection) {
          eventsSectionFound = true;
        }
        continue;
      }

      if (!inEventsSection) continue;

      // Parse Format line
      if (line.startsWith("Format:")) {
        const formatString = line.slice("Format:".length).trim();
        formatColumns = formatString.split(",").map((c) => c.trim().toLowerCase());
        formatFound = true;

        const missingColumns = REQUIRED_EVENT_COLUMNS.filter(
          (column) => !formatColumns.includes(column)
        );
        if (missingColumns.length > 0) {
          formatInvalid = true;
          formatColumns = [];
          warnInvalidFormat(
            `[ASS Parser] File "${safeFileName}" has an invalid 'Format:' line in [Events] (missing required columns: ${missingColumns.join(", ")}). Skipping Dialogue lines.`
          );
        } else {
          formatInvalid = false;
        }
        continue;
      }

      // Parse Dialogue and Comment lines
      if (line.startsWith("Dialogue:") || line.startsWith("Comment:")) {
        if (!formatFound) {
          warnInvalidFormat(
            `[ASS Parser] File "${safeFileName}" is missing the 'Format:' line in [Events]. Falling back to default v4+ column mapping.`
          );
        }

        // A declared Format without the mandatory columns cannot be mapped safely.
        if (formatInvalid) {
          continue;
        }

        const isComment = line.startsWith("Comment:");
        const prefixLength = isComment ? "Comment:".length : "Dialogue:".length;
        const dialogueData = line.slice(prefixLength).trim();

        // Split dialogue fields. The last field (Text) can contain commas.
        // Therefore, we split by commas up to the count of format columns - 1.
        const numFields = formatColumns.length > 0 ? formatColumns.length : 10;
        const fields: string[] = [];
        let remaining = dialogueData;

        for (let f = 0; f < numFields - 1; f++) {
          const commaIndex = remaining.indexOf(",");
          if (commaIndex === -1) {
            fields.push(remaining);
            remaining = "";
            break;
          }
          fields.push(remaining.substring(0, commaIndex));
          remaining = remaining.substring(commaIndex + 1);
        }
        fields.push(remaining); // Append final remaining text as the last field

        // Pad fields if there are fewer fields than format columns
        while (fields.length < numFields) {
          fields.push("");
        }

        // Map fields to standard headers
        let startTimeIdx = 1;
        let endTimeIdx = 2;
        let styleIdx = 3;
        let actorIdx = 4;
        let effectIdx = 8;
        let textIdx = 9;

        if (formatColumns.length > 0) {
          startTimeIdx = formatColumns.indexOf("start");
          endTimeIdx = formatColumns.indexOf("end");
          styleIdx = formatColumns.indexOf("style");
          actorIdx = formatColumns.indexOf("name"); // "Name" column represents Actor in ASS
          effectIdx = formatColumns.indexOf("effect");
          textIdx = formatColumns.indexOf("text");
        }

        const fieldAt = (index: number): string =>
          index >= 0 && index < fields.length ? (fields[index] ?? "") : "";

        const rawStart = fieldAt(startTimeIdx) || "0:00:00.00";
        const rawEnd = fieldAt(endTimeIdx) || "0:00:00.00";
        const style = fieldAt(styleIdx);
        const actor = fieldAt(actorIdx);
        const effect = fieldAt(effectIdx);
        const rawContent = fieldAt(textIdx);

        items.push({
          id: generateId(),
          index: indexCounter,
          startTime: normalizeTime(rawStart),
          endTime: normalizeTime(rawEnd),
          style,
          actor,
          effect: isComment ? `[Comment] ${effect}`.trim() : effect,
          content: rawContent,
          status: "normal",
          manualDecision: "none",
        });

        indexCounter++;
      }
    }

    if (!eventsSectionFound) {
      warnings.push("missing_events");
      console.warn(`[ASS Parser] File "${safeFileName}" is missing the [Events] section.`);
    }
  } catch (error) {
    console.error("Critical error parsing ASS file:", error);
    throw error;
  }

  return { items, warnings };
}

/**
 * Parses an ASS (.ass) file content
 */
export function parseASS(content: string, fileName?: string): SubtitleItem[] {
  return parseASSWithWarnings(content, fileName).items;
}

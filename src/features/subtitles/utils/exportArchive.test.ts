import { type SubtitleFile, type SubtitleItem } from "@types";
import { strFromU8, unzipSync } from "fflate";

import { buildExportZip, buildExportZipEntries, generateZipFileName } from "./exportArchive";

const createItem = (
  id: string,
  status: SubtitleItem["status"],
  overrides: Partial<SubtitleItem> = {}
): SubtitleItem => ({
  id,
  index: Number(id),
  startTime: `00:00:0${id}.000`,
  endTime: `00:00:0${id}.500`,
  style: "Default",
  actor: "",
  effect: "",
  content: `Line ${id}`,
  status,
  manualDecision: status === "ignored" ? "ignored" : "none",
  ...overrides,
});

const createFile = (id: string, name: string, items: SubtitleItem[]): SubtitleFile => ({
  id,
  name,
  items,
});

describe("buildExportZipEntries", () => {
  it("builds VTT-only entries and skips files without VTT rows", () => {
    const files = [
      createFile("f1", "episode.srt", [
        createItem("1", "normal"),
        createItem("2", "confirmed_sign"),
      ]),
      createFile("f2", "signs_only.srt", [createItem("3", "confirmed_sign")]),
    ];

    const entries = buildExportZipEntries(files, "vtt");

    expect(entries.map((entry) => entry.path)).toEqual(["episode.vtt"]);
    const vtt = strFromU8(entries[0]!.data);
    expect(vtt).toContain("Line 1");
    expect(vtt).not.toContain("Line 2");
  });

  it("builds captions-only entries with _captions.ass and skips files without sign rows", () => {
    const files = [
      createFile("f1", "episode.srt", [
        createItem("1", "normal"),
        createItem("2", "suspected", { content: "SUSPECTED" }),
      ]),
      createFile("f2", "plain.srt", [createItem("3", "normal")]),
    ];

    const entries = buildExportZipEntries(files, "captions");

    expect(entries.map((entry) => entry.path)).toEqual(["episode_captions.ass"]);
    const ass = strFromU8(entries[0]!.data);
    expect(ass).toContain("SUSPECTED");
    expect(ass).not.toContain("Line 1");
  });

  it("builds combined entries, skipping files with neither VTT nor sign rows", () => {
    const files = [
      createFile("f1", "both.srt", [createItem("1", "normal"), createItem("2", "confirmed_sign")]),
      createFile("f2", "vtt_only.srt", [createItem("3", "ignored")]),
      createFile("f3", "signs_only.srt", [createItem("4", "suspected")]),
      createFile("f4", "empty.srt", []),
    ];

    const entries = buildExportZipEntries(files, "combined");

    expect(entries.map((entry) => entry.path)).toEqual([
      "both.vtt",
      "both_captions.ass",
      "vtt_only.vtt",
      "signs_only_captions.ass",
    ]);
  });

  it("resolves name collisions to _2 and _3 before the extension", () => {
    const files = [
      createFile("f1", "episode.srt", [createItem("1", "normal")]),
      createFile("f2", "episode.srt", [createItem("2", "normal")]),
      createFile("f3", "episode.srt", [createItem("3", "normal")]),
      createFile("f4", "episode.ass", [
        createItem("4", "confirmed_sign"),
        createItem("5", "confirmed_sign"),
      ]),
      createFile("f5", "episode.ass", [createItem("6", "confirmed_sign")]),
    ];

    const entries = buildExportZipEntries(files, "combined");

    expect(entries.map((entry) => entry.path)).toEqual([
      "episode.vtt",
      "episode_2.vtt",
      "episode_3.vtt",
      "episode_captions.ass",
      "episode_captions_2.ass",
    ]);
  });

  it("uses untitled names for files without names and resolves their collisions", () => {
    const files = [
      createFile("f1", "", [createItem("1", "normal"), createItem("2", "confirmed_sign")]),
      createFile("f2", "", [createItem("3", "normal"), createItem("4", "confirmed_sign")]),
    ];

    const entries = buildExportZipEntries(files, "combined");

    expect(entries.map((entry) => entry.path)).toEqual([
      "untitled.vtt",
      "untitled_captions.ass",
      "untitled_2.vtt",
      "untitled_captions_2.ass",
    ]);
  });
});

describe("buildExportZip", () => {
  it("returns null when there is nothing to export", () => {
    const files = [createFile("f1", "empty.srt", [createItem("1", "normal")])];

    expect(buildExportZip(files, "captions")).toBeNull();
    expect(buildExportZip([], "combined")).toBeNull();
  });

  it("produces a ZIP archive containing the expected files", () => {
    const files = [
      createFile("f1", "episode.srt", [
        createItem("1", "normal"),
        createItem("2", "confirmed_sign"),
      ]),
    ];

    const zip = buildExportZip(files, "combined");

    expect(zip).not.toBeNull();
    const unzipped = unzipSync(zip!);
    expect(Object.keys(unzipped).sort()).toEqual(["episode.vtt", "episode_captions.ass"]);
    expect(strFromU8(unzipped["episode.vtt"]!)).toContain("Line 1");
    expect(strFromU8(unzipped["episode_captions.ass"]!)).toContain("Line 2");
  });
});

describe("generateZipFileName", () => {
  it("includes the composition prefix and formatted local timestamp", () => {
    const date = new Date(2026, 11, 29, 14, 5);

    expect(generateZipFileName("vtt", date)).toBe("cuesub_vtt_2026-12-29_14-05.zip");
    expect(generateZipFileName("captions", date)).toBe("cuesub_captions_2026-12-29_14-05.zip");
    expect(generateZipFileName("combined", date)).toBe("cuesub_combined_2026-12-29_14-05.zip");
  });
});

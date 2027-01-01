import { type SubtitleFile, type SubtitleItem } from "@types";

import {
  buildSignsAssContent,
  buildVttContent,
  generateExportFileName,
  getExportableSignItems,
  getExportableVttItems,
} from "./exportUtils";

const createItem = (id: string, overrides: Partial<SubtitleItem> = {}): SubtitleItem => ({
  id,
  index: Number(id),
  startTime: `00:00:0${id}.000`,
  endTime: `00:00:0${id}.500`,
  style: "Default",
  actor: "",
  effect: "",
  content: `Line ${id}`,
  status: "normal",
  manualDecision: "none",
  ...overrides,
});

describe("generateExportFileName", () => {
  it("formats filename for VTT subtitles export without postfix", () => {
    expect(generateExportFileName("movie.srt", "", "vtt")).toBe("movie.vtt");
    expect(generateExportFileName("subtitles.vtt", "", "vtt")).toBe("subtitles.vtt");
  });

  it("formats filename for ASS signs export with _captions postfix", () => {
    expect(generateExportFileName("episode1.ass", "_captions", "ass")).toBe(
      "episode1_captions.ass"
    );
  });

  it("handles filenames with multiple dots correctly", () => {
    expect(generateExportFileName("my.sample.file.srt", "", "vtt")).toBe("my.sample.file.vtt");
    expect(generateExportFileName("season.1.ep.02.ass", "_captions", "ass")).toBe(
      "season.1.ep.02_captions.ass"
    );
  });

  it("handles filenames without extensions", () => {
    expect(generateExportFileName("my_subtitles", "", "vtt")).toBe("my_subtitles.vtt");
  });

  it("handles empty filename gracefully", () => {
    expect(generateExportFileName("", "", "vtt")).toBe("untitled.vtt");
    expect(generateExportFileName("", "_captions", "ass")).toBe("untitled_captions.ass");
  });

  it("cleans up leading dots from extension argument if passed", () => {
    expect(generateExportFileName("file.srt", "", ".vtt")).toBe("file.vtt");
  });
});

describe("getExportableVttItems", () => {
  it("returns only normal and ignored items in original order", () => {
    const items = [
      createItem("1", { status: "normal" }),
      createItem("2", { status: "ignored", manualDecision: "ignored" }),
      createItem("3", { status: "suspected" }),
      createItem("4", { status: "confirmed_sign", manualDecision: "confirmed_sign" }),
    ];

    expect(getExportableVttItems(items).map((item) => item.id)).toEqual(["1", "2"]);
  });
});

describe("getExportableSignItems", () => {
  it("returns confirmed_sign and suspected items sorted by start time", () => {
    const items = [
      createItem("1", { status: "normal" }),
      createItem("3", { status: "suspected", startTime: "00:00:03.000" }),
      createItem("2", {
        status: "confirmed_sign",
        manualDecision: "confirmed_sign",
        startTime: "00:00:02.000",
      }),
      createItem("4", { status: "ignored", manualDecision: "ignored" }),
    ];

    expect(getExportableSignItems(items).map((item) => item.id)).toEqual(["2", "3"]);
  });
});

describe("buildVttContent", () => {
  it("builds BOM-prefixed WEBVTT content, strips tags and normalizes line breaks", () => {
    const content = buildVttContent([
      createItem("1", { content: "<i>Hello</i>\\NWorld", startTime: "00:00:01.000" }),
      createItem("2", { content: "Second\nline\n", endTime: "00:00:02.500" }),
    ]);

    expect(content.startsWith("\uFEFFWEBVTT\n\n")).toBe(true);
    expect(content).toContain("00:00:01.000 --> 00:00:01.500\nHello\nWorld\n\n");
    expect(content).toContain("00:00:02.000 --> 00:00:02.500\nSecond\nline\n\n");
    expect(content).not.toContain("<i>");
  });

  it("builds an empty WEBVTT document for no items", () => {
    expect(buildVttContent([])).toBe("\uFEFFWEBVTT\n\n");
  });
});

describe("buildSignsAssContent", () => {
  it("builds BOM-prefixed ASS content for the given file and items", () => {
    const file: SubtitleFile = { id: "f1", name: "episode.ass", items: [] };
    const content = buildSignsAssContent(file, [
      createItem("1", {
        content: "SIGN",
        status: "confirmed_sign",
        manualDecision: "confirmed_sign",
      }),
    ]);

    expect(content.startsWith("\uFEFF[Script Info]")).toBe(true);
    expect(content).toContain("Title: episode");
    expect(content).toContain("SIGN");
  });
});

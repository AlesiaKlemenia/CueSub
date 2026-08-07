import { generateExportFileName } from "./exportUtils";

describe("generateExportFileName", () => {
  it("formats filename for VTT subtitles export with _subs postfix", () => {
    expect(generateExportFileName("movie.srt", "_subs", "vtt")).toBe("movie_subs.vtt");
    expect(generateExportFileName("subtitles.vtt", "_subs", "vtt")).toBe("subtitles_subs.vtt");
  });

  it("formats filename for ASS signs export with _signs postfix", () => {
    expect(generateExportFileName("episode1.ass", "_signs", "ass")).toBe("episode1_signs.ass");
  });

  it("handles filenames with multiple dots correctly", () => {
    expect(generateExportFileName("my.sample.file.srt", "_subs", "vtt")).toBe(
      "my.sample.file_subs.vtt"
    );
    expect(generateExportFileName("season.1.ep.02.ass", "_signs", "ass")).toBe(
      "season.1.ep.02_signs.ass"
    );
  });

  it("handles filenames without extensions", () => {
    expect(generateExportFileName("my_subtitles", "_subs", "vtt")).toBe("my_subtitles_subs.vtt");
  });

  it("handles empty filename gracefully", () => {
    expect(generateExportFileName("", "_subs", "vtt")).toBe("untitled_subs.vtt");
  });

  it("cleans up leading dots from extension argument if passed", () => {
    expect(generateExportFileName("file.srt", "_subs", ".vtt")).toBe("file_subs.vtt");
  });
});

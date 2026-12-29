import { getExtension } from "./fileExtension";

describe("getExtension", () => {
  it("returns the lowercase extension with a leading dot", () => {
    expect(getExtension("subtitles.srt")).toBe(".srt");
    expect(getExtension("EPISODE.ASS")).toBe(".ass");
    expect(getExtension("archive.tar.gz")).toBe(".gz");
  });

  it("returns an empty string when there is no extension", () => {
    expect(getExtension("README")).toBe("");
    expect(getExtension("trailing.")).toBe("");
    expect(getExtension(".hidden")).toBe("");
    expect(getExtension("dir.with.dots/README")).toBe("");
    expect(getExtension("")).toBe("");
  });

  it("ignores dots in directory names", () => {
    expect(getExtension("folder.with.dots/episode.vtt")).toBe(".vtt");
    expect(getExtension("C:\\folder.with.dots\\episode.SRT")).toBe(".srt");
  });
});

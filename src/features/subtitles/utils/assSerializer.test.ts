import { type SubtitleItem } from "@types";

import { formatTimecodeToASS, serializeToASS } from "./assSerializer";

describe("assSerializer", () => {
  describe("formatTimecodeToASS", () => {
    it("converts normalized timecodes HH:MM:SS.mmm to H:MM:SS.cc", () => {
      expect(formatTimecodeToASS("01:23:45.678")).toBe("1:23:45.67");
      expect(formatTimecodeToASS("00:05:12.300")).toBe("0:05:12.30");
      expect(formatTimecodeToASS("00:00:00.000")).toBe("0:00:00.00");
      expect(formatTimecodeToASS("10:00:05.990")).toBe("10:00:05.99");
    });

    it("handles invalid or empty inputs safely", () => {
      expect(formatTimecodeToASS("")).toBe("0:00:00.00");
      expect(formatTimecodeToASS("invalid")).toBe("0:00:00.00");
    });
  });

  describe("serializeToASS", () => {
    it("generates valid ASS structure with headers when array is empty", () => {
      const result = serializeToASS([], "test.srt");

      expect(result).toContain("[Script Info]");
      expect(result).toContain("Title: test");
      expect(result).toContain("[V4+ Styles]");
      expect(result).toContain("[Events]");
      expect(result).toContain(
        "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text"
      );
    });

    it("serializes items and sorts them by startTime", () => {
      const items: SubtitleItem[] = [
        {
          id: "2",
          index: 2,
          startTime: "00:02:00.000",
          endTime: "00:02:05.000",
          style: "Sign",
          actor: "Narrator",
          effect: "Banner",
          content: "Second Sign",
          status: "confirmed_sign",
          manualDecision: "none",
        },
        {
          id: "1",
          index: 1,
          startTime: "00:01:00.000",
          endTime: "00:01:05.000",
          style: "Default",
          actor: "",
          effect: "",
          content: "First Sign\nLine 2",
          status: "confirmed_sign",
          manualDecision: "none",
        },
      ];

      const result = serializeToASS(items, "sample.ass");

      const eventLines = result
        .split("\n")
        .filter((line) => line.startsWith("Dialogue:") || line.startsWith("Comment:"));

      expect(eventLines).toHaveLength(2);
      expect(eventLines[0]).toBe(
        "Dialogue: 0,0:01:00.00,0:01:05.00,Default,,0,0,0,,First Sign\\NLine 2"
      );
      expect(eventLines[1]).toBe(
        "Dialogue: 0,0:02:00.00,0:02:05.00,Sign,Narrator,0,0,0,Banner,Second Sign"
      );
    });

    it("sanitizes commas and line breaks in style, actor, effect and script title but not text commas", () => {
      const items: SubtitleItem[] = [
        {
          id: "1",
          index: 1,
          startTime: "00:01:00.000",
          endTime: "00:01:05.000",
          style: "Sign,Bold\nAlt",
          actor: "John,Doe\nLine",
          effect: "Banner,Fade\r\nX",
          content: "Hello, world\r\nLine 2",
          status: "confirmed_sign",
          manualDecision: "none",
        },
      ];

      const result = serializeToASS(items, "My,Title\nFile.ass");

      expect(result).toContain("Title: My Title File");
      expect(result).toContain(
        "Dialogue: 0,0:01:00.00,0:01:05.00,Sign Bold Alt,John Doe Line,0,0,0,Banner Fade X,Hello, world\\NLine 2"
      );
    });

    it("formats [Comment] items correctly as Comment: events", () => {
      const items: SubtitleItem[] = [
        {
          id: "1",
          index: 1,
          startTime: "00:01:00.000",
          endTime: "00:01:05.000",
          style: "Default",
          actor: "Editor",
          effect: "[Comment] Note",
          content: "Comment text",
          status: "confirmed_sign",
          manualDecision: "none",
        },
      ];

      const result = serializeToASS(items, "test.ass");
      expect(result).toContain(
        "Comment: 0,0:01:00.00,0:01:05.00,Default,Editor,0,0,0,Note,Comment text"
      );
    });
  });
});

import { renderHook } from "@testing-library/react";
import { type SubtitleFile } from "@types";

import { useSubtitleDerivedState } from "./useSubtitleDerivedState";

describe("useSubtitleDerivedState", () => {
  const mockAssFile: SubtitleFile = {
    id: "file-ass",
    name: "ep01.ass",
    encoding: "utf-8",
    items: [
      {
        id: "item-1",
        index: 1,
        startTime: "00:00:01.000",
        endTime: "00:00:04.000",
        style: "Default",
        actor: "Alice",
        effect: "Banner",
        content: "Hello",
        status: "normal",
        manualDecision: "none",
      },
      {
        id: "item-2",
        index: 2,
        startTime: "00:00:05.000",
        endTime: "00:00:08.000",
        style: "Sign",
        actor: "Bob",
        effect: "Banner",
        content: "Sign text",
        status: "confirmed_sign",
        manualDecision: "none",
      },
      {
        id: "item-3",
        index: 3,
        startTime: "00:00:09.000",
        endTime: "00:00:12.000",
        style: "Default",
        actor: "Alice",
        effect: "",
        content: "Alice again",
        status: "normal",
        manualDecision: "none",
      },
    ],
  };

  it("extracts unique styles, actors, and effects correctly", () => {
    const { result } = renderHook(() => useSubtitleDerivedState(mockAssFile, "item-1"));

    expect(result.current.isAssFile).toBe(true);
    expect(result.current.activeItem).toEqual(mockAssFile.items[0]);
    expect(result.current.availableStyles).toEqual(["Default", "Sign"]);
    expect(result.current.availableActors).toEqual(["Alice", "Bob"]);
    expect(result.current.availableEffects).toEqual(["Banner"]);
  });

  it("returns empty arrays and isAssFile false for null activeFile", () => {
    const { result } = renderHook(() => useSubtitleDerivedState(null, null));

    expect(result.current.isAssFile).toBe(false);
    expect(result.current.activeItem).toBeNull();
    expect(result.current.availableStyles).toEqual([]);
    expect(result.current.availableActors).toEqual([]);
    expect(result.current.availableEffects).toEqual([]);
  });

  it("detects non-ASS files accurately", () => {
    const srtFile: SubtitleFile = {
      id: "file-srt",
      name: "subtitles.srt",
      encoding: "utf-8",
      items: [],
    };

    const { result } = renderHook(() => useSubtitleDerivedState(srtFile, null));
    expect(result.current.isAssFile).toBe(false);
  });
});

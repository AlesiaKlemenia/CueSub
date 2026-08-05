import { act, renderHook } from "@testing-library/react";
import { SubtitleFile, SubtitleItem, ValidationRulesConfig } from "@types";

import { useSubtitleExport } from "./useSubtitleExport";

describe("useSubtitleExport", () => {
  const mockValidationConfig: ValidationRulesConfig = {
    uppercaseOnly: true,
    containsTags: true,
    sovetRomantica: false,
  };
  const mockItems: SubtitleItem[] = [
    {
      id: "1",
      index: 1,
      startTime: "00:00:01",
      endTime: "00:00:02",
      content: "<i>Tag 1</i>",
      style: "",
      actor: "",
      effect: "",
      status: "suspected",
    },
    {
      id: "2",
      index: 2,
      startTime: "00:00:03",
      endTime: "00:00:04",
      content: "Clean text",
      style: "",
      actor: "",
      effect: "",
      status: "normal",
    },
  ];

  const mockFile: SubtitleFile = {
    id: "f1",
    name: "test.srt",
    encoding: "utf-8",
    items: mockItems,
  };

  it("clears tags only on selected items when selectedItemIds is provided", () => {
    let files: SubtitleFile[] = [
      {
        ...mockFile,
        items: [
          { ...mockItems[0], id: "1", content: "<i>Tag 1</i>" },
          { ...mockItems[0], id: "2", content: "<b>Tag 2</b>" },
        ],
      },
    ];
    const setFiles = jest.fn((updater) => {
      files = typeof updater === "function" ? updater(files) : updater;
    });

    const { result } = renderHook(() =>
      useSubtitleExport(files[0], setFiles, mockValidationConfig, ["1"])
    );

    act(() => {
      result.current.handleClearAllTags();
    });

    expect(setFiles).toHaveBeenCalledTimes(1);
    expect(files[0].items[0].content).toBe("Tag 1");
    expect(files[0].items[1].content).toBe("<b>Tag 2</b>");
  });

  it("clears tags on all items when selectedItemIds is empty", () => {
    let files: SubtitleFile[] = [
      {
        ...mockFile,
        items: [
          { ...mockItems[0], id: "1", content: "<i>Tag 1</i>" },
          { ...mockItems[0], id: "2", content: "<b>Tag 2</b>" },
        ],
      },
    ];
    const setFiles = jest.fn((updater) => {
      files = typeof updater === "function" ? updater(files) : updater;
    });

    const { result } = renderHook(() =>
      useSubtitleExport(files[0], setFiles, mockValidationConfig, [])
    );

    act(() => {
      result.current.handleClearAllTags();
    });

    expect(setFiles).toHaveBeenCalledTimes(1);
    expect(files[0].items[0].content).toBe("Tag 1");
    expect(files[0].items[1].content).toBe("Tag 2");
  });
});

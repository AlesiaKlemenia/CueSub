import { act, renderHook } from "@testing-library/react";
import { SubtitleFile, SubtitleItem, ValidationRulesConfig } from "@types";

import * as downloadBlobModule from "../utils/downloadBlob";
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

  beforeAll(() => {
    // Mock URL object methods for Blob downloads in jsdom
    if (typeof window.URL.createObjectURL !== "function") {
      window.URL.createObjectURL = jest.fn(() => "blob:test");
    }
    if (typeof window.URL.revokeObjectURL !== "function") {
      window.URL.revokeObjectURL = jest.fn();
    }
  });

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

  it("opens warning modal when exporting file with suspected items", () => {
    const setFiles = jest.fn();

    const { result } = renderHook(() =>
      useSubtitleExport(mockFile, setFiles, mockValidationConfig, [])
    );

    act(() => {
      result.current.handleExport();
    });

    expect(result.current.warningOpen).toBe(true);
  });

  it("converts suspected items to confirmed_sign on handleConfirmExport and closes modal", () => {
    let files: SubtitleFile[] = [{ ...mockFile }];
    const setFiles = jest.fn((updater) => {
      files = typeof updater === "function" ? updater(files) : updater;
    });

    const { result } = renderHook(() =>
      useSubtitleExport(files[0], setFiles, mockValidationConfig, [])
    );

    act(() => {
      result.current.handleExport();
    });
    expect(result.current.warningOpen).toBe(true);

    act(() => {
      result.current.handleConfirmExport();
    });

    expect(setFiles).toHaveBeenCalled();
    expect(files[0].items[0].status).toBe("confirmed_sign");
    expect(result.current.warningOpen).toBe(false);
  });

  it("closes warning modal on handleCancelExport without modifying items", () => {
    const setFiles = jest.fn();

    const { result } = renderHook(() =>
      useSubtitleExport(mockFile, setFiles, mockValidationConfig, [])
    );

    act(() => {
      result.current.handleExport();
    });
    expect(result.current.warningOpen).toBe(true);

    act(() => {
      result.current.handleCancelExport();
    });

    expect(result.current.warningOpen).toBe(false);
    expect(setFiles).not.toHaveBeenCalled();
  });

  it("exports ASS file with _signs postfix for confirmed_sign and suspected items", () => {
    const setFiles = jest.fn();
    const downloadBlobSpy = jest
      .spyOn(downloadBlobModule, "downloadBlob")
      .mockImplementation(() => {});

    const { result } = renderHook(() =>
      useSubtitleExport(mockFile, setFiles, mockValidationConfig, [])
    );

    act(() => {
      result.current.handleExportAss();
    });

    expect(downloadBlobSpy).toHaveBeenCalledWith(expect.any(Blob), "test_signs.ass");
    downloadBlobSpy.mockRestore();
  });

  it("exports VTT file with _subs postfix in download attribute", () => {
    const setFiles = jest.fn();
    const cleanFile: SubtitleFile = {
      ...mockFile,
      items: [mockItems[1]], // normal status item
    };
    const downloadBlobSpy = jest
      .spyOn(downloadBlobModule, "downloadBlob")
      .mockImplementation(() => {});

    const { result } = renderHook(() =>
      useSubtitleExport(cleanFile, setFiles, mockValidationConfig, [])
    );

    act(() => {
      result.current.handleExport();
    });

    expect(downloadBlobSpy).toHaveBeenCalledWith(expect.any(Blob), "test_subs.vtt");
    downloadBlobSpy.mockRestore();
  });

  it("exports combined VTT and ASS files sequentially on handleExportCombined", () => {
    jest.useFakeTimers();
    const setFiles = jest.fn();
    const downloadBlobSpy = jest
      .spyOn(downloadBlobModule, "downloadBlob")
      .mockImplementation(() => {});

    const { result } = renderHook(() =>
      useSubtitleExport(mockFile, setFiles, mockValidationConfig, [])
    );

    act(() => {
      result.current.handleExportCombined();
    });

    // VTT export is triggered synchronously
    expect(downloadBlobSpy).toHaveBeenCalledTimes(1);
    expect(downloadBlobSpy).toHaveBeenNthCalledWith(1, expect.any(Blob), "test_subs.vtt");

    // ASS export is triggered after timer
    act(() => {
      jest.advanceTimersByTime(150);
    });

    expect(downloadBlobSpy).toHaveBeenCalledTimes(2);
    expect(downloadBlobSpy).toHaveBeenNthCalledWith(2, expect.any(Blob), "test_signs.ass");

    downloadBlobSpy.mockRestore();
    jest.useRealTimers();
  });
});

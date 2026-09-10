import { act, renderHook } from "@testing-library/react";
import { SubtitleFile } from "@types";

import { reencodeActiveFile, useFileStore } from "./useFileStore";

describe("useFileStore - reencodeActiveFile", () => {
  it("should correctly re-encode rawBuffer to items with new encoding", () => {
    const encoder = new TextEncoder();
    const rawBuffer = encoder.encode("1\n00:00:01,000 --> 00:00:02,000\nТестовая строка\n").buffer;

    const initialFiles: SubtitleFile[] = [
      {
        id: "file-1",
        name: "test.srt",
        encoding: "utf-8",
        rawBuffer,
        items: [],
      },
    ];

    const updatedFiles = reencodeActiveFile(initialFiles, "file-1", "utf-8", {
      uppercaseOnly: false,
      containsTags: false,
      sovetRomantica: false,
    });

    expect(updatedFiles[0].encoding).toBe("utf-8");
    expect(updatedFiles[0].items).toHaveLength(1);
    expect(updatedFiles[0].items[0].content).toBe("Тестовая строка");
  });

  it("should return unchanged files if activeFileId is null or not found", () => {
    const initialFiles: SubtitleFile[] = [
      {
        id: "file-1",
        name: "test.srt",
        encoding: "utf-8",
        items: [],
      },
    ];

    const resultNull = reencodeActiveFile(initialFiles, null, "windows-1251");
    expect(resultNull).toBe(initialFiles);

    const resultNotFound = reencodeActiveFile(initialFiles, "file-2", "windows-1251");
    expect(resultNotFound[0].encoding).toBe("utf-8");
  });

  it("should update encoding without throwing if rawBuffer is missing", () => {
    const initialFiles: SubtitleFile[] = [
      {
        id: "file-1",
        name: "test.srt",
        encoding: "utf-8",
        items: [],
      },
    ];

    const result = reencodeActiveFile(initialFiles, "file-1", "windows-1251");
    expect(result[0].encoding).toBe("windows-1251");
    expect(result[0].items).toEqual([]);
  });
});

describe("useFileStore - setEncoding hook behavior", () => {
  const onResetSelection = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should change encoding and update active file items synchronously without side effects in updaters", () => {
    const { result } = renderHook(() => useFileStore(onResetSelection));

    const encoder = new TextEncoder();
    const rawBuffer = encoder.encode("1\n00:00:01,000 --> 00:00:02,000\nHello World\n").buffer;

    const file: SubtitleFile = {
      id: "f-1",
      name: "sample.srt",
      encoding: "utf-8",
      rawBuffer,
      items: [],
    };

    act(() => {
      result.current.setFiles([file]);
      result.current.setActiveFileId("f-1");
    });

    expect(result.current.encoding).toBe("utf-8");
    expect(result.current.isReencoding).toBe(false);

    act(() => {
      result.current.setEncoding("utf-8"); // Same encoding: early return
    });

    expect(result.current.encoding).toBe("utf-8");

    act(() => {
      result.current.setEncoding("windows-1251");
    });

    expect(result.current.encoding).toBe("windows-1251");
    expect(result.current.isReencoding).toBe(false);
    expect(result.current.files[0].encoding).toBe("windows-1251");
    expect(result.current.files[0].items.length).toBe(1);
  });
});

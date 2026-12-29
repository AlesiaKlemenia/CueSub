import { act, renderHook } from "@testing-library/react";
import { type SubtitleFile } from "@types";
import { createElement, type ReactElement, type ReactNode, StrictMode } from "react";

import { reencodeActiveFile, useFileStore } from "./useFileStore";

const StrictModeWrapper = ({ children }: { children: ReactNode }): ReactElement =>
  createElement(StrictMode, null, children);

const createFile = (id: string, overrides: Partial<SubtitleFile> = {}): SubtitleFile => ({
  id,
  name: `${id}.srt`,
  encoding: "utf-8",
  items: [],
  ...overrides,
});

const createSrtBuffer = (content: string): ArrayBuffer => {
  const encoder = new TextEncoder();
  return encoder.encode(content).buffer;
};

describe("useFileStore - reencodeActiveFile", () => {
  it("should correctly re-encode rawBuffer to items with new encoding", () => {
    const rawBuffer = createSrtBuffer("1\n00:00:01,000 --> 00:00:02,000\nТестовая строка\n");

    const initialFiles: SubtitleFile[] = [
      createFile("file-1", {
        name: "test.srt",
        encoding: "utf-8",
        rawBuffer,
        items: [],
      }),
    ];

    const updatedFiles = reencodeActiveFile(initialFiles, "file-1", "utf-8", {
      uppercaseOnly: false,
      containsTags: false,
      sovetRomantica: false,
    });

    expect(updatedFiles[0]!.encoding).toBe("utf-8");
    expect(updatedFiles[0]!.items).toHaveLength(1);
    expect(updatedFiles[0]!.items[0]!.content).toBe("Тестовая строка");
  });

  it("should return unchanged files if activeFileId is null or not found", () => {
    const initialFiles: SubtitleFile[] = [createFile("file-1")];

    const resultNull = reencodeActiveFile(initialFiles, null, "windows-1251");
    expect(resultNull).toBe(initialFiles);

    const resultNotFound = reencodeActiveFile(initialFiles, "file-2", "windows-1251");
    expect(resultNotFound[0]!.encoding).toBe("utf-8");
  });

  it("should keep the file encoding unchanged if rawBuffer is missing", () => {
    const warnSpy = jest.spyOn(console, "warn").mockImplementation(() => {});
    const initialFiles: SubtitleFile[] = [createFile("file-1")];

    const result = reencodeActiveFile(initialFiles, "file-1", "windows-1251");

    expect(result[0]!).toBe(initialFiles[0]);
    expect(result[0]!.encoding).toBe("utf-8");
    expect(result[0]!.items).toEqual([]);
    expect(warnSpy).toHaveBeenCalledTimes(1);
    warnSpy.mockRestore();
  });
});

describe("useFileStore - setEncoding hook behavior", () => {
  const onResetSelection = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should change encoding and update active file items without side effects in updaters", () => {
    const { result } = renderHook(() => useFileStore(onResetSelection));

    const rawBuffer = createSrtBuffer("1\n00:00:01,000 --> 00:00:02,000\nHello World\n");
    const file = createFile("f-1", {
      name: "sample.srt",
      rawBuffer,
    });

    act(() => {
      result.current.setFiles([file]);
      result.current.setActiveFileId("f-1");
    });

    expect(result.current.encoding).toBe("utf-8");
    onResetSelection.mockClear();

    act(() => {
      result.current.setEncoding("utf-8"); // Same encoding: early return
    });

    expect(result.current.encoding).toBe("utf-8");
    expect(onResetSelection).not.toHaveBeenCalled();

    act(() => {
      result.current.setEncoding("windows-1251");
    });

    expect(result.current.encoding).toBe("windows-1251");
    expect(result.current.files[0]!.encoding).toBe("windows-1251");
    expect(result.current.files[0]!.items.length).toBe(1);
    expect(onResetSelection).toHaveBeenCalledTimes(1);
  });

  it("stores selected encoding as default when there is no active file", () => {
    const { result } = renderHook(() => useFileStore(onResetSelection));

    act(() => {
      result.current.setEncoding("windows-1251");
    });

    expect(result.current.encoding).toBe("windows-1251");
    expect(onResetSelection).not.toHaveBeenCalled();

    const utf8File = createFile("f-1");
    act(() => {
      result.current.setFiles([utf8File]);
      result.current.setActiveFileId("f-1");
    });

    expect(result.current.encoding).toBe("utf-8");
  });

  it("shows each file's own encoding when switching between files", () => {
    const { result } = renderHook(() => useFileStore(onResetSelection));

    const utf8File = createFile("utf-8-file", { encoding: "utf-8" });
    const cp1251File = createFile("cp1251-file", { encoding: "windows-1251" });

    act(() => {
      result.current.setFiles([utf8File, cp1251File]);
      result.current.setActiveFileId("utf-8-file");
    });
    expect(result.current.encoding).toBe("utf-8");

    act(() => {
      result.current.handleSwitchFile("cp1251-file");
    });
    expect(result.current.encoding).toBe("windows-1251");

    act(() => {
      result.current.handleSwitchFile("utf-8-file");
    });
    expect(result.current.encoding).toBe("utf-8");
  });

  it("does not change encoding or reset selection when active file has no rawBuffer", () => {
    const warnSpy = jest.spyOn(console, "warn").mockImplementation(() => {});
    const { result } = renderHook(() => useFileStore(onResetSelection));

    act(() => {
      result.current.setFiles([createFile("f-1")]);
      result.current.setActiveFileId("f-1");
    });
    onResetSelection.mockClear();

    act(() => {
      result.current.setEncoding("windows-1251");
    });

    expect(result.current.encoding).toBe("utf-8");
    expect(result.current.files[0]!.encoding).toBe("utf-8");
    expect(onResetSelection).not.toHaveBeenCalled();
    warnSpy.mockRestore();
  });
});

describe("useFileStore - file actions and selection reset", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("resets selection once when deleting the active file in StrictMode", () => {
    const onResetSelection = jest.fn();
    const { result } = renderHook(() => useFileStore(onResetSelection), {
      wrapper: StrictModeWrapper,
    });

    act(() => {
      result.current.setFiles([createFile("f-1"), createFile("f-2")]);
      result.current.setActiveFileId("f-1");
    });
    onResetSelection.mockClear();

    act(() => {
      result.current.handleDeleteFile("f-1");
    });

    expect(result.current.files.map((file) => file.id)).toEqual(["f-2"]);
    expect(result.current.activeFileId).toBe("f-2");
    expect(onResetSelection).toHaveBeenCalledTimes(1);
  });

  it("does not reset selection when deleting a non-active file", () => {
    const onResetSelection = jest.fn();
    const { result } = renderHook(() => useFileStore(onResetSelection));

    act(() => {
      result.current.setFiles([createFile("f-1"), createFile("f-2")]);
      result.current.setActiveFileId("f-1");
    });
    onResetSelection.mockClear();

    act(() => {
      result.current.handleDeleteFile("f-2");
    });

    expect(result.current.files.map((file) => file.id)).toEqual(["f-1"]);
    expect(result.current.activeFileId).toBe("f-1");
    expect(onResetSelection).not.toHaveBeenCalled();
  });

  it("resets selection when clearing all files in StrictMode", () => {
    const onResetSelection = jest.fn();
    const { result } = renderHook(() => useFileStore(onResetSelection), {
      wrapper: StrictModeWrapper,
    });

    act(() => {
      result.current.setFiles([createFile("f-1")]);
      result.current.setActiveFileId("f-1");
    });
    onResetSelection.mockClear();

    act(() => {
      result.current.handleClearAllFiles();
    });

    expect(result.current.files).toEqual([]);
    expect(result.current.activeFileId).toBeNull();
    expect(onResetSelection).toHaveBeenCalledTimes(1);
  });
});

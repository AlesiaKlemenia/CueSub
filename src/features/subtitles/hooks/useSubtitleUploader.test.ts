import { renderHook, type RenderHookResult, waitFor } from "@testing-library/react";
import { type ValidationRulesConfig } from "@types";
import { translations } from "@utils/i18n";

import { useSubtitleUploader, type UseSubtitleUploaderReturn } from "./useSubtitleUploader";

const defaultValidationConfig: ValidationRulesConfig = {
  uppercaseOnly: true,
  containsTags: true,
  sovetRomantica: false,
};

const createUploader = (
  overrides: Record<string, unknown> = {}
): RenderHookResult<UseSubtitleUploaderReturn, unknown> =>
  renderHook(() =>
    useSubtitleUploader({
      encoding: "utf-8",
      validationConfig: defaultValidationConfig,
      setFiles: jest.fn(),
      setActiveFileId: jest.fn(),
      setStatusSort: jest.fn(),
      setFileErrorMsg: jest.fn(),
      setIsUploading: jest.fn(),
      onResetSelection: jest.fn(),
      t: translations.en,
      ...overrides,
    } as Parameters<typeof useSubtitleUploader>[0])
  );

describe("useSubtitleUploader batch processing", () => {
  it("should process files in order using Promise.all and set the first file active", async () => {
    const setFiles = jest.fn();
    const setActiveFileId = jest.fn();
    const setStatusSort = jest.fn();
    const setFileErrorMsg = jest.fn();
    const setIsUploading = jest.fn();
    const onResetSelection = jest.fn();

    const validationConfig: ValidationRulesConfig = {
      uppercaseOnly: true,
      containsTags: true,
      sovetRomantica: false,
    };

    const { result } = renderHook(() =>
      useSubtitleUploader({
        encoding: "utf-8",
        validationConfig,
        setFiles,
        setActiveFileId,
        setStatusSort,
        setFileErrorMsg,
        setIsUploading,
        onResetSelection,
        t: translations.en,
      })
    );

    const file1 = new File(["1\n00:00:01,000 --> 00:00:03,000\nHello"], "first.srt", {
      type: "text/plain",
    });
    const file2 = new File(["1\n00:00:01,000 --> 00:00:03,000\nWorld"], "second.srt", {
      type: "text/plain",
    });

    const fileList = [file1, file2] as unknown as FileList;

    result.current.handleUploadFiles(fileList);

    // Wait for async Promise.all to resolve
    await new Promise((r) => setTimeout(r, 50));

    expect(setFiles).toHaveBeenCalledTimes(1);
    const addedFiles = setFiles.mock.calls[0][0]([]);
    expect(addedFiles).toHaveLength(2);
    expect(addedFiles[0].name).toBe("first.srt");
    expect(addedFiles[1].name).toBe("second.srt");

    // Ensure the first uploaded file is set as active
    expect(setActiveFileId).toHaveBeenCalledWith(addedFiles[0].id);
    expect(onResetSelection).toHaveBeenCalled();
  });

  it("should abort previous upload if a new upload is initiated", async () => {
    const setFiles = jest.fn();
    const setActiveFileId = jest.fn();
    const setStatusSort = jest.fn();
    const setFileErrorMsg = jest.fn();
    const setIsUploading = jest.fn();
    const onResetSelection = jest.fn();

    const validationConfig: ValidationRulesConfig = {
      uppercaseOnly: true,
      containsTags: true,
      sovetRomantica: false,
    };

    const { result } = renderHook(() =>
      useSubtitleUploader({
        encoding: "utf-8",
        validationConfig,
        setFiles,
        setActiveFileId,
        setStatusSort,
        setFileErrorMsg,
        setIsUploading,
        onResetSelection,
        t: translations.en,
      })
    );

    const file1 = new File(["1\n00:00:01,000 --> 00:00:03,000\nHello 1"], "upload1.srt", {
      type: "text/plain",
    });
    const file2 = new File(["1\n00:00:01,000 --> 00:00:03,000\nHello 2"], "upload2.srt", {
      type: "text/plain",
    });

    // Start first upload and immediately start second upload
    result.current.handleUploadFiles([file1] as unknown as FileList);
    result.current.handleUploadFiles([file2] as unknown as FileList);

    await new Promise((r) => setTimeout(r, 60));

    // Only the second upload should have committed
    expect(setFiles).toHaveBeenCalledTimes(1);
    const addedFiles = setFiles.mock.calls[0][0]([]);
    expect(addedFiles).toHaveLength(1);
    expect(addedFiles[0].name).toBe("upload2.srt");
  });

  it("should abort pending upload on unmount", async () => {
    const setFiles = jest.fn();
    const setActiveFileId = jest.fn();
    const setStatusSort = jest.fn();
    const setFileErrorMsg = jest.fn();
    const setIsUploading = jest.fn();
    const onResetSelection = jest.fn();

    const validationConfig: ValidationRulesConfig = {
      uppercaseOnly: true,
      containsTags: true,
      sovetRomantica: false,
    };

    const { result, unmount } = renderHook(() =>
      useSubtitleUploader({
        encoding: "utf-8",
        validationConfig,
        setFiles,
        setActiveFileId,
        setStatusSort,
        setFileErrorMsg,
        setIsUploading,
        onResetSelection,
        t: translations.en,
      })
    );

    const file = new File(["1\n00:00:01,000 --> 00:00:03,000\nHello"], "unmount.srt", {
      type: "text/plain",
    });

    result.current.handleUploadFiles([file] as unknown as FileList);
    unmount();

    await new Promise((r) => setTimeout(r, 60));

    expect(setFiles).not.toHaveBeenCalled();
  });

  it("should output localized error message when an unsupported extension is uploaded", () => {
    const setFiles = jest.fn();
    const setActiveFileId = jest.fn();
    const setStatusSort = jest.fn();
    const setFileErrorMsg = jest.fn();
    const setIsUploading = jest.fn();
    const onResetSelection = jest.fn();

    const validationConfig: ValidationRulesConfig = {
      uppercaseOnly: true,
      containsTags: true,
      sovetRomantica: false,
    };

    const customRu = {
      ...jest.requireActual("@utils/i18n").translations.ru,
      errorUnsupportedFormat: "ФОРМАТ {ext} НЕ ПОДДЕРЖИВАЕТСЯ",
      errorFileEmpty: "ФАЙЛ {name} ПУСТ",
    };

    const { result } = renderHook(() =>
      useSubtitleUploader({
        encoding: "utf-8",
        validationConfig,
        setFiles,
        setActiveFileId,
        setStatusSort,
        setFileErrorMsg,
        setIsUploading,
        onResetSelection,
        t: customRu,
      })
    );

    const unsupportedFile = new File(["some text"], "subs.txt", { type: "text/plain" });
    result.current.handleUploadFiles([unsupportedFile] as unknown as FileList);

    expect(setFileErrorMsg).toHaveBeenCalledWith("ФОРМАТ .txt НЕ ПОДДЕРЖИВАЕТСЯ");
  });

  it("should output localized error message when an empty file is uploaded", () => {
    const setFiles = jest.fn();
    const setActiveFileId = jest.fn();
    const setStatusSort = jest.fn();
    const setFileErrorMsg = jest.fn();
    const setIsUploading = jest.fn();
    const onResetSelection = jest.fn();

    const validationConfig: ValidationRulesConfig = {
      uppercaseOnly: true,
      containsTags: true,
      sovetRomantica: false,
    };

    const customRu = {
      ...jest.requireActual("@utils/i18n").translations.ru,
      errorFileEmpty: "ФАЙЛ {name} ПУСТ",
    };

    const { result } = renderHook(() =>
      useSubtitleUploader({
        encoding: "utf-8",
        validationConfig,
        setFiles,
        setActiveFileId,
        setStatusSort,
        setFileErrorMsg,
        setIsUploading,
        onResetSelection,
        t: customRu,
      })
    );

    const emptyFile = new File([], "empty.srt", { type: "text/plain" });
    result.current.handleUploadFiles([emptyFile] as unknown as FileList);

    expect(setFileErrorMsg).toHaveBeenCalledWith("ФАЙЛ empty.srt ПУСТ");
  });

  it("should trigger setFileWarningModal when uploading non-standard .ass file missing Format: line", async () => {
    const setFiles = jest.fn();
    const setActiveFileId = jest.fn();
    const setStatusSort = jest.fn();
    const setFileErrorMsg = jest.fn();
    const setFileWarningModal = jest.fn();
    const setIsUploading = jest.fn();
    const onResetSelection = jest.fn();

    const validationConfig: ValidationRulesConfig = {
      uppercaseOnly: true,
      containsTags: true,
      sovetRomantica: false,
    };

    const { result } = renderHook(() =>
      useSubtitleUploader({
        encoding: "utf-8",
        validationConfig,
        setFiles,
        setActiveFileId,
        setStatusSort,
        setFileErrorMsg,
        setFileWarningModal,
        setIsUploading,
        onResetSelection,
        t: translations.en,
      })
    );

    const nonStandardAssContent = `[Events]
Dialogue: 0,0:01:20.15,0:01:23.50,Default,Narrator,0000,0000,0000,,Hello from non-standard ASS
`;
    const nonStandardFile = new File([nonStandardAssContent], "test_non_standard.ass", {
      type: "text/plain",
    });

    result.current.handleUploadFiles([nonStandardFile] as unknown as FileList);

    await new Promise((r) => setTimeout(r, 50));

    expect(setFiles).toHaveBeenCalledTimes(1);
    expect(setFileWarningModal).toHaveBeenCalledWith(
      expect.objectContaining({
        isOpen: true,
        title: expect.any(String),
        message: expect.stringContaining("test_non_standard.ass"),
      })
    );
  });

  it("uploads valid files from a mixed batch and reports invalid files", async () => {
    const setFiles = jest.fn();
    const setActiveFileId = jest.fn();
    const setFileErrorMsg = jest.fn();
    const setIsUploading = jest.fn();
    const onResetSelection = jest.fn();
    const { result } = createUploader({
      setFiles,
      setActiveFileId,
      setFileErrorMsg,
      setIsUploading,
      onResetSelection,
    });

    const validFile = new File(["1\n00:00:01,000 --> 00:00:03,000\nHello"], "valid.srt", {
      type: "text/plain",
    });
    const invalidFile = new File(["text"], "notes.txt", { type: "text/plain" });

    result.current.handleUploadFiles([invalidFile, validFile] as unknown as FileList);

    await waitFor(() => {
      expect(setFiles).toHaveBeenCalledTimes(1);
    });

    const addedFiles = setFiles.mock.calls[0][0]([]);
    expect(addedFiles).toHaveLength(1);
    expect(addedFiles[0].name).toBe("valid.srt");
    expect(setActiveFileId).toHaveBeenCalledWith(addedFiles[0].id);
    expect(onResetSelection).toHaveBeenCalledTimes(1);
    expect(setFileErrorMsg).toHaveBeenCalledWith(
      translations.en.errorUnsupportedFormat.replace("{ext}", ".txt")
    );
    expect(setIsUploading).toHaveBeenLastCalledWith(false);
  });

  it("reports a file without an extension without a malformed extension in the message", () => {
    const setFileErrorMsg = jest.fn();
    const { result } = createUploader({ setFileErrorMsg });

    const fileWithoutExtension = new File(["content"], "notes", { type: "text/plain" });
    result.current.handleUploadFiles([fileWithoutExtension] as unknown as FileList);

    expect(setFileErrorMsg).toHaveBeenCalledWith(
      translations.en.errorUnsupportedFormat.replace("{ext}", "notes")
    );
    const message = setFileErrorMsg.mock.calls[0][0] as string;
    expect(message).not.toMatch(/\.e\b/);
  });

  it("aggregates validation errors from several files into a single newline-separated message", () => {
    const setFileErrorMsg = jest.fn();
    const { result } = createUploader({ setFileErrorMsg });

    const unsupportedFile = new File(["text"], "notes.txt", { type: "text/plain" });
    const emptyFile = new File([], "empty.srt", { type: "text/plain" });

    result.current.handleUploadFiles([unsupportedFile, emptyFile] as unknown as FileList);

    const expected = [
      translations.en.errorUnsupportedFormat.replace("{ext}", ".txt"),
      translations.en.errorFileEmpty.replace("{name}", "empty.srt"),
    ].join("\n");
    const nonEmptyErrorCalls = setFileErrorMsg.mock.calls.filter(
      ([message]) => typeof message === "string" && message !== ""
    );
    expect(nonEmptyErrorCalls).toHaveLength(1);
    expect(nonEmptyErrorCalls[0][0]).toBe(expected);
  });

  it("reads each file exactly once as an ArrayBuffer", async () => {
    const readAsArrayBufferSpy = jest.spyOn(FileReader.prototype, "readAsArrayBuffer");
    const readAsTextSpy = jest.spyOn(FileReader.prototype, "readAsText");
    const setFiles = jest.fn();
    const { result } = createUploader({ setFiles });

    const firstFile = new File(["1\n00:00:01,000 --> 00:00:03,000\nOne"], "one.srt", {
      type: "text/plain",
    });
    const secondFile = new File(["1\n00:00:01,000 --> 00:00:03,000\nTwo"], "two.srt", {
      type: "text/plain",
    });

    result.current.handleUploadFiles([firstFile, secondFile] as unknown as FileList);

    await waitFor(() => {
      expect(setFiles).toHaveBeenCalledTimes(1);
    });

    expect(readAsArrayBufferSpy).toHaveBeenCalledTimes(2);
    expect(readAsTextSpy).not.toHaveBeenCalled();

    readAsArrayBufferSpy.mockRestore();
    readAsTextSpy.mockRestore();
  });

  it("shows a warning modal for ASS files missing the [Events] section", async () => {
    const setFileErrorMsg = jest.fn();
    const setFileWarningModal = jest.fn();
    const setFiles = jest.fn();
    const { result } = createUploader({ setFileErrorMsg, setFileWarningModal, setFiles });
    const warnSpy = jest.spyOn(console, "warn").mockImplementation(() => {});

    const assWithoutEvents = new File(["[Script Info]\nTitle: Empty\n"], "no_events.ass", {
      type: "text/plain",
    });

    result.current.handleUploadFiles([assWithoutEvents] as unknown as FileList);

    await waitFor(() => {
      expect(setFileWarningModal).toHaveBeenCalledTimes(1);
    });

    expect(setFiles).not.toHaveBeenCalled();
    expect(setFileWarningModal).toHaveBeenCalledWith(
      expect.objectContaining({
        isOpen: true,
        title: translations.en.warningMissingEventsTitle,
        message: expect.stringContaining("no_events.ass"),
      })
    );
    expect(setFileErrorMsg).toHaveBeenCalledWith(
      translations.en.errorNoSubtitleEvents.replace("{name}", "no_events.ass")
    );

    warnSpy.mockRestore();
  });
});

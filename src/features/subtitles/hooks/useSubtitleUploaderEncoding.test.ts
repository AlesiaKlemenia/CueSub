import { renderHook, waitFor } from "@testing-library/react";
import { translations } from "@utils/i18n";

import { useSubtitleUploader } from "./useSubtitleUploader";

describe("useSubtitleUploader encoding auto-detection", () => {
  it("falls back to windows-1251 when UTF-8 decoding fails", async () => {
    const setFiles = jest.fn();
    const setActiveFileId = jest.fn();
    const setStatusSort = jest.fn();
    const setFileErrorMsg = jest.fn();
    const setIsUploading = jest.fn();
    const onResetSelection = jest.fn();

    const validationConfig = {
      uppercaseOnly: false,
      containsTags: false,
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

    // Valid SRT timing in ASCII followed by "Привет" encoded in Windows-1251.
    const asciiHeader = new TextEncoder().encode("1\n00:00:01,000 --> 00:00:02,000\n");
    const cyrillicBytes = new Uint8Array([0xcf, 0xf0, 0xe8, 0xe2, 0xe5, 0xf2]);
    const trailingNewline = new TextEncoder().encode("\n");
    const bytes = new Uint8Array(
      asciiHeader.length + cyrillicBytes.length + trailingNewline.length
    );
    bytes.set(asciiHeader, 0);
    bytes.set(cyrillicBytes, asciiHeader.length);
    bytes.set(trailingNewline, asciiHeader.length + cyrillicBytes.length);

    const mockFile = new File([bytes.buffer], "cyrillic.srt", { type: "text/plain" });

    result.current.handleUploadFiles([mockFile] as unknown as FileList);

    await waitFor(() => {
      expect(setFiles).toHaveBeenCalledTimes(1);
    });

    const addedFiles = setFiles.mock.calls[0][0]([]);
    expect(addedFiles[0].encoding).toBe("windows-1251");
    expect(addedFiles[0].items[0].content).toBe("Привет");
    expect(addedFiles[0].rawBuffer).toBeDefined();
    expect(setFileErrorMsg).not.toHaveBeenCalledWith(expect.stringContaining("not supported"));
  });
});

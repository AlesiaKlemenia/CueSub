import { renderHook, waitFor } from "@testing-library/react";
import { translations } from "@utils/i18n";

import { useSubtitleUploader } from "./useSubtitleUploader";

describe("useSubtitleUploader encoding auto-detection", () => {
  it("should auto-detect windows-1251 if UTF-8 reading produces replacement character", async () => {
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

    // Create a mock File with valid SRT timing and replacement char when read as utf-8
    const mockFile = new File(
      ["1\n00:00:01,000 --> 00:00:02,000\nПривет \uFFFD\n"],
      "cyrillic.srt",
      { type: "text/plain" }
    );

    result.current.handleUploadFiles([mockFile] as unknown as FileList);

    await waitFor(() => {
      expect(setFiles).toHaveBeenCalledTimes(1);
    });

    const addedFiles = setFiles.mock.calls[0][0]([]);
    expect(addedFiles[0].encoding).toBe("windows-1251");
    expect(addedFiles[0].rawBuffer).toBeDefined();
  });
});

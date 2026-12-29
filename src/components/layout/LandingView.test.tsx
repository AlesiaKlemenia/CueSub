import { fireEvent, render, screen } from "@testing-library/react";
import { translations } from "@utils/i18n";

import { useSubtitleActions } from "../../features/subtitles/context/SubtitleActionsContext";
import { useSubtitleData } from "../../features/subtitles/context/SubtitleDataContext";
import { LandingView } from "./LandingView";

jest.mock("lucide-react", () => ({
  Loader2: () => <span data-testid="loader-icon" />,
  UploadCloud: () => <span data-testid="upload-cloud-icon" />,
}));

jest.mock("../../features/subtitles/context/SubtitleDataContext", () => ({
  useSubtitleData: jest.fn(),
}));

jest.mock("../../features/subtitles/context/SubtitleActionsContext", () => ({
  useSubtitleActions: jest.fn(),
}));

describe("LandingView", () => {
  const setEncoding = jest.fn();
  const handleUploadFiles = jest.fn();

  const mockContext = (overrides: Record<string, unknown> = {}): void => {
    const { encoding, fileErrorMsg, isUploading, ...rest } = overrides;
    (useSubtitleData as unknown as jest.Mock).mockReturnValue({
      encoding: "utf-8",
      fileErrorMsg: "",
      isUploading: false,
      ...(encoding !== undefined ? { encoding } : {}),
      ...(fileErrorMsg !== undefined ? { fileErrorMsg } : {}),
      ...(isUploading !== undefined ? { isUploading } : {}),
    });
    (useSubtitleActions as unknown as jest.Mock).mockReturnValue({
      setEncoding,
      handleUploadFiles,
      ...rest,
    });
  };

  beforeEach(() => {
    jest.clearAllMocks();
    mockContext();
  });

  it("uses an accessible dropzone button that opens the file input by click and keyboard", () => {
    const { container } = render(<LandingView t={translations.en} />);
    const dropzone = screen.getByRole("button", { name: translations.en.dragDropTitle });
    expect(dropzone).toHaveAttribute("type", "button");
    expect(dropzone).toHaveAttribute("tabindex", "0");

    const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement;
    const clickSpy = jest.spyOn(fileInput, "click").mockImplementation(() => {});

    fireEvent.click(dropzone);
    expect(clickSpy).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(dropzone, { key: "Enter" });
    expect(clickSpy).toHaveBeenCalledTimes(2);

    fireEvent.keyDown(dropzone, { key: " " });
    expect(clickSpy).toHaveBeenCalledTimes(3);

    clickSpy.mockRestore();
  });

  it("keeps the encoding select outside the dropzone button and validates changes", () => {
    render(<LandingView t={translations.en} />);

    const dropzone = screen.getByRole("button", { name: translations.en.dragDropTitle });
    const select = screen.getByRole("combobox", { name: `${translations.en.encoding}:` });

    expect(dropzone.contains(select)).toBe(false);
    expect(dropzone.querySelector("select")).toBeNull();

    fireEvent.change(select, { target: { value: "windows-1251" } });
    expect(setEncoding).toHaveBeenCalledWith("windows-1251");
  });

  it("announces upload errors as an alert preserving line breaks", () => {
    mockContext({ fileErrorMsg: "First error\nSecond error" });
    render(<LandingView t={translations.en} />);

    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("First error");
    expect(alert).toHaveTextContent("Second error");
    expect(alert).toHaveAttribute("aria-live", "polite");
    expect(alert.className).toContain("whitespace-pre-line");
  });
});

import { fireEvent, render, screen } from "@testing-library/react";
import { SubtitleFile } from "@types";
import { translations } from "@utils/i18n";

import { SidebarFileList } from "./SidebarFileList";

jest.mock("lucide-react", () => ({
  FileText: () => <span data-testid="file-text-icon" />,
  Plus: () => <span data-testid="plus-icon" />,
  Trash2: () => <span data-testid="trash2-icon" />,
}));

const mockFiles: SubtitleFile[] = [
  {
    id: "file-1",
    name: "test1.ass",
    encoding: "utf-8",
    items: [],
  },
  {
    id: "file-2",
    name: "test2.srt",
    encoding: "utf-8",
    items: [],
  },
];

describe("SidebarFileList", () => {
  const mockOnSwitchFile = jest.fn();
  const mockOnUploadFiles = jest.fn();
  const mockOnDeleteFile = jest.fn();
  const mockOnEncodingChange = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("asks for confirmation before deleting a file when confirm is accepted", () => {
    const confirmSpy = jest.spyOn(window, "confirm").mockImplementation(() => true);

    render(
      <SidebarFileList
        files={mockFiles}
        activeFileId="file-1"
        encoding="utf-8"
        onSwitchFile={mockOnSwitchFile}
        onUploadFiles={mockOnUploadFiles}
        onDeleteFile={mockOnDeleteFile}
        onEncodingChange={mockOnEncodingChange}
        t={translations.ru}
      />
    );

    const deleteButtons = screen.getAllByTitle(translations.ru.removeFile);
    fireEvent.click(deleteButtons[0]);

    expect(confirmSpy).toHaveBeenCalledWith(translations.ru.confirmDeleteFile);
    expect(mockOnDeleteFile).toHaveBeenCalledWith("file-1");

    confirmSpy.mockRestore();
  });

  it("does not delete a file when confirmation is cancelled", () => {
    const confirmSpy = jest.spyOn(window, "confirm").mockImplementation(() => false);

    render(
      <SidebarFileList
        files={mockFiles}
        activeFileId="file-1"
        encoding="utf-8"
        onSwitchFile={mockOnSwitchFile}
        onUploadFiles={mockOnUploadFiles}
        onDeleteFile={mockOnDeleteFile}
        onEncodingChange={mockOnEncodingChange}
        t={translations.ru}
      />
    );

    const deleteButtons = screen.getAllByTitle(translations.ru.removeFile);
    fireEvent.click(deleteButtons[0]);

    expect(confirmSpy).toHaveBeenCalledWith(translations.ru.confirmDeleteFile);
    expect(mockOnDeleteFile).not.toHaveBeenCalled();

    confirmSpy.mockRestore();
  });

  it("renders files sorted alphabetically by name", () => {
    const unsortedFiles: SubtitleFile[] = [
      { id: "file-z", name: "zeta.srt", encoding: "utf-8", items: [] },
      { id: "file-a", name: "alpha.srt", encoding: "utf-8", items: [] },
      { id: "file-m", name: "beta.srt", encoding: "utf-8", items: [] },
    ];

    render(
      <SidebarFileList
        files={unsortedFiles}
        activeFileId="file-z"
        encoding="utf-8"
        onSwitchFile={mockOnSwitchFile}
        onUploadFiles={mockOnUploadFiles}
        onDeleteFile={mockOnDeleteFile}
        onEncodingChange={mockOnEncodingChange}
        t={translations.ru}
      />
    );

    const renderedFileNames = screen.getAllByText(/\.srt$/i).map((el) => el.textContent);

    expect(renderedFileNames).toEqual(["alpha.srt", "beta.srt", "zeta.srt"]);
  });
});

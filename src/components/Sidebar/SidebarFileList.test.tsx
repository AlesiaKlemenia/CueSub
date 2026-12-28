import { fireEvent, render, screen } from "@testing-library/react";
import { type SubtitleFile } from "@types";
import { translations } from "@utils/i18n";

import { SidebarFileList } from "./SidebarFileList";

jest.mock("lucide-react", () => ({
  FileText: () => <span data-testid="file-text-icon" />,
  Plus: () => <span data-testid="plus-icon" />,
  Trash2: () => <span data-testid="trash2-icon" />,
  X: () => <span data-testid="x-icon" />,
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
  const mockOnClearAllFiles = jest.fn();
  const mockOnEncodingChange = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("opens confirm modal before deleting a file and calls onDeleteFile on confirm", () => {
    render(
      <SidebarFileList
        files={mockFiles}
        activeFileId="file-1"
        encoding="utf-8"
        onSwitchFile={mockOnSwitchFile}
        onUploadFiles={mockOnUploadFiles}
        onDeleteFile={mockOnDeleteFile}
        onClearAllFiles={mockOnClearAllFiles}
        onEncodingChange={mockOnEncodingChange}
        t={translations.ru}
      />
    );

    const deleteButtons = screen.getAllByTitle(translations.ru.removeFile);
    fireEvent.click(deleteButtons[0]!);

    // Modal is opened
    expect(screen.getByText(translations.ru.confirmDeleteFile)).toBeInTheDocument();

    // Click confirm in modal
    const confirmBtn = screen.getByRole("button", { name: translations.ru.delete });
    fireEvent.click(confirmBtn);

    expect(mockOnDeleteFile).toHaveBeenCalledWith("file-1");
  });

  it("does not delete a file when modal confirmation is cancelled", () => {
    render(
      <SidebarFileList
        files={mockFiles}
        activeFileId="file-1"
        encoding="utf-8"
        onSwitchFile={mockOnSwitchFile}
        onUploadFiles={mockOnUploadFiles}
        onDeleteFile={mockOnDeleteFile}
        onClearAllFiles={mockOnClearAllFiles}
        onEncodingChange={mockOnEncodingChange}
        t={translations.ru}
      />
    );

    const deleteButtons = screen.getAllByTitle(translations.ru.removeFile);
    fireEvent.click(deleteButtons[0]!);

    expect(screen.getByText(translations.ru.confirmDeleteFile)).toBeInTheDocument();

    const cancelBtn = screen.getByRole("button", { name: translations.ru.cancel });
    fireEvent.click(cancelBtn);

    expect(mockOnDeleteFile).not.toHaveBeenCalled();
    expect(screen.queryByText(translations.ru.confirmDeleteFile)).not.toBeInTheDocument();
  });

  it("renders file rows as buttons and switches files on click", () => {
    render(
      <SidebarFileList
        files={mockFiles}
        activeFileId="file-1"
        encoding="utf-8"
        onSwitchFile={mockOnSwitchFile}
        onUploadFiles={mockOnUploadFiles}
        onDeleteFile={mockOnDeleteFile}
        onClearAllFiles={mockOnClearAllFiles}
        onEncodingChange={mockOnEncodingChange}
        t={translations.ru}
      />
    );

    const fileButton = screen.getByRole("button", { name: "test1.ass" });
    expect(fileButton).toHaveAttribute("type", "button");
    expect(fileButton).toHaveAttribute("aria-current", "true");
    fireEvent.click(fileButton);
    expect(mockOnSwitchFile).toHaveBeenCalledWith("file-1");

    const deleteButton = screen.getAllByRole("button", { name: translations.ru.removeFile })[0]!;
    expect(deleteButton.className).toContain("focus-visible:opacity-100");
    expect(deleteButton.className).toContain("md:opacity-0");
    expect(deleteButton.className).toContain("md:group-hover:opacity-100");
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
        onClearAllFiles={mockOnClearAllFiles}
        onEncodingChange={mockOnEncodingChange}
        t={translations.ru}
      />
    );

    const renderedFileNames = screen.getAllByText(/\.srt$/i).map((el) => el.textContent);

    expect(renderedFileNames).toEqual(["alpha.srt", "beta.srt", "zeta.srt"]);
  });

  it("opens confirm modal before clearing all files and calls onClearAllFiles when confirmed", () => {
    render(
      <SidebarFileList
        files={mockFiles}
        activeFileId="file-1"
        encoding="utf-8"
        onSwitchFile={mockOnSwitchFile}
        onUploadFiles={mockOnUploadFiles}
        onDeleteFile={mockOnDeleteFile}
        onClearAllFiles={mockOnClearAllFiles}
        onEncodingChange={mockOnEncodingChange}
        t={translations.ru}
      />
    );

    const clearAllBtn = screen.getByRole("button", {
      name: new RegExp(translations.ru.clearAllFiles, "i"),
    });
    fireEvent.click(clearAllBtn);

    expect(screen.getByText(translations.ru.confirmClearAll)).toBeInTheDocument();

    // Confirm button in the modal
    const confirmButtons = screen.getAllByRole("button", {
      name: new RegExp(translations.ru.clearAllFiles, "i"),
    });
    // The button inside the modal footer
    fireEvent.click(confirmButtons[confirmButtons.length - 1]!);

    expect(mockOnClearAllFiles).toHaveBeenCalledTimes(1);
  });

  it("does not clear files when clear all confirmation modal is cancelled", () => {
    render(
      <SidebarFileList
        files={mockFiles}
        activeFileId="file-1"
        encoding="utf-8"
        onSwitchFile={mockOnSwitchFile}
        onUploadFiles={mockOnUploadFiles}
        onDeleteFile={mockOnDeleteFile}
        onClearAllFiles={mockOnClearAllFiles}
        onEncodingChange={mockOnEncodingChange}
        t={translations.ru}
      />
    );

    const clearAllBtn = screen.getByRole("button", {
      name: new RegExp(translations.ru.clearAllFiles, "i"),
    });
    fireEvent.click(clearAllBtn);

    expect(screen.getByText(translations.ru.confirmClearAll)).toBeInTheDocument();

    const cancelBtn = screen.getByRole("button", { name: translations.ru.cancel });
    fireEvent.click(cancelBtn);

    expect(mockOnClearAllFiles).not.toHaveBeenCalled();
    expect(screen.queryByText(translations.ru.confirmClearAll)).not.toBeInTheDocument();
  });
});

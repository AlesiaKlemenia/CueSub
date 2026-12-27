import { fireEvent, render, screen } from "@testing-library/react";
import { SubtitleFile } from "@types";
import { translations } from "@utils/i18n";

import { Sidebar } from "./Sidebar";

jest.mock("lucide-react", () => ({
  FileText: () => <span data-testid="file-text-icon" />,
  Plus: () => <span data-testid="plus-icon" />,
  Trash2: () => <span data-testid="trash2-icon" />,
  X: () => <span data-testid="x-icon" />,
  Settings: () => <span data-testid="settings-icon" />,
  Sliders: () => <span data-testid="sliders-icon" />,
  FolderOpen: () => <span data-testid="folder-open-icon" />,
  HelpCircle: () => <span data-testid="help-circle-icon" />,
}));

const mockFiles: SubtitleFile[] = [
  {
    id: "file-1",
    name: "test1.ass",
    encoding: "utf-8",
    items: [],
  },
];

describe("Sidebar", () => {
  const mockOnSwitchFile = jest.fn();
  const mockOnUploadFiles = jest.fn();
  const mockOnDeleteFile = jest.fn();
  const mockOnClearAllFiles = jest.fn();
  const mockOnOpenSettings = jest.fn();
  const mockOnClose = jest.fn();
  const mockOnEncodingChange = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("renders backdrop and calls onClose when backdrop is clicked", () => {
    render(
      <Sidebar
        files={mockFiles}
        activeFileId="file-1"
        encoding="utf-8"
        onSwitchFile={mockOnSwitchFile}
        onUploadFiles={mockOnUploadFiles}
        onDeleteFile={mockOnDeleteFile}
        onClearAllFiles={mockOnClearAllFiles}
        onOpenSettings={mockOnOpenSettings}
        onClose={mockOnClose}
        onEncodingChange={mockOnEncodingChange}
        width={280}
        t={translations.ru}
      />
    );

    const backdrop = screen.getByTestId("sidebar-backdrop");
    expect(backdrop).toBeInTheDocument();

    fireEvent.click(backdrop);
    expect(mockOnClose).toHaveBeenCalledTimes(1);
  });

  it("calls onClose when Escape key is pressed", () => {
    render(
      <Sidebar
        files={mockFiles}
        activeFileId="file-1"
        encoding="utf-8"
        onSwitchFile={mockOnSwitchFile}
        onUploadFiles={mockOnUploadFiles}
        onDeleteFile={mockOnDeleteFile}
        onClearAllFiles={mockOnClearAllFiles}
        onOpenSettings={mockOnOpenSettings}
        onClose={mockOnClose}
        onEncodingChange={mockOnEncodingChange}
        width={280}
        t={translations.ru}
      />
    );

    fireEvent.keyDown(window, { key: "Escape" });
    expect(mockOnClose).toHaveBeenCalledTimes(1);
  });

  it("handles drag enter, drag leave, and drop events on sidebar", () => {
    render(
      <Sidebar
        files={mockFiles}
        activeFileId="file-1"
        encoding="utf-8"
        onSwitchFile={mockOnSwitchFile}
        onUploadFiles={mockOnUploadFiles}
        onDeleteFile={mockOnDeleteFile}
        onClearAllFiles={mockOnClearAllFiles}
        onOpenSettings={mockOnOpenSettings}
        onClose={mockOnClose}
        onEncodingChange={mockOnEncodingChange}
        width={280}
        t={translations.ru}
      />
    );

    const aside = screen.getByRole("complementary");
    expect(aside).toHaveStyle({ width: "280px" });

    // Drag enter
    fireEvent.dragEnter(aside, {
      dataTransfer: { items: [{ kind: "file" }] },
    });

    // Drag over
    fireEvent.dragOver(aside);

    // Drag leave
    fireEvent.dragLeave(aside);

    // Drop
    const file = new File(["content"], "drop.srt", { type: "text/plain" });
    fireEvent.drop(aside, {
      dataTransfer: { files: [file] },
    });

    expect(mockOnUploadFiles).toHaveBeenCalled();
  });

  // Characterization (этап 0): фиксирует текущий баг — drop на сайдбар всплывает к родителю
  // (MainAppContent) и файлы загружаются дважды. Этап 6 перепишет тест под одиночную загрузку.
  it("characterization: drop on sidebar bubbles to parent and uploads files twice", () => {
    const parentOnDrop = jest.fn((e: React.DragEvent<HTMLDivElement>) => {
      mockOnUploadFiles(e.dataTransfer.files);
    });

    render(
      <div onDrop={parentOnDrop}>
        <Sidebar
          files={mockFiles}
          activeFileId="file-1"
          encoding="utf-8"
          onSwitchFile={mockOnSwitchFile}
          onUploadFiles={mockOnUploadFiles}
          onDeleteFile={mockOnDeleteFile}
          onClearAllFiles={mockOnClearAllFiles}
          onOpenSettings={mockOnOpenSettings}
          onClose={mockOnClose}
          onEncodingChange={mockOnEncodingChange}
          width={280}
          t={translations.ru}
        />
      </div>
    );

    const aside = screen.getByRole("complementary");
    const file = new File(["content"], "drop.srt", { type: "text/plain" });
    fireEvent.drop(aside, {
      dataTransfer: { files: [file] },
    });

    expect(parentOnDrop).toHaveBeenCalledTimes(1);
    expect(mockOnUploadFiles).toHaveBeenCalledTimes(2);
  });
});

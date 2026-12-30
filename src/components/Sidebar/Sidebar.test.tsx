import { fireEvent, render, screen } from "@testing-library/react";
import { type SubtitleFile } from "@types";
import { translations } from "@utils/i18n";

import { Sidebar, type SidebarProps } from "./Sidebar";

jest.mock("lucide-react", () => ({
  FileText: () => <span data-testid="file-text-icon" />,
  Plus: () => <span data-testid="plus-icon" />,
  Trash2: () => <span data-testid="trash2-icon" />,
  X: () => <span data-testid="x-icon" />,
  Sliders: () => <span data-testid="sliders-icon" />,
  FolderOpen: () => <span data-testid="folder-open-icon" />,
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
  const mockOnClose = jest.fn();
  const mockOnEncodingChange = jest.fn();

  const createProps = (overrides: Partial<SidebarProps> = {}): SidebarProps => ({
    files: mockFiles,
    activeFileId: "file-1",
    encoding: "utf-8",
    onSwitchFile: mockOnSwitchFile,
    onUploadFiles: mockOnUploadFiles,
    onDeleteFile: mockOnDeleteFile,
    onClearAllFiles: mockOnClearAllFiles,
    onClose: mockOnClose,
    isDraggingGlobal: false,
    onEncodingChange: mockOnEncodingChange,
    width: 280,
    t: translations.ru,
    ...overrides,
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("does not render settings or support links", () => {
    render(<Sidebar {...createProps()} />);

    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Настройки|Поддержка/ })).not.toBeInTheDocument();
  });

  it("renders backdrop and calls onClose when backdrop is clicked", () => {
    render(<Sidebar {...createProps()} />);

    const backdrop = screen.getByTestId("sidebar-backdrop");
    expect(backdrop).toBeInTheDocument();

    fireEvent.click(backdrop);
    expect(mockOnClose).toHaveBeenCalledTimes(1);
  });

  it("calls onClose when Escape key is pressed", () => {
    render(<Sidebar {...createProps()} />);

    fireEvent.keyDown(window, { key: "Escape" });
    expect(mockOnClose).toHaveBeenCalledTimes(1);
  });

  it("does not call onClose on Escape when a dialog is open", () => {
    render(
      <>
        <Sidebar {...createProps()} />
        <div role="dialog" aria-modal="true">
          <button>Dialog action</button>
        </div>
      </>
    );

    fireEvent.keyDown(window, { key: "Escape" });
    expect(mockOnClose).not.toHaveBeenCalled();
  });

  it("highlights the sidebar only from the isDraggingGlobal prop", () => {
    const { rerender } = render(<Sidebar {...createProps()} />);
    const aside = screen.getByRole("complementary");
    expect(aside).toHaveStyle({ width: "280px" });
    expect(aside.className).not.toContain("ring-primary");

    rerender(<Sidebar {...createProps({ isDraggingGlobal: true })} />);
    expect(screen.getByRole("complementary").className).toContain("ring-primary");
  });

  it("does not attach its own drop handlers; drop bubbles and uploads once via the parent", () => {
    const parentOnDrop = jest.fn((e: React.DragEvent<HTMLDivElement>) => {
      mockOnUploadFiles(e.dataTransfer.files);
    });

    render(
      <div onDrop={parentOnDrop}>
        <Sidebar {...createProps()} />
      </div>
    );

    const aside = screen.getByRole("complementary");
    const file = new File(["content"], "drop.srt", { type: "text/plain" });
    fireEvent.drop(aside, {
      dataTransfer: { files: [file] },
    });

    expect(parentOnDrop).toHaveBeenCalledTimes(1);
    expect(mockOnUploadFiles).toHaveBeenCalledTimes(1);
  });
});

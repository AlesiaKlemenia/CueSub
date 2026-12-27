import { render, screen } from "@testing-library/react";
import { SubtitleFile, ValidationRulesConfig } from "@types";
import { translations } from "@utils/i18n";

import { SubtitleTableContainer } from "./SubtitleTableContainer";

jest.mock("./SubtitleTable/SubtitleTable", () => ({
  SubtitleTable: jest.fn(({ columnVisibility }) => (
    <div data-testid="subtitle-table">
      <span data-testid="has-start-time">{String(columnVisibility?.hasStartTime)}</span>
      <span data-testid="has-style">{String(columnVisibility?.hasStyle)}</span>
      <span data-testid="has-actor">{String(columnVisibility?.hasActor)}</span>
    </div>
  )),
}));

describe("SubtitleTableContainer", () => {
  const validationConfig: ValidationRulesConfig = {
    uppercaseOnly: false,
    containsTags: false,
    sovetRomantica: false,
  };

  const createMockFile = (id: string): SubtitleFile => ({
    id,
    name: "test.srt",
    encoding: "utf-8",
    items: [
      {
        id: "1",
        index: 1,
        startTime: "00:00:01.000",
        endTime: "00:00:02.000",
        style: "Default",
        actor: "",
        effect: "",
        content: "Hello",
        status: "normal",
        manualDecision: "none",
      },
    ],
  });

  it("computes columnVisibility based on file items and passes it down", () => {
    const file = createMockFile("file-1");

    render(
      <SubtitleTableContainer
        activeFile={file}
        statusSort={null}
        selectedItemId={null}
        selectedItemIds={[]}
        anchorItemId={null}
        handleExport={jest.fn()}
        handleClearAllTags={jest.fn()}
        setSelectedItemId={jest.fn()}
        setSelectedItemIds={jest.fn()}
        isAssFile={false}
        validationConfig={validationConfig}
        t={translations.ru}
        onRowMouseDown={jest.fn()}
        onRowMouseEnter={jest.fn()}
        onToggleStatus={jest.fn()}
        onConfirmRow={jest.fn()}
        onIgnoreRow={jest.fn()}
      />
    );

    expect(screen.getByTestId("has-start-time").textContent).toBe("true");
    expect(screen.getByTestId("has-style").textContent).toBe("true");
    expect(screen.getByTestId("has-actor").textContent).toBe("false");
  });

  it("does not recompute columnVisibility if items change within the same activeFile id", () => {
    const file = createMockFile("file-1");

    const { rerender } = render(
      <SubtitleTableContainer
        activeFile={file}
        statusSort={null}
        selectedItemId={null}
        selectedItemIds={[]}
        anchorItemId={null}
        handleExport={jest.fn()}
        handleClearAllTags={jest.fn()}
        setSelectedItemId={jest.fn()}
        setSelectedItemIds={jest.fn()}
        isAssFile={false}
        validationConfig={validationConfig}
        t={translations.ru}
        onRowMouseDown={jest.fn()}
        onRowMouseEnter={jest.fn()}
        onToggleStatus={jest.fn()}
        onConfirmRow={jest.fn()}
        onIgnoreRow={jest.fn()}
      />
    );

    // Now mutate/update item contents (e.g. adding an actor) but keep activeFile.id unchanged
    const updatedFile: SubtitleFile = {
      ...file,
      items: [
        {
          ...file.items[0],
          actor: "New Actor",
        },
      ],
    };

    rerender(
      <SubtitleTableContainer
        activeFile={updatedFile}
        statusSort={null}
        selectedItemId={null}
        selectedItemIds={[]}
        anchorItemId={null}
        handleExport={jest.fn()}
        handleClearAllTags={jest.fn()}
        setSelectedItemId={jest.fn()}
        setSelectedItemIds={jest.fn()}
        isAssFile={false}
        validationConfig={validationConfig}
        t={translations.ru}
        onRowMouseDown={jest.fn()}
        onRowMouseEnter={jest.fn()}
        onToggleStatus={jest.fn()}
        onConfirmRow={jest.fn()}
        onIgnoreRow={jest.fn()}
      />
    );

    // Because columnVisibility is keyed to activeFile.id for performance (preventing O(n*k) on every keystroke),
    // actor visibility remains false for the same file session
    expect(screen.getByTestId("has-actor").textContent).toBe("false");

    // When switching to another file id, columnVisibility recomputes
    const file2: SubtitleFile = {
      id: "file-2",
      name: "second.ass",
      encoding: "utf-8",
      items: [
        {
          id: "2",
          index: 1,
          startTime: "00:00:01.000",
          endTime: "00:00:02.000",
          style: "Default",
          actor: "Speaker 1",
          effect: "",
          content: "Line 2",
          status: "normal",
          manualDecision: "none",
        },
      ],
    };

    rerender(
      <SubtitleTableContainer
        activeFile={file2}
        statusSort={null}
        selectedItemId={null}
        selectedItemIds={[]}
        anchorItemId={null}
        handleExport={jest.fn()}
        handleClearAllTags={jest.fn()}
        setSelectedItemId={jest.fn()}
        setSelectedItemIds={jest.fn()}
        isAssFile={true}
        validationConfig={validationConfig}
        t={translations.ru}
        onRowMouseDown={jest.fn()}
        onRowMouseEnter={jest.fn()}
        onToggleStatus={jest.fn()}
        onConfirmRow={jest.fn()}
        onIgnoreRow={jest.fn()}
      />
    );

    expect(screen.getByTestId("has-actor").textContent).toBe("true");
  });
});

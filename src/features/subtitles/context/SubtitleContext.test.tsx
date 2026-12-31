import { I18nProvider } from "@i18n/I18nProvider";
import { act, fireEvent, render, renderHook, screen, waitFor } from "@testing-library/react";
import { type SubtitleItem } from "@types";
import * as idGenerator from "@utils/idGenerator";
import { type FC, type MouseEvent, type ReactNode } from "react";

import { useSubtitleActions } from "./SubtitleActionsContext";
import { useSubtitles } from "./SubtitleContext";
import { type SubtitleDataContextType } from "./SubtitleContext.types";
import { useSubtitleData } from "./SubtitleDataContext";
import { SubtitleProvider } from "./SubtitleProvider";
import { useSubtitleSelection } from "./SubtitleSelectionContext";

const createItem = (id: string, index: number): SubtitleItem => ({
  id,
  index,
  startTime: `00:00:0${index}.000`,
  endTime: `00:00:0${index}.500`,
  style: "Default",
  actor: "",
  effect: "",
  content: `Line ${index}`,
  status: "normal",
  manualDecision: "none",
});

const items = [createItem("item-1", 1), createItem("item-2", 2)];

// The upload flow calls generateId for the two parsed items, then the file id, then the batch id.
const mockSrtFile = new File(
  ["1\n00:00:01,000 --> 00:00:01,500\nLine 1\n\n2\n00:00:02,000 --> 00:00:02,500\nLine 2\n"],
  "test.srt",
  { type: "text/plain" }
);

jest.mock("@utils/idGenerator", () => ({
  generateId: jest.fn(),
}));

describe("Subtitle context slices", () => {
  const dataRefs: SubtitleDataContextType[] = [];
  const actionRefs: ReturnType<typeof useSubtitleActions>[] = [];
  let dataRenders = 0;
  let actionRenders = 0;
  let selectionRenders = 0;

  const DataConsumer: FC = () => {
    const data = useSubtitleData();
    dataRenders += 1;
    dataRefs.push(data);
    return <span data-testid="data-active-file">{data.activeFileId ?? "none"}</span>;
  };

  const ActionsConsumer: FC = () => {
    const actions = useSubtitleActions();
    actionRenders += 1;
    actionRefs.push(actions);
    return (
      <button
        type="button"
        onClick={() => {
          actions.handleUploadFiles([mockSrtFile] as unknown as FileList);
        }}
      >
        seed
      </button>
    );
  };

  const SelectionConsumer: FC = () => {
    const selection = useSubtitleSelection();
    selectionRenders += 1;
    return (
      <div>
        <span data-testid="selected-ids">{selection.selectedItemIds.join(",")}</span>
        <button
          type="button"
          onClick={() => {
            selection.handleRowMouseDown(items[0]!, { button: 0 } as MouseEvent);
          }}
        >
          select-first
        </button>
        <button
          type="button"
          onClick={() => {
            selection.handleRowMouseDown(items[1]!, { button: 0 } as MouseEvent);
          }}
        >
          select-second
        </button>
      </div>
    );
  };

  const FacadeConsumer: FC = () => {
    const context = useSubtitles();
    return (
      <div>
        <span data-testid="facade-active-item">{context.activeItem?.id ?? "none"}</span>
        <span data-testid="facade-selected-id">{context.selectedItemId ?? "none"}</span>
      </div>
    );
  };

  beforeEach(() => {
    dataRefs.length = 0;
    actionRefs.length = 0;
    dataRenders = 0;
    actionRenders = 0;
    selectionRenders = 0;
    let generated = 0;
    (idGenerator.generateId as jest.Mock).mockImplementation(() => {
      generated += 1;
      if (generated === 1) return "item-1";
      if (generated === 2) return "item-2";
      if (generated === 3) return "file-1";
      return `generated-${generated}`;
    });
  });

  it("does not change the data or actions context references when selecting a row", async () => {
    render(
      <I18nProvider>
        <SubtitleProvider>
          <DataConsumer />
          <ActionsConsumer />
          <SelectionConsumer />
          <FacadeConsumer />
        </SubtitleProvider>
      </I18nProvider>
    );

    fireEvent.click(screen.getByRole("button", { name: "seed" }));
    await waitFor(() => {
      expect(screen.getByTestId("data-active-file")).toHaveTextContent("file-1");
    });

    const dataRefBeforeSelection = dataRefs[dataRefs.length - 1];
    const actionsRefBeforeSelection = actionRefs[actionRefs.length - 1];
    const dataRendersBeforeSelection = dataRenders;
    const actionRendersBeforeSelection = actionRenders;
    const selectionRendersBeforeSelection = selectionRenders;

    fireEvent.click(screen.getByRole("button", { name: "select-first" }));

    expect(screen.getByTestId("selected-ids")).toHaveTextContent("item-1");
    expect(screen.getByTestId("facade-active-item")).toHaveTextContent("item-1");
    expect(screen.getByTestId("facade-selected-id")).toHaveTextContent("item-1");
    expect(dataRefs[dataRefs.length - 1]).toBe(dataRefBeforeSelection);
    expect(actionRefs[actionRefs.length - 1]).toBe(actionsRefBeforeSelection);
    expect(dataRenders).toBe(dataRendersBeforeSelection);
    expect(actionRenders).toBe(actionRendersBeforeSelection);
    expect(selectionRenders).toBeGreaterThan(selectionRendersBeforeSelection);

    fireEvent.click(screen.getByRole("button", { name: "select-second" }));

    expect(screen.getByTestId("selected-ids")).toHaveTextContent("item-2");
    expect(screen.getByTestId("facade-active-item")).toHaveTextContent("item-2");
    expect(dataRefs[dataRefs.length - 1]).toBe(dataRefBeforeSelection);
    expect(dataRenders).toBe(dataRendersBeforeSelection);
  });

  it("keeps the legacy useSubtitles facade compatible with split contexts", async () => {
    const wrapper: FC<{ children: ReactNode }> = ({ children }) => (
      <I18nProvider>
        <SubtitleProvider>{children}</SubtitleProvider>
      </I18nProvider>
    );

    const { result } = renderHook(
      () => ({
        facade: useSubtitles(),
        actions: useSubtitleActions(),
        selection: useSubtitleSelection(),
      }),
      { wrapper }
    );

    await act(async () => {
      result.current.actions.handleUploadFiles([mockSrtFile] as unknown as FileList);
      await new Promise((resolve) => setTimeout(resolve, 40));
    });
    act(() => {
      result.current.selection.handleRowMouseDown(items[0]!, { button: 0 } as MouseEvent);
    });

    expect(result.current.facade.files).toHaveLength(1);
    expect(result.current.facade.activeFile?.id).toBe("file-1");
    expect(result.current.facade.availableStyles).toEqual([]);
    expect(result.current.facade.isAssFile).toBe(false);
    expect(result.current.facade.selectedItemId).toBe("item-1");
    expect(result.current.facade.activeItem?.id).toBe("item-1");
  });
});

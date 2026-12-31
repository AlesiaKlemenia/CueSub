import { fireEvent, renderHook } from "@testing-library/react";
import { type SubtitleItem } from "@types";

import {
  useEmptyWorkspaceUndoRedoHotkeys,
  useSubtitleHotkeys,
  type UseSubtitleHotkeysParams,
} from "./useSubtitleHotkeys";

describe("useSubtitleHotkeys", () => {
  const mockItems: SubtitleItem[] = [
    {
      id: "1",
      index: 1,
      startTime: "00:00:01.000",
      endTime: "00:00:02.000",
      style: "Default",
      actor: "",
      effect: "",
      content: "First line",
      status: "normal",
      manualDecision: "none",
    },
    {
      id: "2",
      index: 2,
      startTime: "00:00:02.000",
      endTime: "00:00:03.000",
      style: "Default",
      actor: "",
      effect: "",
      content: "Second line",
      status: "suspected",
      manualDecision: "none",
    },
    {
      id: "3",
      index: 3,
      startTime: "00:00:03.000",
      endTime: "00:00:04.000",
      style: "Default",
      actor: "",
      effect: "",
      content: "Third line",
      status: "normal",
      manualDecision: "none",
    },
  ];

  const createParams = (
    overrides: Partial<UseSubtitleHotkeysParams> = {}
  ): UseSubtitleHotkeysParams & {
    handleExport: jest.Mock;
    handleClearAllTags: jest.Mock;
    handleToggleStatus: jest.Mock;
    handleUndo: jest.Mock;
    handleRedo: jest.Mock;
    onSelectAll: jest.Mock;
    onFocusSearch: jest.Mock;
    onConfirmRow: jest.Mock;
    setSelectedItemId: jest.Mock;
    setSelectedItemIds: jest.Mock;
    setAnchorItemId: jest.Mock;
  } =>
    ({
      itemsList: mockItems,
      selectedItemId: "1",
      anchorItemId: "1",
      handleExport: jest.fn(),
      handleClearAllTags: jest.fn(),
      handleToggleStatus: jest.fn(),
      handleUndo: jest.fn(),
      handleRedo: jest.fn(),
      onSelectAll: jest.fn(),
      onFocusSearch: jest.fn(),
      onConfirmRow: jest.fn(),
      setSelectedItemId: jest.fn(),
      setSelectedItemIds: jest.fn(),
      setAnchorItemId: jest.fn(),
      ...overrides,
    }) as UseSubtitleHotkeysParams & {
      handleExport: jest.Mock;
      handleClearAllTags: jest.Mock;
      handleToggleStatus: jest.Mock;
      handleUndo: jest.Mock;
      handleRedo: jest.Mock;
      onSelectAll: jest.Mock;
      onFocusSearch: jest.Mock;
      onConfirmRow: jest.Mock;
      setSelectedItemId: jest.Mock;
      setSelectedItemIds: jest.Mock;
      setAnchorItemId: jest.Mock;
    };

  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("should trigger export on Ctrl+E when no modal is open", () => {
    const params = createParams();

    renderHook(() => useSubtitleHotkeys(params));

    fireEvent.keyDown(window, { key: "e", code: "KeyE", ctrlKey: true });
    expect(params.handleExport).toHaveBeenCalledTimes(1);
  });

  it("selects all visible rows on Ctrl+A and Cmd+A, including an empty visible list", () => {
    const params = createParams();
    const { unmount } = renderHook(() => useSubtitleHotkeys(params));

    fireEvent.keyDown(window, { key: "a", code: "KeyA", ctrlKey: true });
    expect(params.onSelectAll).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(window, { key: "a", code: "KeyA", metaKey: true });
    expect(params.onSelectAll).toHaveBeenCalledTimes(2);

    fireEvent.keyDown(window, { key: "a", code: "KeyA", ctrlKey: true, altKey: true });
    expect(params.onSelectAll).toHaveBeenCalledTimes(2);
    unmount();

    const emptyParams = createParams({ itemsList: [] });
    renderHook(() => useSubtitleHotkeys(emptyParams));

    fireEvent.keyDown(window, { key: "a", code: "KeyA", ctrlKey: true });
    expect(emptyParams.onSelectAll).toHaveBeenCalledTimes(1);
  });

  it("triggers undo on Ctrl+Z and redo on Ctrl+Y / Ctrl+Shift+Z, including Meta variants", () => {
    const params = createParams();

    renderHook(() => useSubtitleHotkeys(params));

    fireEvent.keyDown(window, { key: "z", code: "KeyZ", ctrlKey: true });
    expect(params.handleUndo).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(window, { key: "z", code: "KeyZ", metaKey: true });
    expect(params.handleUndo).toHaveBeenCalledTimes(2);

    fireEvent.keyDown(window, { key: "y", code: "KeyY", ctrlKey: true });
    fireEvent.keyDown(window, { key: "z", code: "KeyZ", ctrlKey: true, shiftKey: true });
    fireEvent.keyDown(window, { key: "y", code: "KeyY", metaKey: true });
    fireEvent.keyDown(window, { key: "z", code: "KeyZ", metaKey: true, shiftKey: true });
    expect(params.handleRedo).toHaveBeenCalledTimes(4);

    // Alt modifiers must not be treated as history commands.
    fireEvent.keyDown(window, { key: "z", code: "KeyZ", ctrlKey: true, altKey: true });
    fireEvent.keyDown(window, { key: "y", code: "KeyY", ctrlKey: true, altKey: true });
    fireEvent.keyDown(window, {
      key: "z",
      code: "KeyZ",
      ctrlKey: true,
      shiftKey: true,
      altKey: true,
    });
    expect(params.handleUndo).toHaveBeenCalledTimes(2);
    expect(params.handleRedo).toHaveBeenCalledTimes(4);
  });

  it("triggers focus search on Ctrl+F and Cmd+F, but not with Alt", () => {
    const params = createParams();

    renderHook(() => useSubtitleHotkeys(params));

    fireEvent.keyDown(window, { key: "f", code: "KeyF", ctrlKey: true });
    expect(params.onFocusSearch).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(window, { key: "f", code: "KeyF", metaKey: true });
    expect(params.onFocusSearch).toHaveBeenCalledTimes(2);

    fireEvent.keyDown(window, { key: "f", code: "KeyF", ctrlKey: true, altKey: true });
    expect(params.onFocusSearch).toHaveBeenCalledTimes(2);
  });

  it("handles history, select-all and search hotkeys even when the visible list is empty", () => {
    const params = createParams({ itemsList: [] });

    renderHook(() => useSubtitleHotkeys(params));

    fireEvent.keyDown(window, { key: "z", code: "KeyZ", ctrlKey: true });
    fireEvent.keyDown(window, { key: "y", code: "KeyY", ctrlKey: true });
    fireEvent.keyDown(window, { key: "a", code: "KeyA", ctrlKey: true });
    fireEvent.keyDown(window, { key: "f", code: "KeyF", ctrlKey: true });

    expect(params.handleUndo).toHaveBeenCalledTimes(1);
    expect(params.handleRedo).toHaveBeenCalledTimes(1);
    expect(params.onSelectAll).toHaveBeenCalledTimes(1);
    expect(params.onFocusSearch).toHaveBeenCalledTimes(1);
  });

  it("triggers clear tags on Ctrl+Alt+T and Cmd+Alt+T, but not on Ctrl+Shift+T", () => {
    const params = createParams();

    renderHook(() => useSubtitleHotkeys(params));

    fireEvent.keyDown(window, { key: "t", code: "KeyT", ctrlKey: true, shiftKey: true });
    expect(params.handleClearAllTags).not.toHaveBeenCalled();

    fireEvent.keyDown(window, { key: "t", code: "KeyT", ctrlKey: true, altKey: true });
    expect(params.handleClearAllTags).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(window, { key: "t", code: "KeyT", metaKey: true, altKey: true });
    expect(params.handleClearAllTags).toHaveBeenCalledTimes(2);
  });

  it("confirms a suspected item on Enter and ignores Enter for other statuses", () => {
    const suspectedParams = createParams({ selectedItemId: "2", anchorItemId: "2" });
    const { unmount } = renderHook(() => useSubtitleHotkeys(suspectedParams));

    fireEvent.keyDown(window, { key: "Enter" });
    expect(suspectedParams.onConfirmRow).toHaveBeenCalledWith("2");
    unmount();

    const normalParams = createParams({ selectedItemId: "1", anchorItemId: "1" });
    renderHook(() => useSubtitleHotkeys(normalParams));

    fireEvent.keyDown(window, { key: "Enter" });
    expect(normalParams.onConfirmRow).not.toHaveBeenCalled();
  });

  it("should NOT trigger export or other hotkeys when a modal dialog is open", () => {
    const params = createParams({ selectedItemId: "2", anchorItemId: "2" });

    // Create a mock modal dialog element in document.body
    const modalElement = document.createElement("div");
    modalElement.setAttribute("role", "dialog");
    document.body.appendChild(modalElement);

    renderHook(() => useSubtitleHotkeys(params));

    // Try triggering Ctrl+E
    fireEvent.keyDown(window, { key: "e", code: "KeyE", ctrlKey: true });
    expect(params.handleExport).not.toHaveBeenCalled();

    // Try triggering Ctrl+Alt+T
    fireEvent.keyDown(window, { key: "t", code: "KeyT", ctrlKey: true, altKey: true });
    expect(params.handleClearAllTags).not.toHaveBeenCalled();

    // Try triggering Ctrl+A
    fireEvent.keyDown(window, { key: "a", code: "KeyA", ctrlKey: true });
    expect(params.onSelectAll).not.toHaveBeenCalled();

    // Try triggering Ctrl+F, Ctrl+Z and Ctrl+Y
    fireEvent.keyDown(window, { key: "f", code: "KeyF", ctrlKey: true });
    fireEvent.keyDown(window, { key: "z", code: "KeyZ", ctrlKey: true });
    fireEvent.keyDown(window, { key: "y", code: "KeyY", ctrlKey: true });
    expect(params.onFocusSearch).not.toHaveBeenCalled();
    expect(params.handleUndo).not.toHaveBeenCalled();
    expect(params.handleRedo).not.toHaveBeenCalled();

    // Try triggering Space (toggle status)
    fireEvent.keyDown(window, { key: " " });
    expect(params.handleToggleStatus).not.toHaveBeenCalled();

    // Try triggering ArrowDown
    fireEvent.keyDown(window, { key: "ArrowDown" });
    expect(params.setSelectedItemId).not.toHaveBeenCalled();

    // Try triggering Enter
    fireEvent.keyDown(window, { key: "Enter" });
    expect(params.onConfirmRow).not.toHaveBeenCalled();
  });

  it.each([
    ["input", () => document.createElement("input")],
    ["textarea", () => document.createElement("textarea")],
    ["select", () => document.createElement("select")],
    [
      "contenteditable",
      () => {
        const div = document.createElement("div");
        div.setAttribute("contenteditable", "true");
        div.tabIndex = 0;
        return div;
      },
    ],
  ])("ignores hotkeys when focus is inside a %s element", (_name, createElement) => {
    const element = createElement();
    document.body.appendChild(element);
    element.focus();

    const params = createParams({ selectedItemId: "2", anchorItemId: "2" });
    renderHook(() => useSubtitleHotkeys(params));

    fireEvent.keyDown(window, { key: "a", code: "KeyA", ctrlKey: true });
    fireEvent.keyDown(window, { key: "f", code: "KeyF", ctrlKey: true });
    fireEvent.keyDown(window, { key: "z", code: "KeyZ", ctrlKey: true });
    fireEvent.keyDown(window, { key: "y", code: "KeyY", ctrlKey: true });
    fireEvent.keyDown(window, { key: "e", code: "KeyE", ctrlKey: true });
    fireEvent.keyDown(window, { key: "t", code: "KeyT", ctrlKey: true, altKey: true });
    fireEvent.keyDown(window, { key: " " });
    fireEvent.keyDown(window, { key: "ArrowDown" });
    fireEvent.keyDown(window, { key: "Enter" });

    expect(params.onSelectAll).not.toHaveBeenCalled();
    expect(params.onFocusSearch).not.toHaveBeenCalled();
    expect(params.handleUndo).not.toHaveBeenCalled();
    expect(params.handleRedo).not.toHaveBeenCalled();
    expect(params.handleExport).not.toHaveBeenCalled();
    expect(params.handleClearAllTags).not.toHaveBeenCalled();
    expect(params.handleToggleStatus).not.toHaveBeenCalled();
    expect(params.setSelectedItemId).not.toHaveBeenCalled();
    expect(params.onConfirmRow).not.toHaveBeenCalled();
  });

  it("does not re-subscribe the window listener when params or itemsList change", () => {
    const addEventListenerSpy = jest.spyOn(window, "addEventListener");
    const removeEventListenerSpy = jest.spyOn(window, "removeEventListener");

    const initialParams = createParams();
    const { rerender, unmount } = renderHook(({ params }) => useSubtitleHotkeys(params), {
      initialProps: { params: initialParams },
    });

    const keydownSubscriptions = (): number =>
      addEventListenerSpy.mock.calls.filter(([type]) => type === "keydown").length;

    expect(keydownSubscriptions()).toBe(1);

    rerender({ params: createParams({ itemsList: [...mockItems] }) });
    rerender({ params: createParams({ selectedItemId: "2", anchorItemId: "2" }) });

    expect(keydownSubscriptions()).toBe(1);

    unmount();
    expect(removeEventListenerSpy.mock.calls.filter(([type]) => type === "keydown")).toHaveLength(
      1
    );

    addEventListenerSpy.mockRestore();
    removeEventListenerSpy.mockRestore();
  });

  it("selects range with Shift+Arrow and keeps the original anchor while extending", () => {
    let params = createParams({ selectedItemId: "1", anchorItemId: "1" });
    const { rerender } = renderHook(({ p }) => useSubtitleHotkeys(p), {
      initialProps: { p: params },
    });

    fireEvent.keyDown(window, { key: "ArrowDown", shiftKey: true });
    expect(params.setSelectedItemIds).toHaveBeenLastCalledWith(["1", "2"]);
    expect(params.setSelectedItemId).toHaveBeenLastCalledWith("2");
    expect(params.setAnchorItemId).toHaveBeenLastCalledWith("1");

    params = { ...params, selectedItemId: "2", anchorItemId: "1" };
    rerender({ p: params });

    fireEvent.keyDown(window, { key: "ArrowDown", shiftKey: true });
    expect(params.setSelectedItemIds).toHaveBeenLastCalledWith(["1", "2", "3"]);
    expect(params.setSelectedItemId).toHaveBeenLastCalledWith("3");
    expect(params.setAnchorItemId).toHaveBeenLastCalledWith("1");
  });

  it("navigates over the visible items order and uses selected row as anchor if anchor is hidden", () => {
    const visibleItems = [mockItems[2]!, mockItems[0]!]; // [3, 1]
    const params = createParams({
      itemsList: visibleItems,
      selectedItemId: "3",
      anchorItemId: "3",
    });

    const { unmount } = renderHook(() => useSubtitleHotkeys(params));

    fireEvent.keyDown(window, { key: "ArrowDown" });
    expect(params.setSelectedItemId).toHaveBeenCalledWith("1");
    expect(params.setSelectedItemIds).toHaveBeenCalledWith(["1"]);
    expect(params.setAnchorItemId).toHaveBeenCalledWith("1");
    unmount();

    const hiddenAnchorParams = createParams({
      itemsList: visibleItems,
      selectedItemId: "3",
      anchorItemId: "hidden-id",
    });
    const { unmount: unmountSecond } = renderHook(() => useSubtitleHotkeys(hiddenAnchorParams));

    fireEvent.keyDown(window, { key: "ArrowDown", shiftKey: true });
    expect(hiddenAnchorParams.setSelectedItemIds).toHaveBeenCalledWith(["3", "1"]);
    expect(hiddenAnchorParams.setSelectedItemId).toHaveBeenCalledWith("1");
    expect(hiddenAnchorParams.setAnchorItemId).toHaveBeenCalledWith("3");
    unmountSecond();
  });

  it("toggles the selected row status on Space", () => {
    const params = createParams({ selectedItemId: "2", anchorItemId: "2" });

    renderHook(() => useSubtitleHotkeys(params));

    fireEvent.keyDown(window, { key: " " });
    expect(params.handleToggleStatus).toHaveBeenCalledWith("2");
  });

  it("selects the first visible row on ArrowDown when nothing is selected", () => {
    const params = createParams({ selectedItemId: null, anchorItemId: null });

    renderHook(() => useSubtitleHotkeys(params));

    fireEvent.keyDown(window, { key: "ArrowDown" });
    expect(params.setSelectedItemId).toHaveBeenCalledWith("1");
    expect(params.setSelectedItemIds).toHaveBeenCalledWith(["1"]);
    expect(params.setAnchorItemId).toHaveBeenCalledWith("1");
  });
});

describe("useEmptyWorkspaceUndoRedoHotkeys", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("handles undo/redo only while enabled", () => {
    const handleUndo = jest.fn();
    const handleRedo = jest.fn();
    const { rerender } = renderHook(
      ({ enabled }) => useEmptyWorkspaceUndoRedoHotkeys(handleUndo, handleRedo, enabled),
      { initialProps: { enabled: false } }
    );

    fireEvent.keyDown(window, { key: "z", code: "KeyZ", ctrlKey: true });
    fireEvent.keyDown(window, { key: "y", code: "KeyY", ctrlKey: true });
    expect(handleUndo).not.toHaveBeenCalled();
    expect(handleRedo).not.toHaveBeenCalled();

    rerender({ enabled: true });

    fireEvent.keyDown(window, { key: "z", code: "KeyZ", metaKey: true });
    fireEvent.keyDown(window, { key: "z", code: "KeyZ", ctrlKey: true, shiftKey: true });
    fireEvent.keyDown(window, { key: "y", code: "KeyY", ctrlKey: true });
    expect(handleUndo).toHaveBeenCalledTimes(1);
    expect(handleRedo).toHaveBeenCalledTimes(2);

    // Regular typing keys are ignored.
    fireEvent.keyDown(window, { key: "a", code: "KeyA", ctrlKey: true });
    expect(handleUndo).toHaveBeenCalledTimes(1);
    expect(handleRedo).toHaveBeenCalledTimes(2);

    // Editable targets keep native browser undo/redo.
    const input = document.createElement("input");
    document.body.appendChild(input);
    input.focus();
    fireEvent.keyDown(window, { key: "z", code: "KeyZ", ctrlKey: true });
    expect(handleUndo).toHaveBeenCalledTimes(1);
    input.remove();

    // Open modal dialog blocks history hotkeys.
    const dialog = document.createElement("div");
    dialog.setAttribute("role", "dialog");
    document.body.appendChild(dialog);
    fireEvent.keyDown(window, { key: "y", code: "KeyY", ctrlKey: true });
    expect(handleRedo).toHaveBeenCalledTimes(2);
  });
});

import { MainAppContent } from "@components/layout/MainAppContent";
import { useSubtitleData } from "@features/subtitles/context/SubtitleDataContext";
import { SubtitleProvider } from "@features/subtitles/context/SubtitleProvider";
import { useSubtitleSelection } from "@features/subtitles/context/SubtitleSelectionContext";
import * as downloadBlobModule from "@features/subtitles/utils/downloadBlob";
import { I18nProvider } from "@i18n/I18nProvider";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { type SubtitleFile, type SubtitleItem } from "@types";
import { translations } from "@utils/i18n";
import { strFromU8, unzipSync } from "fflate";
import { type FC } from "react";

jest.mock("@tanstack/react-virtual", () => ({
  useVirtualizer: jest.fn((options: { count: number }) => ({
    getVirtualItems: () =>
      Array.from({ length: options.count }, (_, index) => ({
        index,
        key: index,
        start: index * 40,
        size: 40,
      })),
    getTotalSize: () => options.count * 40,
    scrollToIndex: jest.fn(),
    measureElement: jest.fn(),
  })),
}));

jest.mock("lucide-react", () => ({
  AlertTriangle: () => null,
  Archive: () => null,
  CheckCircle: () => null,
  ChevronDown: () => null,
  ChevronUp: () => null,
  EyeOff: () => null,
  FileCode: () => null,
  FileSpreadsheet: () => null,
  FileText: () => null,
  Globe: () => null,
  Layers: () => null,
  Loader2: () => null,
  Moon: () => null,
  PanelLeftClose: () => null,
  PanelLeftOpen: () => null,
  Plus: () => null,
  Redo2: () => null,
  RotateCcw: () => null,
  Search: () => null,
  Sparkles: () => null,
  Sun: () => null,
  Trash2: () => null,
  Undo2: () => null,
  UploadCloud: () => null,
  X: () => null,
  XCircle: () => null,
}));

const t = translations.en;

interface SnapshotItem {
  id: string;
  index: number;
  startTime: string;
  endTime: string;
  content: string;
  status: SubtitleItem["status"];
  manualDecision: SubtitleItem["manualDecision"];
}

interface SnapshotFile {
  id: string;
  name: string;
  items: SnapshotItem[];
}

interface FlowSnapshot {
  activeFileId: string | null;
  selectedItemId: string | null;
  selectedItemIds: string[];
  files: SnapshotFile[];
}

const FlowStateProbe: FC = () => {
  const data = useSubtitleData();
  const selection = useSubtitleSelection();

  const snapshot: FlowSnapshot = {
    activeFileId: data.activeFileId,
    selectedItemId: selection.selectedItemId,
    selectedItemIds: selection.selectedItemIds,
    files: data.files.map((file: SubtitleFile): SnapshotFile => ({
      id: file.id,
      name: file.name,
      items: file.items.map((item: SubtitleItem): SnapshotItem => ({
        id: item.id,
        index: item.index,
        startTime: item.startTime,
        endTime: item.endTime,
        content: item.content,
        status: item.status,
        manualDecision: item.manualDecision,
      })),
    })),
  };

  return <div data-testid="flow-state">{JSON.stringify(snapshot)}</div>;
};

const renderFlowApp = (): ReturnType<typeof render> =>
  render(
    <I18nProvider>
      <SubtitleProvider>
        <MainAppContent />
        <FlowStateProbe />
      </SubtitleProvider>
    </I18nProvider>
  );

const getSnapshot = (): FlowSnapshot => {
  const raw = screen.getByTestId("flow-state").textContent;
  if (!raw) throw new Error("Flow state snapshot is empty");
  return JSON.parse(raw) as FlowSnapshot;
};

const getFile = (snapshot: FlowSnapshot, name: string): SnapshotFile => {
  const file = snapshot.files.find((candidate) => candidate.name === name);
  if (!file) throw new Error(`File "${name}" not found in snapshot`);
  return file;
};

const getItem = (file: SnapshotFile, content: string): SnapshotItem => {
  const item = file.items.find((candidate) => candidate.content === content);
  if (!item) throw new Error(`Item "${content}" not found in file "${file.name}"`);
  return item;
};

const getRowContent = (row: Element): string => {
  const cells = row.querySelectorAll("td");
  return cells[cells.length - 2]?.textContent ?? "";
};

const getRow = (content: string): HTMLTableRowElement => {
  const rows = Array.from(document.querySelectorAll<HTMLTableRowElement>("tbody tr[data-id]"));
  const row = rows.find((candidate) => getRowContent(candidate) === content);
  if (!row) {
    throw new Error(`Row for "${content}" not found`);
  }
  return row;
};

const getRowCheckbox = (content: string): HTMLInputElement => {
  const checkbox = within(getRow(content)).getByRole("checkbox", {
    name: t.toggleSignStatus,
  });
  if (!(checkbox instanceof HTMLInputElement)) {
    throw new Error(`Checkbox for "${content}" not found`);
  }
  return checkbox;
};

const getVisibleRowContents = (): string[] =>
  Array.from(document.querySelectorAll("tbody tr[data-id]")).map((row) => getRowContent(row));

const uploadFiles = (container: HTMLElement, files: File[]): void => {
  const fileInput = container.querySelector<HTMLInputElement>('input[type="file"]');
  if (!fileInput) throw new Error("File input not found");
  Object.defineProperty(fileInput, "files", {
    configurable: true,
    value: files,
  });
  fireEvent.change(fileInput);
};

const waitForUploadedFiles = async (count: number): Promise<FlowSnapshot> => {
  await waitFor(() => {
    const snapshot = getSnapshot();
    expect(snapshot.files).toHaveLength(count);
    expect(snapshot.activeFileId).not.toBeNull();
  });
  return getSnapshot();
};

const makeSrtFile = (name: string, contents: string[]): File => {
  const blocks = contents.map((content, index) => {
    const seconds = String(index + 1).padStart(2, "0");
    return `${index + 1}\n00:00:${seconds},000 --> 00:00:${seconds},500\n${content}`;
  });
  return new File([`${blocks.join("\n\n")}\n`], name, { type: "text/plain" });
};

const makeAssFile = (name: string, extraEvents: string[] = []): File => {
  const content = [
    "[Script Info]",
    "Title: Integration Test",
    "",
    "[Events]",
    "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text",
    "Dialogue: 0,0:00:01.00,0:00:02.00,Default,,0,0,0,,ASS normal",
    "Dialogue: 0,0:00:03.00,0:00:04.00,Sign,,0,0,0,,ASS sign",
    ...extraEvents,
    "",
  ].join("\n");
  return new File([content], name, { type: "text/plain" });
};

const readBlob = (blob: Blob): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (): void => resolve(String(reader.result));
    reader.onerror = (): void => reject(reader.error);
    reader.readAsText(blob);
  });

const readBlobBytes = (blob: Blob): Promise<Uint8Array> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (): void => resolve(new Uint8Array(reader.result as ArrayBuffer));
    reader.onerror = (): void => reject(reader.error);
    reader.readAsArrayBuffer(blob);
  });

let downloadBlobSpy: jest.SpyInstance;

beforeEach(() => {
  jest.clearAllMocks();
  localStorage.clear();
  localStorage.setItem("cuesub_lang", "en");
  downloadBlobSpy = jest.spyOn(downloadBlobModule, "downloadBlob").mockImplementation(() => {});
});

afterEach(() => {
  downloadBlobSpy.mockRestore();
  localStorage.clear();
  document.documentElement.lang = "";
});

describe("Subtitle flow integration", () => {
  it("keeps manual marks across file switches, then toggles confirmed → ignored → confirmed", async () => {
    const { container } = renderFlowApp();

    const srtFile = makeSrtFile("alpha.srt", ["Hello world", "UPPER LINE"]);
    const assFile = makeAssFile("beta.ass");
    uploadFiles(container, [srtFile, assFile]);

    let snapshot = await waitForUploadedFiles(2);
    let alpha = getFile(snapshot, "alpha.srt");
    let beta = getFile(snapshot, "beta.ass");
    expect(snapshot.activeFileId).toBe(alpha.id);
    expect(getItem(alpha, "Hello world")).toMatchObject({
      status: "normal",
      manualDecision: "none",
    });
    expect(getItem(alpha, "UPPER LINE")).toMatchObject({
      status: "suspected",
      manualDecision: "none",
    });
    expect(getItem(beta, "ASS normal")).toMatchObject({
      status: "normal",
      manualDecision: "none",
    });
    expect(getItem(beta, "ASS sign")).toMatchObject({
      status: "confirmed_sign",
      manualDecision: "none",
    });

    // Manual mark: click the row checkbox.
    fireEvent.click(getRowCheckbox("Hello world"));
    snapshot = getSnapshot();
    alpha = getFile(snapshot, "alpha.srt");
    expect(getItem(alpha, "Hello world")).toMatchObject({
      status: "confirmed_sign",
      manualDecision: "confirmed_sign",
    });
    expect(getItem(alpha, "UPPER LINE").status).toBe("suspected");
    expect(getRowCheckbox("Hello world").checked).toBe(true);

    // Switch to the ASS file and back.
    fireEvent.click(screen.getByRole("button", { name: "beta.ass" }));
    expect(getSnapshot().activeFileId).toBe(beta.id);

    fireEvent.click(screen.getByRole("button", { name: "alpha.srt" }));
    snapshot = getSnapshot();
    expect(snapshot.activeFileId).toBe(alpha.id);
    alpha = getFile(snapshot, "alpha.srt");
    expect(getItem(alpha, "Hello world")).toMatchObject({
      status: "confirmed_sign",
      manualDecision: "confirmed_sign",
    });
    expect(getRowCheckbox("Hello world").checked).toBe(true);

    // Unmark through the row action: confirmed_sign → ignored.
    fireEvent.click(
      within(getRow("Hello world")).getByRole("button", { name: t.unmarkSignTooltip })
    );
    snapshot = getSnapshot();
    alpha = getFile(snapshot, "alpha.srt");
    expect(getItem(alpha, "Hello world")).toMatchObject({
      status: "ignored",
      manualDecision: "ignored",
    });
    expect(getRowCheckbox("Hello world").checked).toBe(false);

    // Second click toggles ignored → confirmed_sign.
    fireEvent.click(getRowCheckbox("Hello world"));
    snapshot = getSnapshot();
    alpha = getFile(snapshot, "alpha.srt");
    expect(getItem(alpha, "Hello world")).toMatchObject({
      status: "confirmed_sign",
      manualDecision: "confirmed_sign",
    });
    expect(getRowCheckbox("Hello world").checked).toBe(true);

    // The other file was never modified.
    beta = getFile(snapshot, "beta.ass");
    expect(getItem(beta, "ASS normal").status).toBe("normal");
    expect(getItem(beta, "ASS sign")).toMatchObject({
      status: "confirmed_sign",
      manualDecision: "none",
    });
  });

  it("classifies uploaded events with the new built-in rules", async () => {
    const { container } = renderFlowApp();
    uploadFiles(container, [
      makeAssFile("rules.ass", [
        "Dialogue: 0,0:00:05.00,0:00:06.00,OP kara,,0,0,0,,OP subtitle",
        "Dialogue: 0,0:00:07.00,0:00:08.00,Default,,0,0,0,,Open dialogue",
        "Dialogue: 0,0:00:09.00,0:00:10.00,Title,,0,0,0,,Title card",
        "Dialogue: 0,0:00:11.00,0:00:12.00,Default,,0,0,0,,{\\an8}",
        "Dialogue: 0,0:00:13.00,0:00:14.00,Default,,0,0,0,,{\\i1}перевод{\\i0}",
        "Dialogue: 0,0:00:15.00,0:00:16.00,Default,,0,0,0,,{\\an8}mystlab.ru",
      ]),
    ]);

    const snapshot = await waitForUploadedFiles(1);
    const file = getFile(snapshot, "rules.ass");

    expect(getItem(file, "OP subtitle")).toMatchObject({
      status: "confirmed_sign",
      manualDecision: "none",
    });
    expect(getItem(file, "Open dialogue")).toMatchObject({
      status: "normal",
      manualDecision: "none",
    });
    expect(getItem(file, "Title card")).toMatchObject({
      status: "confirmed_sign",
      manualDecision: "none",
    });
    expect(getItem(file, "{\\an8}")).toMatchObject({
      status: "confirmed_sign",
      manualDecision: "none",
    });
    expect(getItem(file, "{\\i1}перевод{\\i0}")).toMatchObject({
      status: "suspected",
      manualDecision: "none",
    });
    expect(getItem(file, "{\\an8}mystlab.ru")).toMatchObject({
      status: "confirmed_sign",
      manualDecision: "none",
    });
  });

  it("flushes an editor edit on an immediate row switch and edits only the open row in a multi-selection", async () => {
    const { container } = renderFlowApp();
    uploadFiles(container, [makeSrtFile("lines.srt", ["First line", "Second line", "Third line"])]);

    let snapshot = await waitForUploadedFiles(1);
    const file = getFile(snapshot, "lines.srt");
    const firstId = getItem(file, "First line").id;
    const secondId = getItem(file, "Second line").id;
    const thirdId = getItem(file, "Third line").id;

    // Open the first row in the editor and type without waiting for the debounce.
    fireEvent.mouseDown(getRow("First line"), { button: 0 });
    const contentInput = screen.getByLabelText(t.content);
    expect(contentInput).toHaveValue("First line");

    fireEvent.change(contentInput, { target: { value: "First edited" } });
    expect(getItem(getFile(getSnapshot(), "lines.srt"), "First line").content).toBe("First line");

    // Immediate click on another row flushes the pending edit to the original item.
    fireEvent.mouseDown(getRow("Second line"), { button: 0 });
    snapshot = getSnapshot();
    expect(getSnapshot().selectedItemId).toBe(secondId);
    expect(snapshot.files[0]!.items.find((item) => item.id === firstId)?.content).toBe(
      "First edited"
    );
    expect(snapshot.files[0]!.items.find((item) => item.id === secondId)?.content).toBe(
      "Second line"
    );
    expect(screen.getByLabelText(t.content)).toHaveValue("Second line");

    // Multi-select the first two rows with the second row open in the editor.
    fireEvent.mouseDown(getRow("First edited"), { button: 0 });
    fireEvent.mouseDown(getRow("Second line"), { button: 0, ctrlKey: true });
    snapshot = getSnapshot();
    expect(snapshot.selectedItemId).toBe(secondId);
    expect(snapshot.selectedItemIds).toEqual([firstId, secondId]);
    expect(screen.getByLabelText(t.content)).toHaveValue("Second line");

    // Editing affects only the open row even when several rows are selected.
    fireEvent.change(screen.getByLabelText(t.content), { target: { value: "Second edited" } });
    await waitFor(
      () => {
        expect(
          getFile(getSnapshot(), "lines.srt").items.find((item) => item.id === secondId)?.content
        ).toBe("Second edited");
      },
      { timeout: 1500 }
    );

    snapshot = getSnapshot();
    const updatedFile = getFile(snapshot, "lines.srt");
    expect(updatedFile.items.find((item) => item.id === firstId)?.content).toBe("First edited");
    expect(updatedFile.items.find((item) => item.id === secondId)?.content).toBe("Second edited");
    expect(updatedFile.items.find((item) => item.id === thirdId)?.content).toBe("Third line");
    expect(snapshot.selectedItemIds).toEqual([firstId, secondId]);
    expect(snapshot.selectedItemId).toBe(secondId);
  });

  it("applies search, sorting, Shift selection and Shift toggle only to visible rows", async () => {
    const { container } = renderFlowApp();
    uploadFiles(container, [
      makeSrtFile("search.srt", [
        "Alpha three",
        "Beta two",
        "Alpha five",
        "Gamma four",
        "Alpha one",
      ]),
    ]);

    let snapshot = await waitForUploadedFiles(1);
    let file = getFile(snapshot, "search.srt");
    const idByContent = new Map(file.items.map((item) => [item.content, item.id]));
    const id = (content: string): string => {
      const value = idByContent.get(content);
      if (!value) throw new Error(`Missing id for "${content}"`);
      return value;
    };

    // Search filters the visible rows.
    fireEvent.change(screen.getByPlaceholderText(t.searchPlaceholder), {
      target: { value: "Alpha" },
    });
    await waitFor(() => {
      expect(getVisibleRowContents()).toHaveLength(3);
    });
    expect(getVisibleRowContents()).toEqual(["Alpha three", "Alpha five", "Alpha one"]);
    expect(screen.queryByText("Beta two")).not.toBeInTheDocument();
    expect(screen.queryByText("Gamma four")).not.toBeInTheDocument();

    // Sort remaining visible rows by content ascending.
    fireEvent.click(screen.getByRole("button", { name: t.content }));
    expect(screen.getByRole("button", { name: t.content }).closest("th")).toHaveAttribute(
      "aria-sort",
      "ascending"
    );
    expect(getVisibleRowContents()).toEqual(["Alpha five", "Alpha one", "Alpha three"]);

    // Shift-click selection spans only the visible, sorted rows.
    fireEvent.mouseDown(getRow("Alpha five"), { button: 0 });
    fireEvent.mouseDown(getRow("Alpha three"), { button: 0, shiftKey: true });
    snapshot = getSnapshot();
    expect(snapshot.selectedItemIds).toEqual([
      id("Alpha five"),
      id("Alpha one"),
      id("Alpha three"),
    ]);
    expect(snapshot.selectedItemId).toBe(id("Alpha three"));

    // Shift-toggle a range of visible rows via checkboxes.
    fireEvent.mouseDown(getRow("Alpha five"), { button: 0 });
    fireEvent.click(getRowCheckbox("Alpha five"));
    snapshot = getSnapshot();
    file = getFile(snapshot, "search.srt");
    expect(getItem(file, "Alpha five")).toMatchObject({
      status: "confirmed_sign",
      manualDecision: "confirmed_sign",
    });

    fireEvent.click(getRowCheckbox("Alpha three"), { shiftKey: true });
    snapshot = getSnapshot();
    file = getFile(snapshot, "search.srt");

    expect(getItem(file, "Alpha five")).toMatchObject({
      status: "ignored",
      manualDecision: "ignored",
    });
    expect(getItem(file, "Alpha one")).toMatchObject({
      status: "confirmed_sign",
      manualDecision: "confirmed_sign",
    });
    expect(getItem(file, "Alpha three")).toMatchObject({
      status: "confirmed_sign",
      manualDecision: "confirmed_sign",
    });

    // Rows hidden by the search filter are untouched.
    expect(getItem(file, "Beta two")).toMatchObject({
      status: "normal",
      manualDecision: "none",
    });
    expect(getItem(file, "Gamma four")).toMatchObject({
      status: "normal",
      manualDecision: "none",
    });
    expect(getVisibleRowContents()).toEqual(["Alpha five", "Alpha one", "Alpha three"]);
    expect(getRowCheckbox("Alpha five").checked).toBe(false);
    expect(getRowCheckbox("Alpha one").checked).toBe(true);
    expect(getRowCheckbox("Alpha three").checked).toBe(true);
  });

  it("exports VTT after warning confirmation and converts suspected rows to confirmed_sign", async () => {
    const { container } = renderFlowApp();
    uploadFiles(container, [makeSrtFile("alpha.srt", ["Normal line", "SUSPECTED LINE"])]);

    await waitForUploadedFiles(1);
    expect(downloadBlobSpy).not.toHaveBeenCalled();

    // Trigger VTT export from the header dropdown.
    fireEvent.click(screen.getByRole("button", { name: t.exportMainButton }));
    fireEvent.click(screen.getByRole("menuitem", { name: t.exportVttSubtitles }));

    // The confirmation warning is shown and nothing is downloaded yet.
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByText(t.warningTitle)).toBeInTheDocument();
    expect(within(dialog).getByText(t.warningDesc)).toBeInTheDocument();
    expect(downloadBlobSpy).not.toHaveBeenCalled();
    expect(getItem(getFile(getSnapshot(), "alpha.srt"), "SUSPECTED LINE").status).toBe("suspected");

    // Confirm the export.
    fireEvent.click(within(dialog).getByRole("button", { name: t.confirmExport }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    const snapshot = getSnapshot();
    const file = getFile(snapshot, "alpha.srt");
    expect(getItem(file, "SUSPECTED LINE")).toMatchObject({
      status: "confirmed_sign",
      manualDecision: "confirmed_sign",
    });
    expect(getItem(file, "Normal line")).toMatchObject({
      status: "normal",
      manualDecision: "none",
    });

    expect(downloadBlobSpy).toHaveBeenCalledTimes(1);
    expect(downloadBlobSpy).toHaveBeenCalledWith(expect.any(Blob), "alpha.vtt");
    const vtt = await readBlob(downloadBlobSpy.mock.calls[0][0] as Blob);
    expect(vtt).toContain("Normal line");
    expect(vtt).not.toContain("SUSPECTED LINE");
  });

  it("exports both VTT and ASS after combined export confirmation", async () => {
    const { container } = renderFlowApp();
    uploadFiles(container, [makeSrtFile("alpha.srt", ["Normal line", "SUSPECTED LINE"])]);

    await waitForUploadedFiles(1);

    fireEvent.click(screen.getByRole("button", { name: t.exportMainButton }));
    fireEvent.click(screen.getByRole("menuitem", { name: t.exportCombined }));

    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByText(t.warningTitle)).toBeInTheDocument();
    expect(downloadBlobSpy).not.toHaveBeenCalled();
    expect(getItem(getFile(getSnapshot(), "alpha.srt"), "SUSPECTED LINE").status).toBe("suspected");

    fireEvent.click(within(dialog).getByRole("button", { name: t.confirmExport }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    expect(downloadBlobSpy).toHaveBeenCalledTimes(2);
    expect(downloadBlobSpy).toHaveBeenNthCalledWith(1, expect.any(Blob), "alpha.vtt");
    expect(downloadBlobSpy).toHaveBeenNthCalledWith(2, expect.any(Blob), "alpha_captions.ass");

    const snapshot = getSnapshot();
    const file = getFile(snapshot, "alpha.srt");
    expect(getItem(file, "SUSPECTED LINE")).toMatchObject({
      status: "confirmed_sign",
      manualDecision: "confirmed_sign",
    });
    expect(getItem(file, "Normal line")).toMatchObject({
      status: "normal",
      manualDecision: "none",
    });

    const vtt = await readBlob(downloadBlobSpy.mock.calls[0][0] as Blob);
    const ass = await readBlob(downloadBlobSpy.mock.calls[1][0] as Blob);
    expect(vtt).toContain("Normal line");
    expect(vtt).not.toContain("SUSPECTED LINE");
    expect(ass).toContain("SUSPECTED LINE");
  });

  it("exports all files as a combined ZIP with a global suspected warning and undoable conversion", async () => {
    const { container } = renderFlowApp();
    uploadFiles(container, [
      makeSrtFile("alpha.srt", ["Normal line", "SUSPECTED LINE"]),
      makeSrtFile("beta.srt", ["Beta normal"]),
    ]);

    await waitForUploadedFiles(2);

    // Open the export dropdown and choose batch ZIP export.
    fireEvent.click(screen.getByRole("button", { name: t.exportMainButton }));
    fireEvent.click(screen.getByRole("menuitem", { name: t.exportAllZip }));

    const compositionDialog = screen.getByRole("dialog");
    expect(within(compositionDialog).getByText(t.exportCompositionTitle)).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: t.exportCombined })).toBeChecked();

    fireEvent.click(within(compositionDialog).getByRole("button", { name: t.export }));

    // Global warning mentions affected files and lines; nothing downloaded yet.
    const warningDialog = screen.getByRole("dialog");
    const expectedWarning = t.warningDescAll.replace("{files}", "1").replace("{lines}", "1");
    expect(within(warningDialog).getByText(expectedWarning)).toBeInTheDocument();
    expect(downloadBlobSpy).not.toHaveBeenCalled();

    fireEvent.click(within(warningDialog).getByRole("button", { name: t.confirmExport }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(downloadBlobSpy).toHaveBeenCalledTimes(1);
    const [zipBlob, zipFileName] = downloadBlobSpy.mock.calls[0] as [Blob, string];
    expect(zipFileName).toMatch(/^cuesub_combined_\d{4}-\d{2}-\d{2}_\d{2}-\d{2}\.zip$/);

    const unzipped = unzipSync(await readBlobBytes(zipBlob));
    expect(Object.keys(unzipped).sort()).toEqual(["alpha.vtt", "alpha_captions.ass", "beta.vtt"]);
    expect(strFromU8(unzipped["alpha.vtt"]!)).toContain("Normal line");
    expect(strFromU8(unzipped["alpha.vtt"]!)).not.toContain("SUSPECTED LINE");
    expect(strFromU8(unzipped["alpha_captions.ass"]!)).toContain("SUSPECTED LINE");
    expect(strFromU8(unzipped["beta.vtt"]!)).toContain("Beta normal");

    // The conversion happened in the active file and is undoable with Ctrl+Z / Ctrl+Y.
    expect(getItem(getFile(getSnapshot(), "alpha.srt"), "SUSPECTED LINE")).toMatchObject({
      status: "confirmed_sign",
      manualDecision: "confirmed_sign",
    });
    fireEvent.keyDown(window, { key: "z", code: "KeyZ", ctrlKey: true });
    expect(getItem(getFile(getSnapshot(), "alpha.srt"), "SUSPECTED LINE")).toMatchObject({
      status: "suspected",
      manualDecision: "none",
    });
    fireEvent.keyDown(window, { key: "y", code: "KeyY", ctrlKey: true });
    expect(getItem(getFile(getSnapshot(), "alpha.srt"), "SUSPECTED LINE")).toMatchObject({
      status: "confirmed_sign",
      manualDecision: "confirmed_sign",
    });
  });

  it("shows a nothing-to-export message when the selected composition has no rows", async () => {
    const { container } = renderFlowApp();
    uploadFiles(container, [makeSrtFile("plain.srt", ["Plain line"])]);

    await waitForUploadedFiles(1);

    fireEvent.click(screen.getByRole("button", { name: t.exportMainButton }));
    fireEvent.click(screen.getByRole("menuitem", { name: t.exportAllZip }));

    const compositionDialog = screen.getByRole("dialog");
    fireEvent.click(screen.getByRole("radio", { name: t.exportOnlyCaptions }));
    fireEvent.click(within(compositionDialog).getByRole("button", { name: t.export }));

    const infoDialog = screen.getByRole("dialog");
    expect(within(infoDialog).getByText(t.nothingToExportTitle)).toBeInTheDocument();
    expect(within(infoDialog).getByText(t.nothingToExportDesc)).toBeInTheDocument();
    expect(downloadBlobSpy).not.toHaveBeenCalled();

    fireEvent.click(within(infoDialog).getByRole("button", { name: t.gotIt }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("undoes and redoes an editor edit with Ctrl+Z / Ctrl+Y and header buttons", async () => {
    const { container } = renderFlowApp();
    uploadFiles(container, [makeSrtFile("lines.srt", ["First line", "Second line"])]);

    await waitForUploadedFiles(1);
    fireEvent.mouseDown(getRow("First line"), { button: 0 });

    const contentInput = screen.getByLabelText(t.content);
    expect(contentInput).toHaveValue("First line");

    fireEvent.change(contentInput, { target: { value: "First edited" } });
    await waitFor(
      () => {
        expect(getItem(getFile(getSnapshot(), "lines.srt"), "First edited").content).toBe(
          "First edited"
        );
      },
      { timeout: 1500 }
    );

    const undoButton = screen.getByRole("button", { name: t.undoTooltip });
    const redoButton = screen.getByRole("button", { name: t.redoTooltip });
    expect(undoButton).toBeEnabled();
    expect(redoButton).toBeDisabled();

    // Ctrl+Z restores the previous text in state and in the open editor.
    fireEvent.keyDown(window, { key: "z", code: "KeyZ", ctrlKey: true });
    expect(getFile(getSnapshot(), "lines.srt").items[0]?.content).toBe("First line");
    expect(screen.getByLabelText(t.content)).toHaveValue("First line");
    expect(redoButton).toBeEnabled();

    // Ctrl+Y redoes the edit.
    fireEvent.keyDown(window, { key: "y", code: "KeyY", ctrlKey: true });
    expect(getFile(getSnapshot(), "lines.srt").items[0]?.content).toBe("First edited");
    expect(screen.getByLabelText(t.content)).toHaveValue("First edited");
    expect(redoButton).toBeDisabled();

    // Header Undo/Redo buttons trigger the same history.
    fireEvent.click(undoButton);
    expect(getFile(getSnapshot(), "lines.srt").items[0]?.content).toBe("First line");
    fireEvent.click(redoButton);
    expect(getFile(getSnapshot(), "lines.srt").items[0]?.content).toBe("First edited");
  });

  it("undoes a status toggle and a mass toggle as single Ctrl+Z steps", async () => {
    const { container } = renderFlowApp();
    uploadFiles(container, [makeSrtFile("status.srt", ["Alpha", "Beta", "Gamma"])]);

    await waitForUploadedFiles(1);

    // Single status toggle → undo.
    fireEvent.click(getRowCheckbox("Alpha"));
    expect(getItem(getFile(getSnapshot(), "status.srt"), "Alpha")).toMatchObject({
      status: "confirmed_sign",
      manualDecision: "confirmed_sign",
    });
    fireEvent.keyDown(window, { key: "z", code: "KeyZ", ctrlKey: true });
    expect(getItem(getFile(getSnapshot(), "status.srt"), "Alpha")).toMatchObject({
      status: "normal",
      manualDecision: "none",
    });

    // Select all visible rows, then toggle one checkbox → one mass-toggle step.
    fireEvent.keyDown(window, { key: "a", code: "KeyA", ctrlKey: true });
    let snapshot = getSnapshot();
    expect(snapshot.selectedItemIds).toHaveLength(3);
    const firstId = snapshot.files[0]!.items[0]!.id;
    expect(snapshot.selectedItemId).toBe(firstId);

    fireEvent.click(getRowCheckbox("Alpha"));
    snapshot = getSnapshot();
    expect(snapshot.files[0]!.items.map((item) => item.status)).toEqual([
      "confirmed_sign",
      "confirmed_sign",
      "confirmed_sign",
    ]);

    fireEvent.keyDown(window, { key: "z", code: "KeyZ", ctrlKey: true });
    snapshot = getSnapshot();
    expect(snapshot.files[0]!.items.map((item) => item.status)).toEqual([
      "normal",
      "normal",
      "normal",
    ]);
    // Selection survives status-only undo.
    expect(snapshot.selectedItemIds).toHaveLength(3);
    expect(snapshot.selectedItemId).toBe(firstId);
  });

  it("keeps history per file and scopes Ctrl+Z to the active file", async () => {
    const { container } = renderFlowApp();
    uploadFiles(container, [
      makeSrtFile("alpha.srt", ["Alpha line"]),
      makeSrtFile("beta.srt", ["Beta line"]),
    ]);

    await waitForUploadedFiles(2);

    // Edit on Alpha.
    fireEvent.click(getRowCheckbox("Alpha line"));
    expect(getItem(getFile(getSnapshot(), "alpha.srt"), "Alpha line").status).toBe(
      "confirmed_sign"
    );

    // Switch to Beta and make a different edit.
    fireEvent.click(screen.getByRole("button", { name: "beta.srt" }));
    expect(getFile(getSnapshot(), "beta.srt").name).toBe("beta.srt");
    fireEvent.click(getRowCheckbox("Beta line"));
    expect(getItem(getFile(getSnapshot(), "beta.srt"), "Beta line").status).toBe("confirmed_sign");

    // Undo on Beta reverts only Beta; Alpha keeps its change.
    fireEvent.keyDown(window, { key: "z", code: "KeyZ", ctrlKey: true });
    let snapshot = getSnapshot();
    expect(getItem(getFile(snapshot, "beta.srt"), "Beta line").status).toBe("normal");
    expect(getItem(getFile(snapshot, "alpha.srt"), "Alpha line").status).toBe("confirmed_sign");

    // Redo on Beta restores Beta.
    fireEvent.keyDown(window, { key: "y", code: "KeyY", ctrlKey: true });
    expect(getItem(getFile(getSnapshot(), "beta.srt"), "Beta line").status).toBe("confirmed_sign");

    // Switching back to Alpha and pressing Ctrl+Z undoes Alpha's own step.
    fireEvent.click(screen.getByRole("button", { name: "alpha.srt" }));
    fireEvent.keyDown(window, { key: "z", code: "KeyZ", ctrlKey: true });
    snapshot = getSnapshot();
    expect(getItem(getFile(snapshot, "alpha.srt"), "Alpha line").status).toBe("normal");
    expect(getItem(getFile(snapshot, "beta.srt"), "Beta line").status).toBe("confirmed_sign");
  });

  it("undoes and redoes an upload batch with Ctrl+Z / Ctrl+Y", async () => {
    const { container } = renderFlowApp();
    uploadFiles(container, [
      makeSrtFile("first.srt", ["First upload"]),
      makeSrtFile("second.srt", ["Second upload"]),
    ]);

    let snapshot = await waitForUploadedFiles(2);

    // One undo removes the whole uploaded batch and shows the landing view.
    fireEvent.keyDown(window, { key: "z", code: "KeyZ", ctrlKey: true });
    snapshot = getSnapshot();
    expect(snapshot.files).toEqual([]);
    expect(snapshot.activeFileId).toBeNull();

    // Ctrl+Y from the empty workspace restores the whole batch.
    fireEvent.keyDown(window, { key: "y", code: "KeyY", ctrlKey: true });
    snapshot = getSnapshot();
    expect(snapshot.files.map((file) => file.name)).toEqual(["first.srt", "second.srt"]);
    expect(snapshot.activeFileId).toBe(snapshot.files[0]!.id);
    expect(getItem(getFile(snapshot, "first.srt"), "First upload").status).toBe("normal");

    // The batch can be undone again after redo.
    fireEvent.keyDown(window, { key: "z", code: "KeyZ", ctrlKey: true });
    expect(getSnapshot().files).toEqual([]);
  });
});

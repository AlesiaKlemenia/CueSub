import { type SubtitleItem } from "@types";

import { computeColumnVisibility } from "./subtitleColumns";

jest.mock("lucide-react", () => ({
  AlertTriangle: () => null,
  CheckCircle: () => null,
  EyeOff: () => null,
  XCircle: () => null,
}));

describe("computeColumnVisibility", () => {
  const createItem = (overrides: Partial<SubtitleItem> = {}): SubtitleItem => ({
    id: "item-1",
    index: 1,
    startTime: "00:00:01.000",
    endTime: "00:00:02.000",
    style: "Default",
    actor: "",
    effect: "",
    content: "Hello",
    status: "normal",
    manualDecision: "none",
    ...overrides,
  });

  it("returns all false flags for an empty list", () => {
    expect(computeColumnVisibility([])).toEqual({
      hasStartTime: false,
      hasEndTime: false,
      hasStyle: false,
      hasActor: false,
      hasEffect: false,
      hasContent: false,
    });
  });

  it("treats empty and whitespace-only values as missing", () => {
    const items = [
      createItem({
        startTime: "",
        endTime: "   ",
        style: "",
        actor: " ",
        effect: "",
        content: "",
      }),
    ];

    expect(computeColumnVisibility(items)).toEqual({
      hasStartTime: false,
      hasEndTime: false,
      hasStyle: false,
      hasActor: false,
      hasEffect: false,
      hasContent: false,
    });
  });

  it("aggregates flags across different items in one pass", () => {
    const items = [
      createItem({ startTime: "00:00:01.000", endTime: "", style: "", content: "" }),
      createItem({ startTime: "", endTime: "00:00:05.000", style: "", actor: "", content: "" }),
      createItem({ startTime: "", endTime: "", style: "Signs", effect: "", content: "" }),
      createItem({ startTime: "", endTime: "", style: "", actor: "Speaker", content: "" }),
      createItem({ startTime: "", endTime: "", style: "", effect: "fx", content: "Line" }),
    ];

    expect(computeColumnVisibility(items)).toEqual({
      hasStartTime: true,
      hasEndTime: true,
      hasStyle: true,
      hasActor: true,
      hasEffect: true,
      hasContent: true,
    });
  });

  it("sets only the flags that have values", () => {
    const items = [
      createItem({ startTime: "00:00:01.000", endTime: "00:00:02.000", content: "Line" }),
    ];

    expect(computeColumnVisibility(items)).toEqual({
      hasStartTime: true,
      hasEndTime: true,
      hasStyle: true,
      hasActor: false,
      hasEffect: false,
      hasContent: true,
    });
  });
});

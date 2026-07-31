import { SubtitleItem, ValidationRulesConfig } from "@types";
import { calculateStatus } from "@utils/validation";

const revalidateItems = (items: SubtitleItem[], config: ValidationRulesConfig): SubtitleItem[] => {
  return items.map((item) => {
    const ruleStatus = calculateStatus(item, config);
    if (item.status === "confirmed_sign" && ruleStatus !== "confirmed_sign") {
      return item;
    }
    if (item.status === "normal" && ruleStatus === "suspected") {
      return item;
    }
    return { ...item, status: ruleStatus };
  });
};

describe("revalidateItems status clearing", () => {
  test("should clear suspected status when validation rule is disabled", () => {
    const items: SubtitleItem[] = [
      {
        id: "1",
        index: 1,
        startTime: "00:00:01.000",
        endTime: "00:00:03.000",
        style: "Default",
        actor: "",
        effect: "",
        content: "CAPS ONLY TEXT",
        status: "suspected",
      },
    ];

    // Rule disabled (uppercaseOnly: false)
    const config: ValidationRulesConfig = {
      uppercaseOnly: false,
      containsTags: false,
      sovetRomantica: false,
    };

    const revalidated = revalidateItems(items, config);
    expect(revalidated[0].status).toBe("normal");
  });
});

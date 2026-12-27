import { SubtitleItem, ValidationRulesConfig } from "@types";

import { transitionStatus } from "./statusFsm";

describe("transitionStatus FSM", () => {
  const defaultConfig: ValidationRulesConfig = {
    uppercaseOnly: true,
    containsTags: true,
    sovetRomantica: false,
  };

  const createItem = (status: SubtitleItem["status"], content = "TEST"): SubtitleItem => ({
    id: "1",
    index: 1,
    startTime: "00:00:01.000",
    endTime: "00:00:03.000",
    style: "Default",
    actor: "",
    effect: "",
    content,
    status,
  });

  describe("TOGGLE action", () => {
    it("should transition confirmed_sign to normal", () => {
      const item = createItem("confirmed_sign");
      expect(transitionStatus(item, "TOGGLE")).toBe("normal");
    });

    it("should transition normal to confirmed_sign", () => {
      const item = createItem("normal");
      expect(transitionStatus(item, "TOGGLE")).toBe("confirmed_sign");
    });

    it("should transition suspected to confirmed_sign", () => {
      const item = createItem("suspected");
      expect(transitionStatus(item, "TOGGLE")).toBe("confirmed_sign");
    });
  });

  describe("CONFIRM action", () => {
    it("should transition suspected to confirmed_sign", () => {
      const item = createItem("suspected");
      expect(transitionStatus(item, "CONFIRM", defaultConfig)).toBe("confirmed_sign");
    });

    it("should transition confirmed_sign back to rule-calculated status (unmark)", () => {
      const item = createItem("confirmed_sign", "hello world");
      expect(transitionStatus(item, "CONFIRM", defaultConfig)).toBe("normal");
    });

    // Characterization (этап 0): фиксирует текущий баг — «снятие отметки» на rule-based
    // confirmed_sign пересчитывает правило и возвращает тот же confirmed_sign.
    // Этап 1 перепишет тест: переход в ignored с manualDecision: "ignored".
    it("characterization: unmark of rule-based confirmed_sign keeps confirmed_sign", () => {
      const ruleBasedSign: SubtitleItem = {
        ...createItem("confirmed_sign", "Hello"),
        style: "Signs",
      };
      expect(transitionStatus(ruleBasedSign, "CONFIRM", defaultConfig)).toBe("confirmed_sign");
    });
  });

  describe("IGNORE action", () => {
    it("should transition any status to normal", () => {
      expect(transitionStatus(createItem("suspected"), "IGNORE")).toBe("normal");
      expect(transitionStatus(createItem("confirmed_sign"), "IGNORE")).toBe("normal");
      expect(transitionStatus(createItem("normal"), "IGNORE")).toBe("normal");
    });
  });

  describe("REVALIDATE action", () => {
    it("should recalculate status based on rules config", () => {
      const item = createItem("normal", "UPPERCASE CONTENT");
      expect(transitionStatus(item, "REVALIDATE", defaultConfig)).toBe("suspected");
    });
  });
});

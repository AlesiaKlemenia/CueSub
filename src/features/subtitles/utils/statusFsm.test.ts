import { type ManualDecision, type SubtitleItem, type SubtitleStatus } from "@types";

import { resolveStatus, transitionStatus } from "./statusFsm";

describe("statusFsm", () => {
  const createItem = (
    status: SubtitleStatus,
    content = "TEST",
    manualDecision: ManualDecision = "none"
  ): SubtitleItem => ({
    id: "1",
    index: 1,
    startTime: "00:00:01.000",
    endTime: "00:00:03.000",
    style: "Default",
    actor: "",
    effect: "",
    content,
    status,
    manualDecision,
  });

  describe("resolveStatus", () => {
    it("returns confirmed_sign when manualDecision is confirmed_sign regardless of rules", () => {
      expect(resolveStatus(createItem("normal", "hello world", "confirmed_sign"))).toBe(
        "confirmed_sign"
      );
    });

    it("returns ignored when manualDecision is ignored regardless of rules", () => {
      expect(resolveStatus(createItem("suspected", "SIGN", "ignored"))).toBe("ignored");
      expect(
        resolveStatus({
          ...createItem("normal", "Hello"),
          style: "Signs",
          manualDecision: "ignored",
        })
      ).toBe("ignored");
    });

    it("falls back to calculateStatus when manualDecision is none", () => {
      expect(resolveStatus(createItem("normal", "hello world", "none"))).toBe("normal");
      expect(resolveStatus(createItem("normal", "UPPERCASE CONTENT", "none"))).toBe("suspected");
      expect(resolveStatus({ ...createItem("normal", "Hello", "none"), style: "Signs" })).toBe(
        "confirmed_sign"
      );
    });

    it("keeps manual decisions above the new sign and credit rules", () => {
      expect(
        resolveStatus({
          ...createItem("normal", "{\\i1}перевод{\\i0}", "ignored"),
          style: "OP",
        })
      ).toBe("ignored");
      expect(
        resolveStatus({
          ...createItem("normal", "{\\an8}", "confirmed_sign"),
        })
      ).toBe("confirmed_sign");
      expect(
        resolveStatus({
          ...createItem("normal", "Hello", "none"),
          style: "OP",
        })
      ).toBe("confirmed_sign");
      expect(
        resolveStatus({
          ...createItem("normal", "{\\i1}перевод{\\i0}", "none"),
        })
      ).toBe("suspected");
    });
  });

  describe("TOGGLE action", () => {
    it("transitions confirmed_sign to ignored", () => {
      const item = createItem("confirmed_sign");
      expect(transitionStatus(item, "TOGGLE")).toEqual({
        status: "ignored",
        manualDecision: "ignored",
      });
    });

    it("transitions ignored to confirmed_sign", () => {
      const item = createItem("ignored", "TEST", "ignored");
      expect(transitionStatus(item, "TOGGLE")).toEqual({
        status: "confirmed_sign",
        manualDecision: "confirmed_sign",
      });
    });

    it("transitions normal to confirmed_sign", () => {
      const item = createItem("normal");
      expect(transitionStatus(item, "TOGGLE")).toEqual({
        status: "confirmed_sign",
        manualDecision: "confirmed_sign",
      });
    });

    it("transitions suspected to confirmed_sign", () => {
      const item = createItem("suspected");
      expect(transitionStatus(item, "TOGGLE")).toEqual({
        status: "confirmed_sign",
        manualDecision: "confirmed_sign",
      });
    });
  });

  describe("CONFIRM action", () => {
    it("transitions suspected to confirmed_sign", () => {
      const item = createItem("suspected");
      expect(transitionStatus(item, "CONFIRM")).toEqual({
        status: "confirmed_sign",
        manualDecision: "confirmed_sign",
      });
    });

    it("transitions manually confirmed_sign to ignored (unmark)", () => {
      const item = createItem("confirmed_sign", "hello world", "confirmed_sign");
      expect(transitionStatus(item, "CONFIRM")).toEqual({
        status: "ignored",
        manualDecision: "ignored",
      });
    });

    it("transitions rule-based confirmed_sign to ignored on unmark", () => {
      const ruleBasedSign: SubtitleItem = {
        ...createItem("confirmed_sign", "Hello"),
        style: "Signs",
      };
      expect(transitionStatus(ruleBasedSign, "CONFIRM")).toEqual({
        status: "ignored",
        manualDecision: "ignored",
      });
    });

    it("keeps normal unchanged", () => {
      const item = createItem("normal");
      expect(transitionStatus(item, "CONFIRM")).toEqual({
        status: "normal",
        manualDecision: "none",
      });
    });

    it("keeps ignored unchanged", () => {
      const item = createItem("ignored", "TEST", "ignored");
      expect(transitionStatus(item, "CONFIRM")).toEqual({
        status: "ignored",
        manualDecision: "ignored",
      });
    });

    it("unmark of rule-based confirmed_sign then TOGGLE returns confirmed_sign", () => {
      const ruleBasedSign: SubtitleItem = {
        ...createItem("confirmed_sign", "Hello"),
        style: "Signs",
      };
      const unmarked = transitionStatus(ruleBasedSign, "CONFIRM");
      const toggledAgain = transitionStatus({ ...ruleBasedSign, ...unmarked }, "TOGGLE");
      expect(toggledAgain).toEqual({
        status: "confirmed_sign",
        manualDecision: "confirmed_sign",
      });
    });
  });

  describe("IGNORE action", () => {
    it("transitions suspected to ignored", () => {
      expect(transitionStatus(createItem("suspected"), "IGNORE")).toEqual({
        status: "ignored",
        manualDecision: "ignored",
      });
    });

    it("transitions confirmed_sign to ignored", () => {
      expect(transitionStatus(createItem("confirmed_sign"), "IGNORE")).toEqual({
        status: "ignored",
        manualDecision: "ignored",
      });
    });

    it("keeps normal unchanged", () => {
      expect(transitionStatus(createItem("normal"), "IGNORE")).toEqual({
        status: "normal",
        manualDecision: "none",
      });
    });

    it("keeps ignored unchanged", () => {
      expect(transitionStatus(createItem("ignored", "TEST", "ignored"), "IGNORE")).toEqual({
        status: "ignored",
        manualDecision: "ignored",
      });
    });
  });

  describe("REVALIDATE action", () => {
    it("recalculates status based on rules when no manual decision exists", () => {
      const item = createItem("normal", "UPPERCASE CONTENT");
      expect(transitionStatus(item, "REVALIDATE")).toEqual({
        status: "suspected",
        manualDecision: "none",
      });
    });

    it("preserves manual confirmed_sign decision", () => {
      const item = createItem("suspected", "hello world", "confirmed_sign");
      expect(transitionStatus(item, "REVALIDATE")).toEqual({
        status: "confirmed_sign",
        manualDecision: "confirmed_sign",
      });
    });

    it("preserves manual ignored decision even when rules would flag the item", () => {
      const item: SubtitleItem = {
        ...createItem("normal", "Hello", "ignored"),
        style: "Signs",
      };
      expect(transitionStatus(item, "REVALIDATE")).toEqual({
        status: "ignored",
        manualDecision: "ignored",
      });
    });
  });
});

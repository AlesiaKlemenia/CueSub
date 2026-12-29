import {
  type ManualDecision,
  type SubtitleItem,
  type SubtitleStatus,
  type ValidationRulesConfig,
} from "@types";

import { resolveStatus, transitionStatus } from "./statusFsm";

describe("statusFsm", () => {
  const defaultConfig: ValidationRulesConfig = {
    uppercaseOnly: true,
    containsTags: true,
    sovetRomantica: false,
  };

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
      expect(
        resolveStatus(createItem("normal", "hello world", "confirmed_sign"), defaultConfig)
      ).toBe("confirmed_sign");
    });

    it("returns ignored when manualDecision is ignored regardless of rules", () => {
      expect(resolveStatus(createItem("suspected", "SIGN", "ignored"), defaultConfig)).toBe(
        "ignored"
      );
      expect(
        resolveStatus(
          { ...createItem("normal", "Hello"), style: "Signs", manualDecision: "ignored" },
          defaultConfig
        )
      ).toBe("ignored");
    });

    it("falls back to calculateStatus when manualDecision is none", () => {
      expect(resolveStatus(createItem("normal", "hello world", "none"), defaultConfig)).toBe(
        "normal"
      );
      expect(resolveStatus(createItem("normal", "UPPERCASE CONTENT", "none"), defaultConfig)).toBe(
        "suspected"
      );
      expect(
        resolveStatus({ ...createItem("normal", "Hello", "none"), style: "Signs" }, defaultConfig)
      ).toBe("confirmed_sign");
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
      expect(transitionStatus(item, "CONFIRM", defaultConfig)).toEqual({
        status: "confirmed_sign",
        manualDecision: "confirmed_sign",
      });
    });

    it("transitions manually confirmed_sign to ignored (unmark)", () => {
      const item = createItem("confirmed_sign", "hello world", "confirmed_sign");
      expect(transitionStatus(item, "CONFIRM", defaultConfig)).toEqual({
        status: "ignored",
        manualDecision: "ignored",
      });
    });

    it("transitions rule-based confirmed_sign to ignored on unmark", () => {
      const ruleBasedSign: SubtitleItem = {
        ...createItem("confirmed_sign", "Hello"),
        style: "Signs",
      };
      expect(transitionStatus(ruleBasedSign, "CONFIRM", defaultConfig)).toEqual({
        status: "ignored",
        manualDecision: "ignored",
      });
    });

    it("keeps normal unchanged", () => {
      const item = createItem("normal");
      expect(transitionStatus(item, "CONFIRM", defaultConfig)).toEqual({
        status: "normal",
        manualDecision: "none",
      });
    });

    it("keeps ignored unchanged", () => {
      const item = createItem("ignored", "TEST", "ignored");
      expect(transitionStatus(item, "CONFIRM", defaultConfig)).toEqual({
        status: "ignored",
        manualDecision: "ignored",
      });
    });

    it("unmark of rule-based confirmed_sign then TOGGLE returns confirmed_sign", () => {
      const ruleBasedSign: SubtitleItem = {
        ...createItem("confirmed_sign", "Hello"),
        style: "Signs",
      };
      const unmarked = transitionStatus(ruleBasedSign, "CONFIRM", defaultConfig);
      const toggledAgain = transitionStatus(
        { ...ruleBasedSign, ...unmarked },
        "TOGGLE",
        defaultConfig
      );
      expect(toggledAgain).toEqual({
        status: "confirmed_sign",
        manualDecision: "confirmed_sign",
      });
    });
  });

  describe("IGNORE action", () => {
    it("transitions suspected to ignored", () => {
      expect(transitionStatus(createItem("suspected"), "IGNORE", defaultConfig)).toEqual({
        status: "ignored",
        manualDecision: "ignored",
      });
    });

    it("transitions confirmed_sign to ignored", () => {
      expect(transitionStatus(createItem("confirmed_sign"), "IGNORE", defaultConfig)).toEqual({
        status: "ignored",
        manualDecision: "ignored",
      });
    });

    it("keeps normal unchanged", () => {
      expect(transitionStatus(createItem("normal"), "IGNORE", defaultConfig)).toEqual({
        status: "normal",
        manualDecision: "none",
      });
    });

    it("keeps ignored unchanged", () => {
      expect(
        transitionStatus(createItem("ignored", "TEST", "ignored"), "IGNORE", defaultConfig)
      ).toEqual({ status: "ignored", manualDecision: "ignored" });
    });
  });

  describe("REVALIDATE action", () => {
    it("recalculates status based on rules when no manual decision exists", () => {
      const item = createItem("normal", "UPPERCASE CONTENT");
      expect(transitionStatus(item, "REVALIDATE", defaultConfig)).toEqual({
        status: "suspected",
        manualDecision: "none",
      });
    });

    it("preserves manual confirmed_sign decision", () => {
      const item = createItem("suspected", "hello world", "confirmed_sign");
      expect(transitionStatus(item, "REVALIDATE", defaultConfig)).toEqual({
        status: "confirmed_sign",
        manualDecision: "confirmed_sign",
      });
    });

    it("preserves manual ignored decision even when rules would flag the item", () => {
      const item: SubtitleItem = {
        ...createItem("normal", "Hello", "ignored"),
        style: "Signs",
      };
      expect(transitionStatus(item, "REVALIDATE", defaultConfig)).toEqual({
        status: "ignored",
        manualDecision: "ignored",
      });
    });

    it("keeps status and decision when config is not provided", () => {
      const item = createItem("suspected", "Hello", "none");
      expect(transitionStatus(item, "REVALIDATE")).toEqual({
        status: "suspected",
        manualDecision: "none",
      });
    });
  });
});

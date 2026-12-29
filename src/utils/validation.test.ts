import { type SubtitleItem } from "../types";
import {
  calculateStatus,
  getValidationReasons,
  hasSignKeyword,
  hasTags,
  isUppercase,
  stripTags,
} from "./validation";

describe("Validation Utility Functions", () => {
  test("hasSignKeyword detects sign keywords case-insensitively", () => {
    expect(hasSignKeyword("Signs")).toBe(true);
    expect(hasSignKeyword("надпись_1")).toBe(true);
    expect(hasSignKeyword("TEXT")).toBe(true);
    expect(hasSignKeyword("Dialogue")).toBe(false);
  });

  test("isUppercase checks for uppercase letters only", () => {
    expect(isUppercase("HELLO WORLD")).toBe(true);
    expect(isUppercase("ПРИВЕТ")).toBe(true);
    expect(isUppercase("Hello")).toBe(false);
    expect(isUppercase("12345")).toBe(false); // No letters
    expect(isUppercase("!!!")).toBe(false); // No letters
  });

  test("hasTags detects curly brace tags and HTML-like tags", () => {
    expect(hasTags("{\\an8}Hello")).toBe(true);
    expect(hasTags("Hello {tag} world")).toBe(true);
    expect(hasTags("<i>Italic text</i>")).toBe(true);
    expect(hasTags('Hello <font color="red">world</font>')).toBe(true);
    expect(hasTags("Hello world")).toBe(false);
  });

  test("stripTags removes curly brace tags and HTML-like tags", () => {
    expect(stripTags("{\\an8}Hello")).toBe("Hello");
    expect(stripTags("<i>Hello</i> {\\b1}World")).toBe("Hello World");
    expect(stripTags('Hello <font color="red">World</font>')).toBe("Hello World");
    expect(stripTags("No tags here")).toBe("No tags here");
  });
});

describe("Status Calculation Engine", () => {
  const defaultConfig = {
    uppercaseOnly: true,
    containsTags: true,
    sovetRomantica: false,
  };

  test("should classify as confirmed_sign if Style or Actor contains sign keywords", () => {
    const item: Omit<SubtitleItem, "status" | "manualDecision"> = {
      id: "1",
      index: 1,
      startTime: "00:00:00.000",
      endTime: "00:00:02.000",
      style: "Default_Sign",
      actor: "Narrator",
      effect: "",
      content: "Hello",
    };
    expect(calculateStatus(item, defaultConfig)).toBe("confirmed_sign");

    const item2: Omit<SubtitleItem, "status" | "manualDecision"> = {
      id: "2",
      index: 2,
      startTime: "00:00:00.000",
      endTime: "00:00:02.000",
      style: "Default",
      actor: "текст",
      effect: "",
      content: "Hello",
    };
    expect(calculateStatus(item2, defaultConfig)).toBe("confirmed_sign");
    const item2b: Omit<SubtitleItem, "status" | "manualDecision"> = {
      id: "2b",
      index: 2,
      startTime: "00:00:00.000",
      endTime: "00:00:02.000",
      style: "Default",
      actor: "Narrator",
      effect: "sign_fade",
      content: "Hello",
    };
    expect(calculateStatus(item2b, defaultConfig)).toBe("confirmed_sign");
  });

  test("should classify as suspected if uppercase is detected and rule is enabled", () => {
    const item: Omit<SubtitleItem, "status" | "manualDecision"> = {
      id: "1",
      index: 1,
      startTime: "00:00:00.000",
      endTime: "00:00:02.000",
      style: "Default",
      actor: "Narrator",
      effect: "",
      content: "HELLO WORLD",
    };
    expect(calculateStatus(item, defaultConfig)).toBe("suspected");

    // If disabled, should be normal
    expect(calculateStatus(item, { ...defaultConfig, uppercaseOnly: false })).toBe("normal");
  });

  test("should classify as suspected if tags are detected and rule is enabled", () => {
    const item: Omit<SubtitleItem, "status" | "manualDecision"> = {
      id: "1",
      index: 1,
      startTime: "00:00:00.000",
      endTime: "00:00:02.000",
      style: "Default",
      actor: "Narrator",
      effect: "",
      content: "{\\an8}Hello",
    };
    expect(calculateStatus(item, defaultConfig)).toBe("suspected");

    const itemHTML: Omit<SubtitleItem, "status" | "manualDecision"> = {
      id: "2",
      index: 2,
      startTime: "00:00:00.000",
      endTime: "00:00:02.000",
      style: "Default",
      actor: "Narrator",
      effect: "",
      content: "<i>Hello</i>",
    };
    expect(calculateStatus(itemHTML, defaultConfig)).toBe("suspected");

    // If disabled, should be normal
    expect(calculateStatus(item, { ...defaultConfig, containsTags: false })).toBe("normal");
    expect(calculateStatus(itemHTML, { ...defaultConfig, containsTags: false })).toBe("normal");
  });

  test("should classify as normal if no rules are violated", () => {
    const item: Omit<SubtitleItem, "status" | "manualDecision"> = {
      id: "1",
      index: 1,
      startTime: "00:00:00.000",
      endTime: "00:00:02.000",
      style: "Default",
      actor: "Narrator",
      effect: "",
      content: "Hello World",
    };
    expect(calculateStatus(item, defaultConfig)).toBe("normal");
  });

  test("should classify according to SovetRomantica rule when active", () => {
    const configWithSR = {
      uppercaseOnly: false,
      containsTags: false,
      sovetRomantica: true,
    };

    // Style is DefaultSR -> should be normal (doesn't trigger SR checks)
    const item1: Omit<SubtitleItem, "status" | "manualDecision"> = {
      id: "1",
      index: 1,
      startTime: "00:00:00.000",
      endTime: "00:00:02.000",
      style: "DefaultSR",
      actor: "Narrator",
      effect: "",
      content: "{\\an8}Hello",
    };
    expect(calculateStatus(item1, configWithSR)).toBe("normal");

    // Style is DefaultSR and actor contains sign keyword -> should still be normal
    const item1b: Omit<SubtitleItem, "status" | "manualDecision"> = {
      id: "1b",
      index: 1,
      startTime: "00:00:00.000",
      endTime: "00:00:02.000",
      style: "DefaultSR",
      actor: "надпись",
      effect: "",
      content: "Hello",
    };
    expect(calculateStatus(item1b, configWithSR)).toBe("normal");

    // Style is DefaultSR and has at least two tags inside curly braces -> should be suspected
    const item1c: Omit<SubtitleItem, "status" | "manualDecision"> = {
      id: "1c",
      index: 1,
      startTime: "00:00:00.000",
      endTime: "00:00:02.000",
      style: "DefaultSR",
      actor: "Narrator",
      effect: "",
      content: "{\\an8\\pos(192,200)}Hello",
    };
    expect(calculateStatus(item1c, configWithSR)).toBe("suspected");

    // Style is DefaultSR and has two separate single-slash tags -> should be normal
    const item1d: Omit<SubtitleItem, "status" | "manualDecision"> = {
      id: "1d",
      index: 1,
      startTime: "00:00:00.000",
      endTime: "00:00:02.000",
      style: "DefaultSR",
      actor: "Narrator",
      effect: "",
      content: "{\\an8}Text{\\pos(100,200)}",
    };
    expect(calculateStatus(item1d, configWithSR)).toBe("normal");

    // Style contains "default" case-insensitively -> should be normal
    const item1e: Omit<SubtitleItem, "status" | "manualDecision"> = {
      id: "1e",
      index: 1,
      startTime: "00:00:00.000",
      endTime: "00:00:02.000",
      style: "my_default_style",
      actor: "Narrator",
      effect: "",
      content: "{\\an8}Hello",
    };
    expect(calculateStatus(item1e, configWithSR)).toBe("normal");

    // Style is NOT DefaultSR and has tag -> should be confirmed_sign (Red)
    const item2: Omit<SubtitleItem, "status" | "manualDecision"> = {
      id: "2",
      index: 2,
      startTime: "00:00:00.000",
      endTime: "00:00:02.000",
      style: "Alternative",
      actor: "Narrator",
      effect: "",
      content: "{\\an8}Hello",
    };
    expect(calculateStatus(item2, configWithSR)).toBe("confirmed_sign");

    // Style is NOT DefaultSR and NO tag -> should be confirmed_sign
    const item3: Omit<SubtitleItem, "status" | "manualDecision"> = {
      id: "3",
      index: 3,
      startTime: "00:00:00.000",
      endTime: "00:00:02.000",
      style: "Alternative",
      actor: "Narrator",
      effect: "",
      content: "Hello",
    };
    expect(calculateStatus(item3, configWithSR)).toBe("confirmed_sign");

    // If SovetRomantica is disabled, those items should be normal
    expect(calculateStatus(item2, { ...configWithSR, sovetRomantica: false })).toBe("normal");
    expect(calculateStatus(item3, { ...configWithSR, sovetRomantica: false })).toBe("normal");
  });

  test("should classify as confirmed_sign if Effect starts with [Comment]", () => {
    const itemComment: Omit<SubtitleItem, "status" | "manualDecision"> = {
      id: "c1",
      index: 1,
      startTime: "00:00:00.000",
      endTime: "00:00:02.000",
      style: "Default",
      actor: "Narrator",
      effect: "[Comment]",
      content: "Notes for translator",
    };
    expect(calculateStatus(itemComment, defaultConfig)).toBe("confirmed_sign");

    const itemCommentWithSuffix: Omit<SubtitleItem, "status" | "manualDecision"> = {
      id: "c2",
      index: 2,
      startTime: "00:00:00.000",
      endTime: "00:00:02.000",
      style: "Default",
      actor: "Narrator",
      effect: "[Comment] Banner",
      content: "Sign note",
    };
    expect(calculateStatus(itemCommentWithSuffix, defaultConfig)).toBe("confirmed_sign");

    const itemEmptyEffect: Omit<SubtitleItem, "status" | "manualDecision"> = {
      id: "c3",
      index: 3,
      startTime: "00:00:00.000",
      endTime: "00:00:02.000",
      style: "Default",
      actor: "Narrator",
      effect: "",
      content: "Regular dialogue",
    };
    expect(calculateStatus(itemEmptyEffect, defaultConfig)).toBe("normal");
  });

  test("getValidationReasons returns correct reasons including reasonComment", () => {
    const item: Omit<SubtitleItem, "status" | "manualDecision"> = {
      id: "r1",
      index: 1,
      startTime: "00:00:00.000",
      endTime: "00:00:02.000",
      style: "Default",
      actor: "Narrator",
      effect: "[Comment] Note",
      content: "HELLO WORLD",
    };

    const reasons = getValidationReasons(item, defaultConfig);
    expect(reasons).toContain("Строка является комментарием (Comment)");
    expect(reasons).toContain("Только заглавные буквы");

    const reasonsEn = getValidationReasons(item, defaultConfig, {
      reasonComment: "Line is a comment (Comment)",
      reasonUppercase: "UPPERCASE only",
    });
    expect(reasonsEn).toContain("Line is a comment (Comment)");
    expect(reasonsEn).toContain("UPPERCASE only");
  });
});

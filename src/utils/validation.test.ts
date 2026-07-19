import { SubtitleItem } from "../types";
import {
  calculateStatus,
  hasCurlyTags,
  hasSignKeyword,
  isUppercase,
  stripCurlyTags,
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

  test("hasCurlyTags detects curly brace tags", () => {
    expect(hasCurlyTags("{\\an8}Hello")).toBe(true);
    expect(hasCurlyTags("Hello {tag} world")).toBe(true);
    expect(hasCurlyTags("Hello world")).toBe(false);
  });

  test("stripCurlyTags removes curly brace tags", () => {
    expect(stripCurlyTags("{\\an8}Hello")).toBe("Hello");
    expect(stripCurlyTags("{\\an8}Hello {\\b1}World")).toBe("Hello World");
    expect(stripCurlyTags("No tags here")).toBe("No tags here");
  });
});

describe("Status Calculation Engine", () => {
  const defaultConfig = {
    uppercaseOnly: true,
    containsTags: true,
    sovetRomantica: false,
  };

  test("should classify as confirmed_sign if Style or Actor contains sign keywords", () => {
    const item: Omit<SubtitleItem, "status"> = {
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

    const item2: Omit<SubtitleItem, "status"> = {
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
    const item2b: Omit<SubtitleItem, "status"> = {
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
    const item: Omit<SubtitleItem, "status"> = {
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
    const item: Omit<SubtitleItem, "status"> = {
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

    // If disabled, should be normal
    expect(calculateStatus(item, { ...defaultConfig, containsTags: false })).toBe("normal");
  });

  test("should classify as normal if no rules are violated", () => {
    const item: Omit<SubtitleItem, "status"> = {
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
    const item1: Omit<SubtitleItem, "status"> = {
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
    const item1b: Omit<SubtitleItem, "status"> = {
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
    const item1c: Omit<SubtitleItem, "status"> = {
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
    const item1d: Omit<SubtitleItem, "status"> = {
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
    const item1e: Omit<SubtitleItem, "status"> = {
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
    const item2: Omit<SubtitleItem, "status"> = {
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
    const item3: Omit<SubtitleItem, "status"> = {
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
});

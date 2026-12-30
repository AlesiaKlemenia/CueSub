import { type SubtitleItem } from "../types";
import {
  calculateStatus,
  evaluateRules,
  getValidationReasons,
  hasSignKeyword,
  hasTags,
  isUppercase,
  matchRules,
  stripTags,
} from "./validation";

type RuleCheckItem = Omit<SubtitleItem, "status" | "manualDecision">;

const createItem = (overrides: Partial<RuleCheckItem> = {}): RuleCheckItem => ({
  id: "1",
  index: 1,
  startTime: "00:00:00.000",
  endTime: "00:00:02.000",
  style: "Default",
  actor: "Narrator",
  effect: "",
  content: "Hello",
  ...overrides,
});

describe("Validation Utility Functions", () => {
  test("hasSignKeyword detects sign keywords case-insensitively", () => {
    expect(hasSignKeyword("Signs")).toBe(true);
    expect(hasSignKeyword("надпись_1")).toBe(true);
    expect(hasSignKeyword("TEXT")).toBe(true);
    expect(hasSignKeyword("Dialogue")).toBe(false);
    expect(hasSignKeyword("")).toBe(false);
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
  test("should classify as confirmed_sign if Style, Actor or Effect contains sign keywords", () => {
    expect(calculateStatus(createItem({ style: "Default_Sign" }))).toBe("confirmed_sign");
    expect(calculateStatus(createItem({ actor: "текст" }))).toBe("confirmed_sign");
    expect(calculateStatus(createItem({ effect: "sign_fade" }))).toBe("confirmed_sign");
  });

  test("should classify as suspected if uppercase is detected", () => {
    expect(calculateStatus(createItem({ content: "HELLO WORLD" }))).toBe("suspected");
    expect(calculateStatus(createItem({ content: "ПРИВЕТ" }))).toBe("suspected");
  });

  test("should classify as suspected if tags are detected", () => {
    expect(calculateStatus(createItem({ content: "{\\an8}Hello" }))).toBe("suspected");
    expect(calculateStatus(createItem({ content: "<i>Hello</i>" }))).toBe("suspected");
  });

  test("should classify as normal if no rules are violated", () => {
    expect(calculateStatus(createItem({ content: "Hello World" }))).toBe("normal");
  });

  test("should classify as confirmed_sign if Effect starts with [Comment]", () => {
    expect(calculateStatus(createItem({ effect: "[Comment]" }))).toBe("confirmed_sign");
    expect(calculateStatus(createItem({ effect: "[Comment] Banner" }))).toBe("confirmed_sign");
    expect(calculateStatus(createItem({ effect: "", content: "Regular dialogue" }))).toBe("normal");
  });

  test("prioritizes confirmed_sign over suspected rules", () => {
    const item = createItem({
      effect: "[Comment] Note",
      content: "HELLO WORLD {\\N}",
    });

    expect(evaluateRules(item)).toEqual({
      status: "confirmed_sign",
      matchedRuleIds: ["commentEffect", "uppercaseOnly", "containsTags"],
    });
    expect(calculateStatus(item)).toBe("confirmed_sign");
  });

  test("deduplicates matched rule IDs across fields", () => {
    const item = createItem({ style: "Signs", actor: "signature" });

    expect(evaluateRules(item)).toEqual({
      status: "confirmed_sign",
      matchedRuleIds: ["signKeyword"],
    });
  });

  test("returns normal and an empty rule list when nothing matches", () => {
    expect(evaluateRules(createItem())).toEqual({
      status: "normal",
      matchedRuleIds: [],
    });
  });

  test("matchRules collects field and term details for each matched field", () => {
    const item = createItem({ style: "Signs", actor: "Narrator", effect: "sign_fade" });

    expect(matchRules(item)).toEqual([
      { ruleId: "signKeyword", severity: "confirmed_sign", field: "style", term: "signs" },
      { ruleId: "signKeyword", severity: "confirmed_sign", field: "effect", term: "sign" },
    ]);
  });
});

describe("getValidationReasons", () => {
  test("returns concrete field and term reasons for keyword matches", () => {
    const item = createItem({ style: "Default_Sign", actor: "Narrator" });

    expect(getValidationReasons(item)).toEqual(["Поле «Стиль» содержит «sign»"]);
  });

  test("picks the longest matching keyword per field", () => {
    const item = createItem({ style: "Signs", actor: "надписи" });

    expect(getValidationReasons(item)).toEqual([
      "Поле «Стиль» содержит «signs»",
      "Поле «Актёр» содержит «надписи»",
    ]);
  });

  test("returns reasons for every matched rule including comment and uppercase", () => {
    const item = createItem({ effect: "[Comment] Note", content: "HELLO WORLD" });

    expect(getValidationReasons(item)).toEqual([
      "Строка является комментарием (Comment)",
      "Только заглавные буквы",
    ]);
  });

  test("returns tags reason", () => {
    expect(getValidationReasons(createItem({ content: "<i>Hello</i>" }))).toEqual([
      "Текст содержит теги",
    ]);
  });

  test("localizes field names and reason templates via t", () => {
    const item = createItem({ style: "Default_Sign", effect: "[Comment]", content: "HELLO" });

    expect(
      getValidationReasons(item, {
        style: "Style",
        actor: "Actor",
        effect: "Effect",
        reasonFieldContainsTerm: 'Field "{field}" contains "{term}"',
        reasonComment: "Line is a comment (Comment)",
        reasonUppercase: "UPPERCASE only",
      })
    ).toEqual(['Field "Style" contains "sign"', "Line is a comment (Comment)", "UPPERCASE only"]);
  });
});

import { translations } from "@utils/i18n";

import { type SubtitleItem } from "../types";
import {
  calculateStatus,
  evaluateRules,
  getValidationReasons,
  hasSignKeyword,
  hasTags,
  isUppercase,
  matchRules,
  type RuleField,
  stripTags,
} from "./validation";

type RuleCheckItem = Omit<SubtitleItem, "status" | "manualDecision">;

const FIELDS: readonly RuleField[] = ["style", "actor", "effect"];

const SIGN_KEYWORDS = [
  "sign",
  "signs",
  "надпись",
  "надписи",
  "caption",
  "название",
  "кредитсы",
  "credits",
  "опенинг",
  "эндинг",
  "opening",
  "ending",
  "ani-reklama",
  "carta",
  "зачистка",
] as const;

const SIGN_NAMES = [
  "Carver",
  "Muraki-san",
  "Inhesion",
  "Ryuji",
  "Amarillis",
  "mystlab.ru",
  "Weiss",
  "matahata",
  "Lulu",
  "Minamikaze",
  "YoruSub",
  "Akita",
  "Nogard Dark",
  "SYMRAK",
  "Бульбазавр",
  "Bazaar Zetsubou",
  "SovetRomantica",
  "Glen or Glenda",
  "AniLiberty",
  "t.me",
  "boosty.to",
  "satanika",
  "Niki",
] as const;

const CREDIT_KEYWORDS = [
  "перевод",
  "переведено",
  "сверка с японским",
  "корректура",
  "редакция",
  "оформление",
  "контроль качества",
  "субтитры",
] as const;

const OP_ED_POSITIVE = [
  "OP",
  "op",
  "OP1",
  "ED2",
  "OP_sub",
  "ED_sub",
  "OP-1",
  "ED-2",
  "OP.1",
  "ED.2",
  "Scene-ED",
  "op kara",
  "ed kara",
  "OP, ED",
  "Text_OP",
  "2ED",
  "2ED2",
  "Ed",
] as const;

const OP_ED_NEGATIVE = [
  "Open",
  "Red",
  "Default",
  "Edited",
  "Edvard",
  "Ophelia",
  "Hope",
  "EDITION",
  "Red1",
  "2Open",
  "OpEn",
] as const;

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

const fieldItem = (field: RuleField, value: string): RuleCheckItem => ({
  ...createItem(),
  [field]: value,
});

const capitalize = (value: string): string => value.charAt(0).toUpperCase() + value.slice(1);

describe("Validation Utility Functions", () => {
  test("hasSignKeyword detects field sign rules case-insensitively", () => {
    expect(hasSignKeyword("Signs")).toBe(true);
    expect(hasSignKeyword("надпись_1")).toBe(true);
    expect(hasSignKeyword("Title Card")).toBe(true);
    expect(hasSignKeyword("OP1")).toBe(true);
    expect(hasSignKeyword("TEXT")).toBe(false);
    expect(hasSignKeyword("текст")).toBe(false);
    expect(hasSignKeyword("Subtitle")).toBe(false);
    expect(hasSignKeyword("Open")).toBe(false);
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

describe("Field sign keywords (rule 1)", () => {
  describe.each(SIGN_KEYWORDS)("keyword %s", (term) => {
    test.each(FIELDS)("matches in %s case-insensitively and as a substring", (field) => {
      const variants = [term, term.toUpperCase(), capitalize(term), `Scene_${term}_1`];

      for (const value of variants) {
        const item = fieldItem(field, value);
        expect(calculateStatus(item)).toBe("confirmed_sign");
        expect(matchRules(item)).toContainEqual({
          ruleId: "signKeyword",
          severity: "confirmed_sign",
          field,
          term,
        });
      }
    });

    test.each(FIELDS)("does not match unrelated dialogue in %s", (field) => {
      expect(calculateStatus(fieldItem(field, "Dialogue"))).toBe("normal");
    });
  });

  test.each(FIELDS)("Ani-reklama and CartA match as substrings in %s", (field) => {
    for (const [value, term] of [
      ["Ani-reklama", "ani-reklama"],
      ["CartA", "carta"],
    ] as const) {
      const item = fieldItem(field, value);
      expect(calculateStatus(item)).toBe("confirmed_sign");
      expect(matchRules(item)).toContainEqual({
        ruleId: "signKeyword",
        severity: "confirmed_sign",
        field,
        term,
      });
    }
  });

  test.each(FIELDS)("Opening and Ending match in %s", (field) => {
    for (const value of ["Opening", "Ending", "opening_credits", "ending theme"]) {
      expect(calculateStatus(fieldItem(field, value))).toBe("confirmed_sign");
    }
  });

  test.each(FIELDS)("Credits and credits match in %s", (field) => {
    for (const value of ["Credits", "credits", "КРЕДИТСЫ"]) {
      expect(calculateStatus(fieldItem(field, value))).toBe("confirmed_sign");
    }
  });

  test.each(FIELDS)("text and текст are no longer sign keywords in %s", (field) => {
    for (const value of ["text", "TEXT", "текст", "Текст", "Text_Style"]) {
      expect(evaluateRules(fieldItem(field, value))).toEqual({
        status: "normal",
        matchedRuleIds: [],
      });
    }
  });

  test("text and текст in content do not trigger sign rules", () => {
    expect(evaluateRules(createItem({ content: "text" }))).toEqual({
      status: "normal",
      matchedRuleIds: [],
    });
    expect(evaluateRules(createItem({ content: "текст" }))).toEqual({
      status: "normal",
      matchedRuleIds: [],
    });
    expect(evaluateRules(createItem({ content: "ТЕКСТ" }))).toEqual({
      status: "suspected",
      matchedRuleIds: ["uppercaseOnly"],
    });
  });
});

describe("title rule (rule 1a)", () => {
  test.each(FIELDS)("matches title only at the start of a word in %s", (field) => {
    for (const value of ["Title", "title_card", "Subtitle Title", "TitleCard", "2title"]) {
      const item = fieldItem(field, value);
      expect(evaluateRules(item)).toEqual({
        status: "confirmed_sign",
        matchedRuleIds: ["titleKeyword"],
      });
    }
  });

  test.each(FIELDS)("does not match title inside another word in %s", (field) => {
    for (const value of ["Subtitle", "Subtitles", "MyTitle", "SubTitle", "Dialogue"]) {
      expect(evaluateRules(fieldItem(field, value))).toEqual({
        status: "normal",
        matchedRuleIds: [],
      });
    }
  });
});

describe("OP/ED token rule (rule 2)", () => {
  test.each(FIELDS)("matches OP/ED tokens with digits and separators in %s", (field) => {
    for (const value of OP_ED_POSITIVE) {
      const item = fieldItem(field, value);
      expect(calculateStatus(item)).toBe("confirmed_sign");
      expect(evaluateRules(item).matchedRuleIds).toContain("opEdToken");
    }
  });

  test.each(FIELDS)("does not match lookalike words in %s", (field) => {
    for (const value of OP_ED_NEGATIVE) {
      const item = fieldItem(field, value);
      expect(evaluateRules(item).matchedRuleIds).not.toContain("opEdToken");
      expect(calculateStatus(item)).toBe("normal");
    }
  });

  test("Credits is matched by the keyword rule, not by OP/ED", () => {
    expect(evaluateRules(createItem({ style: "Credits" }))).toEqual({
      status: "confirmed_sign",
      matchedRuleIds: ["signKeyword"],
    });
  });

  test("collects each OP/ED token in a field once", () => {
    expect(matchRules(createItem({ style: "OP, ED, op" }))).toEqual([
      { ruleId: "opEdToken", severity: "confirmed_sign", field: "style", term: "OP" },
      { ruleId: "opEdToken", severity: "confirmed_sign", field: "style", term: "ED" },
    ]);
  });
});

describe("Content rules", () => {
  const EMPTY_CONTENTS = [
    "",
    "   ",
    "\t\n",
    "{\\an8}",
    "<i></i>",
    "\\N",
    "\\n",
    "{\\pos(10,20)\\t(0,500,\\fad(0,0))}\\N",
    "<i>{\\b1}</i> \\N \\n",
  ];

  test.each(EMPTY_CONTENTS)("classifies empty content %p as confirmed_sign", (content) => {
    const item = createItem({ content });
    expect(evaluateRules(item).matchedRuleIds).toContain("emptyText");
    expect(calculateStatus(item)).toBe("confirmed_sign");
    expect(getValidationReasons(item)).toContain("Пустой текст");
  });

  test("does not flag content with visible text as empty", () => {
    for (const content of ["{\\an8}Hello", "<i>Hi</i>", "\\NHello"]) {
      expect(evaluateRules(createItem({ content })).matchedRuleIds).not.toContain("emptyText");
    }
  });

  describe.each(SIGN_NAMES)("fansub name %s", (name) => {
    test("matches in content regardless of case and tags", () => {
      for (const content of [name, name.toLowerCase(), name.toUpperCase(), `{\\an8}${name}`]) {
        const item = createItem({ content });
        expect(calculateStatus(item)).toBe("confirmed_sign");
        expect(evaluateRules(item).matchedRuleIds).toContain("signName");
        expect(getValidationReasons(item)).toContain(`Текст содержит «${name}»`);
      }
    });
  });

  test("does not flag unrelated dialogue as a name or credit", () => {
    expect(evaluateRules(createItem({ content: "Hello world" }))).toEqual({
      status: "normal",
      matchedRuleIds: [],
    });
  });

  test("does not duplicate already listed names Weiss and YoruSub", () => {
    const matches = matchRules(createItem({ content: "Weiss YoruSub" }));
    expect(matches.filter((match) => match.ruleId === "signName")).toEqual([
      { ruleId: "signName", severity: "confirmed_sign", term: "Weiss" },
      { ruleId: "signName", severity: "confirmed_sign", term: "YoruSub" },
    ]);
  });

  test("does not match the replaced keyword satanica", () => {
    expect(evaluateRules(createItem({ content: "satanica" }))).toEqual({
      status: "normal",
      matchedRuleIds: [],
    });
  });

  describe("numeric leading tag rule", () => {
    test.each([
      ["{=0}Hello", "{=0}"],
      ["{=12}Hello", "{=12}"],
      ["{=123456}Text", "{=123456}"],
      ["  {=0}Hello", "{=0}"],
    ])("classifies content starting with %s as confirmed_sign", (content, tag) => {
      const item = createItem({ content });
      expect(evaluateRules(item).matchedRuleIds).toContain("startsNumericTag");
      expect(calculateStatus(item)).toBe("confirmed_sign");
      expect(matchRules(item)).toContainEqual({
        ruleId: "startsNumericTag",
        severity: "confirmed_sign",
        term: tag,
      });
      expect(getValidationReasons(item)).toContain(`Текст начинается с тега «${tag}»`);
    });

    test.each([
      "Hello {=0}",
      "{\\an8}{=0}Hello",
      "{=}Hello",
      "{=a}Hello",
      "{=1.5}Hello",
      "{=-1}Hello",
      "{=12 Hello",
    ])("does not match numeric tag in %p unless it starts the content", (content) => {
      expect(evaluateRules(createItem({ content })).matchedRuleIds).not.toContain(
        "startsNumericTag"
      );
    });
  });

  test("matches names in tagged content", () => {
    const item = createItem({ content: "{\\an8}mystlab.ru" });
    expect(evaluateRules(item)).toEqual({
      status: "confirmed_sign",
      matchedRuleIds: ["signName", "containsTags"],
    });
    expect(getValidationReasons(item)).toEqual([
      "Текст содержит «mystlab.ru»",
      "Текст содержит теги",
    ]);
  });

  test("matches names and credit words in a tagged credit line", () => {
    const item = createItem({
      content: "{\\fad(0,0)}Перевод: Weiss\\N Редактор: matahata",
    });

    expect(evaluateRules(item)).toEqual({
      status: "confirmed_sign",
      matchedRuleIds: ["signName", "creditKeyword", "containsTags"],
    });
    expect(getValidationReasons(item)).toEqual([
      "Текст содержит «Weiss»",
      "Текст содержит «matahata»",
      "Текст содержит «перевод»",
      "Текст содержит теги",
    ]);
  });

  describe.each(CREDIT_KEYWORDS)("credit keyword %s", (word) => {
    test("matches in content as suspected regardless of case and tags", () => {
      for (const content of [word, `{\\i1}${word}{\\i0}`, word.toUpperCase()]) {
        const item = createItem({ content });
        expect(calculateStatus(item)).toBe("suspected");
        expect(evaluateRules(item).matchedRuleIds).toContain("creditKeyword");
        expect(getValidationReasons(item)).toContain(`Текст содержит «${word}»`);
      }
    });
  });

  test("uppercase content is suspected", () => {
    expect(evaluateRules(createItem({ content: "HELLO WORLD" }))).toEqual({
      status: "suspected",
      matchedRuleIds: ["uppercaseOnly"],
    });
    expect(evaluateRules(createItem({ content: "ПРИВЕТ" }))).toEqual({
      status: "suspected",
      matchedRuleIds: ["uppercaseOnly"],
    });
  });

  test("tagged content is suspected when no confirmed sign rule matches", () => {
    expect(evaluateRules(createItem({ content: "{\\an8}Hello" }))).toEqual({
      status: "suspected",
      matchedRuleIds: ["containsTags"],
    });
    expect(evaluateRules(createItem({ content: "<i>Hello</i>" }))).toEqual({
      status: "suspected",
      matchedRuleIds: ["containsTags"],
    });
  });
});

describe("Status Calculation Engine", () => {
  test("classifies [Comment] effect as confirmed_sign", () => {
    expect(calculateStatus(createItem({ effect: "[Comment]" }))).toBe("confirmed_sign");
    expect(calculateStatus(createItem({ effect: "[Comment] Banner" }))).toBe("confirmed_sign");
    expect(calculateStatus(createItem({ effect: "  [Comment] Banner" }))).toBe("confirmed_sign");
    expect(calculateStatus(createItem({ effect: "[Commentary]" }))).toBe("normal");
  });

  test("classifies effect with exact value fx as confirmed_sign", () => {
    for (const effect of ["fx", "FX", " fx "]) {
      const item = createItem({ effect });
      expect(calculateStatus(item)).toBe("confirmed_sign");
      expect(evaluateRules(item).matchedRuleIds).toContain("fxEffect");
      expect(matchRules(item)).toContainEqual({
        ruleId: "fxEffect",
        severity: "confirmed_sign",
        field: "effect",
        term: "fx",
      });
    }

    for (const effect of ["sfx", "fx_1", "Default_fx", "prefix", "effect fx", ""]) {
      expect(evaluateRules(createItem({ effect })).matchedRuleIds).not.toContain("fxEffect");
    }
  });

  test("prioritizes confirmed_sign over suspected rules", () => {
    const item = createItem({
      style: "OP",
      content: "HELLO {\\N}",
    });

    expect(evaluateRules(item)).toEqual({
      status: "confirmed_sign",
      matchedRuleIds: ["opEdToken", "uppercaseOnly", "containsTags"],
    });
    expect(calculateStatus(item)).toBe("confirmed_sign");
  });

  test("prioritizes sign names over credit words and tags", () => {
    const item = createItem({
      content: "{\\i1}перевод: Weiss{\\i0}",
    });

    expect(evaluateRules(item)).toEqual({
      status: "confirmed_sign",
      matchedRuleIds: ["signName", "creditKeyword", "containsTags"],
    });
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

  test("matchRules collects field and term details for keyword, title and OP/ED matches", () => {
    const item = createItem({ style: "Signs", actor: "TitleCard", effect: "OP_sub" });

    expect(matchRules(item)).toEqual([
      { ruleId: "signKeyword", severity: "confirmed_sign", field: "style", term: "signs" },
      { ruleId: "titleKeyword", severity: "confirmed_sign", field: "actor", term: "title" },
      { ruleId: "opEdToken", severity: "confirmed_sign", field: "effect", term: "OP" },
    ]);
  });
});

describe("getValidationReasons", () => {
  test("returns concrete field and term reasons for keyword matches", () => {
    expect(getValidationReasons(createItem({ style: "Default_Sign" }))).toEqual([
      "Поле «Стиль» содержит «sign»",
    ]);
  });

  test("returns a token reason for OP/ED field matches", () => {
    expect(getValidationReasons(createItem({ effect: "OP_sub" }))).toEqual([
      "Поле «Эффект» содержит «OP» (отдельный токен)",
    ]);
  });

  test("returns a field reason for title matches", () => {
    expect(getValidationReasons(createItem({ actor: "TitleCard" }))).toEqual([
      "Поле «Актёр» содержит «title»",
    ]);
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

  test("returns empty text and tags reasons", () => {
    expect(getValidationReasons(createItem({ content: "{\\an8}" }))).toEqual([
      "Пустой текст",
      "Текст содержит теги",
    ]);
  });

  test("returns tags reason", () => {
    expect(getValidationReasons(createItem({ content: "<i>Hello</i>" }))).toEqual([
      "Текст содержит теги",
    ]);
  });

  test("returns reasons for fx effect and leading numeric tag", () => {
    expect(getValidationReasons(createItem({ effect: "fx" }))).toEqual([
      "Поле «Эффект» имеет значение «fx»",
    ]);
    expect(getValidationReasons(createItem({ content: "{=12}Hello" }))).toEqual([
      "Текст начинается с тега «{=12}»",
      "Текст содержит теги",
    ]);
  });

  test("localizes fx effect and numeric tag reasons", () => {
    const item = createItem({ effect: "fx", content: "{=7}Hello" });

    expect(getValidationReasons(item, translations.en)).toEqual([
      'Field "Effect" is "fx"',
      'Text starts with tag "{=7}"',
      "Text contains tags",
    ]);
    expect(getValidationReasons(item, translations.ru)).toEqual([
      "Поле «Эффект» имеет значение «fx»",
      "Текст начинается с тега «{=7}»",
      "Текст содержит теги",
    ]);
  });

  test("returns credit keyword reason", () => {
    expect(getValidationReasons(createItem({ content: "{\\i1}перевод{\\i0}" }))).toEqual([
      "Текст содержит «перевод»",
      "Текст содержит теги",
    ]);
  });

  test("localizes field names and reason templates via t", () => {
    const item = createItem({ style: "OP", content: "{\\an8}Weiss" });

    expect(
      getValidationReasons(item, {
        style: "Style",
        actor: "Actor",
        effect: "Effect",
        reasonFieldContainsToken: 'Field "{field}" contains "{term}" (separate token)',
        reasonTextContainsTerm: 'Text contains "{term}"',
        reasonTags: "Text contains tags",
      })
    ).toEqual([
      'Field "Style" contains "OP" (separate token)',
      'Text contains "Weiss"',
      "Text contains tags",
    ]);
  });

  test("uses complete locale translations for reasons", () => {
    const item = createItem({
      style: "TitleCard",
      content: "{\\i1}перевод{\\i0}",
    });

    expect(getValidationReasons(item, translations.en)).toEqual([
      'Field "Style" contains "title"',
      'Text contains "перевод"',
      "Text contains tags",
    ]);
    expect(getValidationReasons(item, translations.ru)).toEqual([
      "Поле «Стиль» содержит «title»",
      "Текст содержит «перевод»",
      "Текст содержит теги",
    ]);
  });
});

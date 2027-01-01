import { type RuleStatus, type SubtitleItem } from "@types";
import { type TranslationSchema } from "@utils/i18n";

/** Item fields required to evaluate validation rules. */
type RuleCheckItem = Omit<SubtitleItem, "status" | "manualDecision">;

/** Subtitle fields scanned by field-based rules. */
export type RuleField = "style" | "actor" | "effect";

/** Built-in validation rule identifiers. */
export type RuleId =
  | "signKeyword"
  | "titleKeyword"
  | "opEdToken"
  | "commentEffect"
  | "fxEffect"
  | "emptyText"
  | "startsNumericTag"
  | "signName"
  | "creditKeyword"
  | "uppercaseOnly"
  | "containsTags";

type RuleSeverity = Exclude<RuleStatus, "normal">;

export interface RuleMatch {
  ruleId: RuleId;
  severity: RuleSeverity;
  field?: RuleField;
  term?: string;
}

export interface RuleEvaluation {
  status: RuleStatus;
  matchedRuleIds: RuleId[];
}

const RULE_FIELDS: readonly RuleField[] = ["style", "actor", "effect"];

// Rule 1: sign keywords checked as substrings in style/actor/effect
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

// Rule 1a: title only when it starts a word, so "Subtitle"/"MyTitle" do not match
const TITLE_KEYWORD_PATTERN = /(?<![A-Za-zА-Яа-яёЁ])title/i;

// Rule 2: OP/ED as a standalone token; digits/separators around it are allowed
const OP_ED_PATTERN = /(?<![A-Za-zА-Яа-яёЁ])(?:OP|ED)(?=\d|[^A-Za-zА-Яа-яёЁ]|$)/gi;

// Rule 5: fansub names in dialogue text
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

// Rule 6: credit and other suspected words in dialogue text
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

const CONTENT_LINE_BREAK_PATTERN = /\\[Nn]/g;

// Rule 3a: effect value exactly "fx" (case-insensitive, surrounding spaces ignored)
const FX_EFFECT_VALUE = "fx";

// Rule 4a: content starts with a numeric tag such as {=0} or {=123}
const NUMERIC_TAG_PREFIX_PATTERN = /^\{=\d+\}/;

const FIELD_FALLBACKS: Record<RuleField, string> = {
  style: "Стиль",
  actor: "Актёр",
  effect: "Эффект",
};

/**
 * Returns the longest sign keyword contained in the string (case-insensitive),
 * or null when none is found.
 */
function findSignKeyword(str: string): string | null {
  if (!str) return null;
  const normalized = str.toLowerCase();
  let matched: string | null = null;
  for (const keyword of SIGN_KEYWORDS) {
    if (normalized.includes(keyword) && (matched === null || keyword.length > matched.length)) {
      matched = keyword;
    }
  }
  return matched;
}

function findTitleKeyword(str: string): string | null {
  if (!str) return null;
  return TITLE_KEYWORD_PATTERN.test(str) ? "title" : null;
}

function findOpEdTokens(str: string): string[] {
  if (!str) return [];
  const tokens: string[] = [];
  const seen = new Set<string>();
  for (const match of str.matchAll(OP_ED_PATTERN)) {
    const token = match[0].toUpperCase();
    if (!seen.has(token)) {
      seen.add(token);
      tokens.push(token);
    }
  }
  return tokens;
}

function findContentTerms(str: string, terms: readonly string[]): string[] {
  if (!str) return [];
  const normalized = str.toLowerCase();
  return terms.filter((term) => normalized.includes(term.toLowerCase()));
}

/**
 * Checks if a field value matches any field-based sign rule
 * (sign keyword, title boundary or OP/ED token).
 */
export function hasSignKeyword(str: string): boolean {
  return (
    findSignKeyword(str) !== null ||
    findTitleKeyword(str) !== null ||
    findOpEdTokens(str).length > 0
  );
}

/**
 * Checks if the content is entirely in UPPERCASE (and has at least one letter)
 */
export function isUppercase(str: string): boolean {
  if (!str) return false;
  // Check if it contains at least one English or Russian letter
  const hasLetters = /[a-zA-Zа-яА-ЯёЁ]/.test(str);
  if (!hasLetters) return false;

  // Check if it has no lowercase letters
  const hasLowercase = /[a-zа-яё]/.test(str);
  return !hasLowercase;
}

/**
 * Checks if the content contains formatting tags (curly braces e.g. {...} or HTML-like tags)
 */
export function hasTags(str: string): boolean {
  if (!str) return false;
  return /\{.*?\}/.test(str) || /<\/?[a-zA-Z][^>]*>/.test(str);
}

/**
 * Strips formatting tags (curly brace tags and HTML-like tags) from the subtitle content.
 * e.g., "{\an8}<i>Hello</i>" -> "Hello"
 */
export function stripTags(content: string): string {
  try {
    return content
      .replace(/\{.*?\}/g, "")
      .replace(/<\/?[a-zA-Z][^>]*>/g, "")
      .trim();
  } catch (error) {
    console.error("Error stripping tags:", error);
    return content;
  }
}

function getContentForTextRules(content: string): string {
  return stripTags(content).replace(CONTENT_LINE_BREAK_PATTERN, "").trim();
}

/**
 * Runs all built-in rules once and collects every match with its details.
 */
export function matchRules(item: RuleCheckItem): RuleMatch[] {
  const matches: RuleMatch[] = [];
  try {
    for (const field of RULE_FIELDS) {
      const value = item[field];

      const keyword = findSignKeyword(value);
      if (keyword !== null) {
        matches.push({ ruleId: "signKeyword", severity: "confirmed_sign", field, term: keyword });
      }

      const title = findTitleKeyword(value);
      if (title !== null) {
        matches.push({ ruleId: "titleKeyword", severity: "confirmed_sign", field, term: title });
      }

      for (const token of findOpEdTokens(value)) {
        matches.push({ ruleId: "opEdToken", severity: "confirmed_sign", field, term: token });
      }
    }

    // Rule 3: lines with [Comment] effect are always signs
    if (item.effect && item.effect.trim().startsWith("[Comment]")) {
      matches.push({ ruleId: "commentEffect", severity: "confirmed_sign", field: "effect" });
    }

    // Rule 3a: effect value exactly "fx" is a sign
    if (item.effect.trim().toLowerCase() === FX_EFFECT_VALUE) {
      matches.push({
        ruleId: "fxEffect",
        severity: "confirmed_sign",
        field: "effect",
        term: FX_EFFECT_VALUE,
      });
    }

    const plainContent = getContentForTextRules(item.content);

    // Rule 4: empty text after stripping formatting and line breaks
    if (plainContent.length === 0) {
      matches.push({ ruleId: "emptyText", severity: "confirmed_sign" });
    }

    // Rule 4a: leading numeric tag in raw content, e.g. {=0} or {=12}
    const numericTagMatch = item.content.trimStart().match(NUMERIC_TAG_PREFIX_PATTERN);
    if (numericTagMatch !== null) {
      matches.push({
        ruleId: "startsNumericTag",
        severity: "confirmed_sign",
        term: numericTagMatch[0],
      });
    }

    // Rule 5: fansub names in content
    for (const term of findContentTerms(plainContent, SIGN_NAMES)) {
      matches.push({ ruleId: "signName", severity: "confirmed_sign", term });
    }

    // Rule 6: credit words in content
    for (const term of findContentTerms(plainContent, CREDIT_KEYWORDS)) {
      matches.push({ ruleId: "creditKeyword", severity: "suspected", term });
    }

    // Rule 7: uppercase-only content
    if (isUppercase(item.content)) {
      matches.push({ ruleId: "uppercaseOnly", severity: "suspected" });
    }

    // Rule 8: formatting tags in content
    if (hasTags(item.content)) {
      matches.push({ ruleId: "containsTags", severity: "suspected" });
    }
  } catch (error) {
    console.error("Error matching validation rules:", error);
  }
  return matches;
}

/**
 * Evaluates all built-in rules and returns the rule-based status
 * (`confirmed_sign` > `suspected` > `normal`) plus matched rule IDs.
 * This does NOT account for user overrides which are handled at the state layer.
 */
export function evaluateRules(item: RuleCheckItem): RuleEvaluation {
  const matches = matchRules(item);
  let status: RuleStatus = "normal";
  const matchedRuleIds: RuleId[] = [];
  const seenRuleIds = new Set<RuleId>();

  for (const match of matches) {
    if (match.severity === "confirmed_sign") {
      status = "confirmed_sign";
    } else if (status === "normal") {
      status = "suspected";
    }
    if (!seenRuleIds.has(match.ruleId)) {
      seenRuleIds.add(match.ruleId);
      matchedRuleIds.push(match.ruleId);
    }
  }

  return { status, matchedRuleIds };
}

/**
 * Validates a subtitle item and returns its rule-based status.
 * This does NOT account for user overrides which are handled at the state layer.
 */
export function calculateStatus(item: RuleCheckItem): RuleStatus {
  return evaluateRules(item).status;
}

function formatReason(template: string, values: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (placeholder: string, key: string) => {
    return values[key] ?? placeholder;
  });
}

/**
 * Returns concrete human-readable reasons for every matched validation rule.
 */
export function getValidationReasons(
  item: RuleCheckItem,
  t?: Partial<TranslationSchema>
): string[] {
  const reasons: string[] = [];
  try {
    for (const match of matchRules(item)) {
      switch (match.ruleId) {
        case "signKeyword":
        case "titleKeyword": {
          const field = match.field ?? "style";
          const fieldLabel = t?.[field] ?? FIELD_FALLBACKS[field];
          const template = t?.reasonFieldContainsTerm ?? "Поле «{field}» содержит «{term}»";
          reasons.push(formatReason(template, { field: fieldLabel, term: match.term ?? "" }));
          break;
        }
        case "opEdToken": {
          const field = match.field ?? "style";
          const fieldLabel = t?.[field] ?? FIELD_FALLBACKS[field];
          const template =
            t?.reasonFieldContainsToken ?? "Поле «{field}» содержит «{term}» (отдельный токен)";
          reasons.push(formatReason(template, { field: fieldLabel, term: match.term ?? "" }));
          break;
        }
        case "commentEffect":
          reasons.push(t?.reasonComment ?? "Строка является комментарием (Comment)");
          break;
        case "fxEffect":
          reasons.push(t?.reasonEffectFx ?? "Поле «Эффект» имеет значение «fx»");
          break;
        case "emptyText":
          reasons.push(t?.reasonEmptyText ?? "Пустой текст");
          break;
        case "startsNumericTag": {
          const template = t?.reasonStartsNumericTag ?? "Текст начинается с тега «{term}»";
          reasons.push(formatReason(template, { term: match.term ?? "" }));
          break;
        }
        case "signName":
        case "creditKeyword": {
          const template = t?.reasonTextContainsTerm ?? "Текст содержит «{term}»";
          reasons.push(formatReason(template, { term: match.term ?? "" }));
          break;
        }
        case "uppercaseOnly":
          reasons.push(t?.reasonUppercase ?? "Только заглавные буквы");
          break;
        case "containsTags":
          reasons.push(t?.reasonTags ?? "Текст содержит теги");
          break;
      }
    }
  } catch (error) {
    console.error("Error getting validation reasons:", error);
  }
  return reasons;
}

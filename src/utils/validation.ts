import { type RuleStatus, type SubtitleItem, type ValidationRulesConfig } from "@types";

/** Item fields required to evaluate validation rules. */
type RuleCheckItem = Omit<SubtitleItem, "status" | "manualDecision">;

// Keywords for the built-in "signs" check
const SIGN_KEYWORDS = ["sign", "signs", "text", "надпись", "надписи", "текст"];

/**
 * Checks if a string contains any of the sign keywords (case-insensitive)
 */
export function hasSignKeyword(str: string): boolean {
  if (!str) return false;
  const normalized = str.toLowerCase();
  return SIGN_KEYWORDS.some((keyword) => normalized.includes(keyword));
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
 * Checks if the content has 2 or more backslashes inside ASS tags.
 * This is used for the SovetRomantica rule.
 */
export function hasSovetRomanticaTags(content: string): boolean {
  if (!content) return false;
  const tags = content.match(/\{[^{}]*\}/g);
  if (!tags) return false;

  for (const tag of tags) {
    const slashes = tag.match(/\\/g);
    if (slashes && slashes.length >= 2) {
      return true;
    }
  }
  return false;
}

/**
 * Validates a subtitle item and returns its rule-based status.
 * This does NOT account for user overrides which are handled at the state layer.
 */
export function calculateStatus(item: RuleCheckItem, config: ValidationRulesConfig): RuleStatus {
  try {
    // 1. SovetRomantica rule (takes ultimate precedence when enabled)
    if (config.sovetRomantica) {
      if (item.style && item.style.toLowerCase().includes("default")) {
        if (hasSovetRomanticaTags(item.content)) {
          return "suspected";
        }
        return "normal";
      }
      return "confirmed_sign";
    }

    // 2. Built-in rule (Red / confirmed_sign)
    if (hasSignKeyword(item.style) || hasSignKeyword(item.actor) || hasSignKeyword(item.effect)) {
      return "confirmed_sign";
    }

    // 3. Comment rule (Red / confirmed_sign): lines with [Comment] effect are always signs
    if (item.effect && item.effect.trim().startsWith("[Comment]")) {
      return "confirmed_sign";
    }

    // 4. Additional rule: uppercase check (Amber / suspected)
    if (config.uppercaseOnly && isUppercase(item.content)) {
      return "suspected";
    }

    // 5. Additional rules (Amber / suspected)
    if (config.containsTags && hasTags(item.content)) {
      return "suspected";
    }

    return "normal";
  } catch (error) {
    console.error("Error calculating validation status:", error);
    return "normal";
  }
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

/**
 * Returns a list of reasons/rules that flag this item as suspected or confirmed.
 */
export function getValidationReasons(
  item: RuleCheckItem,
  config: ValidationRulesConfig,
  t?: Record<string, string>
): string[] {
  const reasons: string[] = [];
  try {
    // 1. SovetRomantica rule (matches calculateStatus priority)
    if (config.sovetRomantica) {
      if (item.style && item.style.toLowerCase().includes("default")) {
        if (hasSovetRomanticaTags(item.content)) {
          reasons.push(t?.reasonSovetRomanticaTags ?? "SovetRomantica (2+ тегов в Default стиле)");
        }
      } else {
        reasons.push(t?.reasonSovetRomanticaStyle ?? "SovetRomantica (Не-Default стиль)");
      }
    }

    // 2. Built-in rule (keywords)
    if (hasSignKeyword(item.style) || hasSignKeyword(item.actor) || hasSignKeyword(item.effect)) {
      reasons.push(t?.reasonKeywords ?? "Стиль/Актёр/Эффект содержит ключевые слова");
    }

    // 3. Comment rule
    if (item.effect && item.effect.trim().startsWith("[Comment]")) {
      reasons.push(t?.reasonComment ?? "Строка является комментарием (Comment)");
    }

    // 4. Uppercase check
    if (config.uppercaseOnly && isUppercase(item.content)) {
      reasons.push(t?.reasonUppercase ?? "Только заглавные буквы");
    }

    // 5. Contains tags check
    if (config.containsTags && hasTags(item.content)) {
      reasons.push(t?.reasonTags ?? "Содержит теги");
    }
  } catch (error) {
    console.error("Error getting validation reasons:", error);
  }
  return reasons;
}

import { SubtitleItem, SubtitleStatus, ValidationRulesConfig } from "@types";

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
 * Validates a subtitle item and returns its rule-based status.
 * This does NOT account for user overrides which are handled at the state layer.
 */
export function calculateStatus(
  item: Omit<SubtitleItem, "status">,
  config: ValidationRulesConfig
): SubtitleStatus {
  try {
    // 1. SovetRomantica rule (takes ultimate precedence when enabled)
    if (config.sovetRomantica) {
      if (item.style && item.style.toLowerCase().includes("default")) {
        const tags = item.content.match(/\{[^{}]*\}/g);
        let hasSuspectedTag = false;
        if (tags) {
          for (const tag of tags) {
            const slashes = tag.match(/\\/g);
            if (slashes && slashes.length >= 2) {
              hasSuspectedTag = true;
              break;
            }
          }
        }
        if (hasSuspectedTag) {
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

    // 3. Additional rule: uppercase check (Amber / suspected)
    if (config.uppercaseOnly && isUppercase(item.content)) {
      return "suspected";
    }

    // 4. Additional rules (Amber / suspected)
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
  item: Omit<SubtitleItem, "status">,
  config: ValidationRulesConfig,
  t?: Record<string, string>
): string[] {
  const reasons: string[] = [];
  try {
    // 1. Uppercase check
    if (config.uppercaseOnly && isUppercase(item.content)) {
      reasons.push(t?.reasonUppercase ?? "Только заглавные буквы");
    }

    // 2. SovetRomantica rule
    if (config.sovetRomantica) {
      if (item.style && item.style.toLowerCase().includes("default")) {
        const tags = item.content.match(/\{[^{}]*\}/g);
        let hasSuspectedTag = false;
        if (tags) {
          for (const tag of tags) {
            const slashes = tag.match(/\\/g);
            if (slashes && slashes.length >= 2) {
              hasSuspectedTag = true;
              break;
            }
          }
        }
        if (hasSuspectedTag) {
          reasons.push(t?.reasonSovetRomanticaTags ?? "SovetRomantica (2+ тегов в Default стиле)");
        }
      } else {
        reasons.push(t?.reasonSovetRomanticaStyle ?? "SovetRomantica (Не-Default стиль)");
      }
    }

    // 3. Built-in rule
    if (hasSignKeyword(item.style) || hasSignKeyword(item.actor) || hasSignKeyword(item.effect)) {
      reasons.push(t?.reasonKeywords ?? "Стиль/Актёр/Эффект содержит ключевые слова");
    }

    // 4. Contains tags check
    if (config.containsTags && hasTags(item.content)) {
      reasons.push(t?.reasonTags ?? "Содержит теги");
    }
  } catch (error) {
    console.error("Error getting validation reasons:", error);
  }
  return reasons;
}

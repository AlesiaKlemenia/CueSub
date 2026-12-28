import { type SubtitleItem, type ValidationRulesConfig } from "@types";
import { stripTags } from "@utils/validation";

import { resolveStatus } from "./statusFsm";

/**
 * Removes formatting tags from the content of the targeted items.
 * Only items whose content actually changed are updated: their manual decision is reset
 * and the effective status is recalculated from the rules. Returns the original array
 * when nothing changed (in particular for an empty target list).
 */
export function clearTagsInItems(
  items: SubtitleItem[],
  targetIds: readonly string[],
  config: ValidationRulesConfig
): SubtitleItem[] {
  if (targetIds.length === 0) return items;

  const targetIdSet = new Set(targetIds);
  let changed = false;

  const updatedItems = items.map((item) => {
    if (!targetIdSet.has(item.id)) return item;
    const cleanedContent = stripTags(item.content);
    if (cleanedContent === item.content) return item;

    changed = true;
    const updated: SubtitleItem = {
      ...item,
      content: cleanedContent,
      manualDecision: "none",
    };
    return { ...updated, status: resolveStatus(updated, config) };
  });

  return changed ? updatedItems : items;
}

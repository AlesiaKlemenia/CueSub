import { type SubtitleItem } from "@types";

/**
 * Returns ids of the items between `anchorId` and `targetId` (inclusive),
 * preserving the order of the given list (usually the visible rows).
 * Falls back to the target item when the anchor is not present in the list.
 */
export function getRangeIds(
  items: readonly Pick<SubtitleItem, "id">[],
  anchorId: string,
  targetId: string
): string[] {
  if (items.length === 0) return [];

  const targetIndex = items.findIndex((item) => item.id === targetId);
  if (targetIndex === -1) return [];

  const anchorIndex = items.findIndex((item) => item.id === anchorId);
  if (anchorIndex === -1) return [targetId];

  const start = Math.min(anchorIndex, targetIndex);
  const end = Math.max(anchorIndex, targetIndex);
  return items.slice(start, end + 1).map((item) => item.id);
}

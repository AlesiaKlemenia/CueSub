/**
 * Returns the lowercase file extension including the leading dot.
 * Files without an extension (or with a trailing dot / dot-only name) return "".
 */
export function getExtension(fileName: string): string {
  if (!fileName) return "";

  const lastSeparatorIndex = Math.max(fileName.lastIndexOf("/"), fileName.lastIndexOf("\\"));
  const baseName = fileName.slice(lastSeparatorIndex + 1);
  const lastDotIndex = baseName.lastIndexOf(".");

  if (lastDotIndex <= 0 || lastDotIndex === baseName.length - 1) {
    return "";
  }

  return baseName.slice(lastDotIndex).toLowerCase();
}

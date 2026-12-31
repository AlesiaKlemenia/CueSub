/**
 * Decodes a raw file buffer as UTF-8 (fatal) and silently falls back to Windows-1251
 * when the bytes are not valid UTF-8. A UTF-8 BOM is stripped by TextDecoder automatically.
 */
export function decodeBuffer(buffer: ArrayBuffer): string {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(buffer);
  } catch {
    return new TextDecoder("windows-1251").decode(buffer);
  }
}

import { type SupportedEncoding } from "@types";

export const SUPPORTED_ENCODINGS: readonly SupportedEncoding[] = ["utf-8", "windows-1251"];

export function isSupportedEncoding(value: string): value is SupportedEncoding {
  return (SUPPORTED_ENCODINGS as readonly string[]).includes(value);
}

export interface DecodeBufferResult {
  content: string;
  detectedEncoding: SupportedEncoding;
}

/**
 * Decodes a raw file buffer using the requested encoding.
 * If the buffer is not valid for the requested encoding (e.g. UTF-8 with fatal decoding),
 * falls back to Windows-1251 when UTF-8 was requested.
 */
export function decodeBuffer(buffer: ArrayBuffer, encoding: SupportedEncoding): DecodeBufferResult {
  try {
    const content = new TextDecoder(encoding, { fatal: true }).decode(buffer);
    return { content, detectedEncoding: encoding };
  } catch (error) {
    if (encoding === "utf-8") {
      const content = new TextDecoder("windows-1251").decode(buffer);
      return { content, detectedEncoding: "windows-1251" };
    }
    throw error;
  }
}

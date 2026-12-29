import { decodeBuffer, isSupportedEncoding } from "./encoding";

describe("isSupportedEncoding", () => {
  it("accepts supported encodings only", () => {
    expect(isSupportedEncoding("utf-8")).toBe(true);
    expect(isSupportedEncoding("windows-1251")).toBe(true);
    expect(isSupportedEncoding("utf-16")).toBe(false);
    expect(isSupportedEncoding("")).toBe(false);
  });
});

describe("decodeBuffer", () => {
  it("decodes valid UTF-8 without falling back", () => {
    const buffer = new TextEncoder().encode("Привет, мир").buffer as ArrayBuffer;
    expect(decodeBuffer(buffer, "utf-8")).toEqual({
      content: "Привет, мир",
      detectedEncoding: "utf-8",
    });
  });

  it("falls back to windows-1251 when UTF-8 decoding fails", () => {
    // "Привет" encoded in Windows-1251.
    const buffer = new Uint8Array([0xcf, 0xf0, 0xe8, 0xe2, 0xe5, 0xf2]).buffer as ArrayBuffer;
    expect(decodeBuffer(buffer, "utf-8")).toEqual({
      content: "Привет",
      detectedEncoding: "windows-1251",
    });
  });

  it("decodes windows-1251 bytes when that encoding is requested explicitly", () => {
    const buffer = new Uint8Array([0xcf, 0xf0, 0xe8, 0xe2, 0xe5, 0xf2]).buffer as ArrayBuffer;
    expect(decodeBuffer(buffer, "windows-1251")).toEqual({
      content: "Привет",
      detectedEncoding: "windows-1251",
    });
  });
});

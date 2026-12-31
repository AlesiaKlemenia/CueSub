import { decodeBuffer } from "./encoding";

describe("decodeBuffer", () => {
  it("decodes valid UTF-8", () => {
    const buffer = new TextEncoder().encode("Привет, мир").buffer as ArrayBuffer;
    expect(decodeBuffer(buffer)).toBe("Привет, мир");
  });

  it("strips a UTF-8 BOM while decoding", () => {
    const body = new TextEncoder().encode("Hello");
    const bytes = new Uint8Array(3 + body.length);
    bytes.set([0xef, 0xbb, 0xbf], 0);
    bytes.set(body, 3);

    expect(decodeBuffer(bytes.buffer as ArrayBuffer)).toBe("Hello");
  });

  it("falls back to windows-1251 when UTF-8 decoding fails", () => {
    // "Привет" encoded in Windows-1251.
    const buffer = new Uint8Array([0xcf, 0xf0, 0xe8, 0xe2, 0xe5, 0xf2]).buffer as ArrayBuffer;
    expect(decodeBuffer(buffer)).toBe("Привет");
  });
});

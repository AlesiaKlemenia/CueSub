import fs from "fs";
import path from "path";

describe("Favicon SVG integrity & design tokens", () => {
  const faviconPath = path.resolve(__dirname, "../../public/favicon.svg");

  it("should exist in public directory", () => {
    try {
      expect(fs.existsSync(faviconPath)).toBe(true);
    } catch (error) {
      console.error("Failed to check favicon existence:", error);
      throw error;
    }
  });

  it("should be a valid non-empty SVG with correct viewBox and elements", () => {
    try {
      const content = fs.readFileSync(faviconPath, "utf-8");
      expect(content).toContain("<svg");
      expect(content).toContain('viewBox="0 0 512 512"');
      expect(content).toContain('id="bgGrad"');
      expect(content).toContain('id="cyanGrad"');
      expect(content).toContain('id="purpleGrad"');
      expect(content).toContain('id="indigoGrad"');
      expect(content).toContain('id="amberGrad"');
      expect(content).toContain("</svg>");
    } catch (error) {
      console.error("Failed to read or validate favicon content:", error);
      throw error;
    }
  });
});

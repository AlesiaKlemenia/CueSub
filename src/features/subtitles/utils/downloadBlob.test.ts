import { downloadBlob } from "./downloadBlob";

describe("downloadBlob", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    if (typeof window.URL.createObjectURL !== "function") {
      window.URL.createObjectURL = jest.fn();
    }
    if (typeof window.URL.revokeObjectURL !== "function") {
      window.URL.revokeObjectURL = jest.fn();
    }
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("creates an anchor element with the correct href, download attribute, clicks it, and revokes object URL after a delay", () => {
    const fakeUrl = "blob:http://localhost/12345";
    const createObjectURLSpy = jest.spyOn(window.URL, "createObjectURL").mockReturnValue(fakeUrl);
    const revokeObjectURLSpy = jest
      .spyOn(window.URL, "revokeObjectURL")
      .mockImplementation(() => {});

    let appendedElement: HTMLAnchorElement | null = null;
    let clicked = false;

    const appendChildSpy = jest.spyOn(document.body, "appendChild").mockImplementation((node) => {
      appendedElement = node as HTMLAnchorElement;
      return node;
    });

    const removeChildSpy = jest
      .spyOn(document.body, "removeChild")
      .mockImplementation((node) => node);

    const clickSpy = jest.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {
      clicked = true;
    });

    const blob = new Blob(["test content"], { type: "text/plain" });
    downloadBlob(blob, "output.txt");

    expect(createObjectURLSpy).toHaveBeenCalledWith(blob);
    expect(appendChildSpy).toHaveBeenCalled();
    expect(appendedElement).toBeDefined();
    if (appendedElement) {
      expect((appendedElement as HTMLAnchorElement).href).toBe(fakeUrl);
      expect((appendedElement as HTMLAnchorElement).download).toBe("output.txt");
    }
    expect(clicked).toBe(true);
    expect(removeChildSpy).toHaveBeenCalledWith(appendedElement);

    // Revocation is deferred so the browser has time to start the download.
    expect(revokeObjectURLSpy).not.toHaveBeenCalled();
    jest.advanceTimersByTime(100);
    expect(revokeObjectURLSpy).toHaveBeenCalledWith(fakeUrl);

    createObjectURLSpy.mockRestore();
    revokeObjectURLSpy.mockRestore();
    appendChildSpy.mockRestore();
    removeChildSpy.mockRestore();
    clickSpy.mockRestore();
  });

  it("always schedules revokeObjectURL even if an error occurs during DOM operations", () => {
    const fakeUrl = "blob:http://localhost/error-test";
    const createObjectURLSpy = jest.spyOn(window.URL, "createObjectURL").mockReturnValue(fakeUrl);
    const revokeObjectURLSpy = jest
      .spyOn(window.URL, "revokeObjectURL")
      .mockImplementation(() => {});

    const appendChildSpy = jest.spyOn(document.body, "appendChild").mockImplementation(() => {
      throw new Error("Simulated DOM failure");
    });

    const blob = new Blob(["test error"], { type: "text/plain" });

    expect(() => {
      downloadBlob(blob, "error.txt");
    }).toThrow("Simulated DOM failure");

    expect(revokeObjectURLSpy).not.toHaveBeenCalled();
    jest.advanceTimersByTime(100);
    expect(revokeObjectURLSpy).toHaveBeenCalledWith(fakeUrl);

    createObjectURLSpy.mockRestore();
    revokeObjectURLSpy.mockRestore();
    appendChildSpy.mockRestore();
  });
});

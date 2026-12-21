import { detectSuggestionImageMime } from "@/lib/app-suggestions/image-bytes";

describe("detectSuggestionImageMime", () => {
  it("reconnaît un PNG", () => {
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]);
    expect(detectSuggestionImageMime(png)).toBe("image/png");
  });

  it("refuse du HTML annoncé comme image", () => {
    expect(detectSuggestionImageMime(Buffer.from("<html></html>"))).toBeNull();
  });

  it("reconnaît un GIF", () => {
    expect(detectSuggestionImageMime(Buffer.from("GIF89aXXXX"))).toBe("image/gif");
  });
});

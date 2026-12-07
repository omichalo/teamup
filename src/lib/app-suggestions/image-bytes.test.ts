import { imageBufferMatchesContentType } from "@/lib/app-suggestions/image-bytes";

describe("imageBufferMatchesContentType", () => {
  it("reconnaît un en-tête PNG et refuse un HTML déclaré en image", () => {
    const png = Buffer.from([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00,
    ]);
    expect(imageBufferMatchesContentType(png, "image/png")).toBe(true);
    expect(
      imageBufferMatchesContentType(Buffer.from("<html></html>"), "image/png")
    ).toBe(false);
  });
});

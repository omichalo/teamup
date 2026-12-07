import { detectExpenseAttachmentMime } from "./detect-attachment-mime";
import { toPublicExpenseClaim } from "./public-claim";
import { assertExpenseReceiptStoragePath } from "./storage-path";
import type { ExpenseClaim } from "./types";

describe("detectExpenseAttachmentMime", () => {
  it("detects jpeg png webp pdf", () => {
    expect(
      detectExpenseAttachmentMime(Buffer.from([0xff, 0xd8, 0xff, 0xe0]))
    ).toBe("image/jpeg");
    expect(
      detectExpenseAttachmentMime(
        Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
      )
    ).toBe("image/png");

    const webp = Buffer.alloc(12);
    webp.write("RIFF", 0);
    webp.write("WEBP", 8);
    expect(detectExpenseAttachmentMime(webp)).toBe("image/webp");

    expect(detectExpenseAttachmentMime(Buffer.from("%PDF-1.4"))).toBe(
      "application/pdf"
    );
    expect(detectExpenseAttachmentMime(Buffer.from("hello"))).toBeNull();
  });
});

describe("assertExpenseReceiptStoragePath", () => {
  it("accepts canonical paths and rejects traversal", () => {
    expect(() =>
      assertExpenseReceiptStoragePath("expense-receipts/uid1/claim1/file.jpg", {
        uid: "uid1",
        claimId: "claim1",
      })
    ).not.toThrow();
    expect(() => assertExpenseReceiptStoragePath("../etc/passwd")).toThrow();
    expect(() =>
      assertExpenseReceiptStoragePath(
        "expense-receipts/other/claim1/file.jpg",
        { uid: "uid1" }
      )
    ).toThrow();
  });
});

describe("toPublicExpenseClaim", () => {
  it("strips storagePath from attachments", () => {
    const claim = {
      id: "c1",
      attachments: [
        {
          id: "a1",
          storagePath: "expense-receipts/u/c/a1.png",
          mimeType: "image/png",
          sizeBytes: 10,
          fileName: "x.png",
          uploadedByUid: "u",
          createdAt: "2026-01-01T00:00:00.000Z",
        },
      ],
    } as ExpenseClaim;
    const pub = toPublicExpenseClaim(claim);
    expect(pub.attachments[0]).not.toHaveProperty("storagePath");
    expect(pub.attachments[0]?.fileName).toBe("x.png");
  });
});

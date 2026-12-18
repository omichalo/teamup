import {
  adminTabIdFromIndex,
  parseAdminTabParam,
} from "@/lib/admin/admin-tabs";

describe("admin tabs helpers", () => {
  it("parses known tab query values", () => {
    expect(parseAdminTabParam("sync")).toBe(0);
    expect(parseAdminTabParam("users")).toBe(1);
    expect(parseAdminTabParam("locations")).toBe(2);
    expect(parseAdminTabParam("discord")).toBe(3);
  });

  it("falls back to sync for unknown values", () => {
    expect(parseAdminTabParam(null)).toBe(0);
    expect(parseAdminTabParam("nope")).toBe(0);
  });

  it("maps index back to tab id", () => {
    expect(adminTabIdFromIndex(1)).toBe("users");
    expect(adminTabIdFromIndex(99)).toBe("sync");
  });
});

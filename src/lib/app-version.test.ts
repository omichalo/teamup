import { APP_VERSION } from "./app-version";

describe("APP_VERSION", () => {
  it("suit SemVer x.y.z", () => {
    expect(APP_VERSION).toMatch(/^\d+\.\d+\.\d+$/);
  });
});

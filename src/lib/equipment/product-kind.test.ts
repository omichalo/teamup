import { defaultTracksStock, resolveTracksStock } from "./product-kind";

describe("equipment product kind", () => {
  it("defaults club services to untracked stock", () => {
    expect(defaultTracksStock("services")).toBe(false);
    expect(defaultTracksStock("accessoires")).toBe(true);
  });

  it("keeps an explicit tracksStock flag over the category default", () => {
    expect(resolveTracksStock(true, "services")).toBe(true);
    expect(resolveTracksStock(false, "accessoires")).toBe(false);
    expect(resolveTracksStock(undefined, "services")).toBe(false);
  });
});

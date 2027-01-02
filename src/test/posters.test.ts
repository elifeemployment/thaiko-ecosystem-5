import { describe, expect, it } from "vitest";

import { posterLinkTarget } from "@/lib/posters";

describe("posterLinkTarget", () => {
  it("opens only the allowed customer pages", () => {
    expect(posterLinkTarget("/customer/products")).toBe("/customer/products");
    expect(posterLinkTarget("/customer/stitching")).toBe("/customer/stitching");
  });

  it("opens nothing for an empty or unknown link", () => {
    expect(posterLinkTarget(null)).toBeNull();
    expect(posterLinkTarget("")).toBeNull();
    expect(posterLinkTarget("https://example.com")).toBeNull();
  });
});

import { describe, expect, it } from "vitest";
import { getDefaultLanguage } from "../services/region";

describe("getDefaultLanguage", () => {
  it("returns Vietnamese when region is VN", () => {
    expect(getDefaultLanguage("VN", "en-US", "America/New_York")).toBe("vi");
  });

  it("returns English for non-VN explicit region", () => {
    expect(getDefaultLanguage("US", "vi-VN", "Asia/Ho_Chi_Minh")).toBe("en");
  });

  it("uses browser locale when region is unknown", () => {
    expect(getDefaultLanguage(undefined, "vi-VN", "America/New_York")).toBe("vi");
  });

  it("uses timezone as secondary hint", () => {
    expect(getDefaultLanguage(undefined, "en-US", "Asia/Ho_Chi_Minh")).toBe("vi");
  });

  it("falls back to English", () => {
    expect(getDefaultLanguage(undefined, "en-US", "America/New_York")).toBe("en");
  });
});

import { describe, expect, it } from "vitest";
import { discountPercent, formatPrice } from "@/lib/site";

describe("formatPrice", () => {
  it.each([
    [0, "₹0"],
    [5, "₹5"],
    [999, "₹999"],
    [1000, "₹1,000"],
    [12345, "₹12,345"],
    [100000, "₹1,00,000"],
    [125000, "₹1,25,000"],
    [12345678, "₹1,23,45,678"],
  ])("%d is shown as %s (Indian digit grouping)", (n, expected) => {
    expect(formatPrice(n)).toBe(expected);
  });

  it("uses the currency the owner chose", () => {
    expect(formatPrice(1500, "$")).toBe("$1,500");
    expect(formatPrice(1500, "Rs ")).toBe("Rs 1,500");
    expect(formatPrice(1500, "")).toBe("1,500");
  });

  it("keeps paise but drops a useless .00", () => {
    expect(formatPrice(1499.5)).toBe("₹1,499.5");
    expect(formatPrice(1499.0)).toBe("₹1,499");
  });

  it("rounds long decimals to three places at most (toLocaleString default)", () => {
    expect(formatPrice(10.12345)).toBe("₹10.123");
  });

  it("negative amounts keep the minus sign after the symbol", () => {
    expect(formatPrice(-500)).toBe("₹-500");
  });
});

describe("discountPercent", () => {
  const p = (price: number, original_price: number | null) => ({ price, original_price });

  it("is the saved share of the original price, rounded", () => {
    expect(discountPercent(p(1200, 1500))).toBe(20);
    expect(discountPercent(p(1000, 1500))).toBe(33);
    expect(discountPercent(p(1, 3))).toBe(67);
  });

  it("is 0 when there is no original price (no sale)", () => {
    expect(discountPercent(p(1200, null))).toBe(0);
  });

  it("is 0 when the original price is 0 (never divides by zero)", () => {
    expect(discountPercent(p(0, 0))).toBe(0);
  });

  it("100% off", () => {
    expect(discountPercent(p(0, 500))).toBe(100);
  });

  it("is never NaN or Infinity", () => {
    for (const x of [p(0, 0), p(10, 0), p(0, 10), p(5, 5)]) expect(Number.isFinite(discountPercent(x))).toBe(true);
  });

  it("a price above the original gives a negative number (the API never sends this: it only sets original_price on a real sale)", () => {
    expect(discountPercent(p(2000, 1500))).toBeLessThan(0);
  });
});

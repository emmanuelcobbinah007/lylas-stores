import { describe, expect, it } from "vitest";
import { promoCodeProblem, promoDiscount, type PromoCodeRecord } from "./promoCodes";

const now = new Date("2026-12-19T12:00:00Z");
const code = (overrides: Partial<PromoCodeRecord> = {}): PromoCodeRecord => ({
  id: "p1",
  code: "WELCOME10",
  discountType: "PERCENTAGE",
  discountValue: 10,
  isActive: true,
  usageLimit: null,
  perUserLimit: null,
  expiresAt: null,
  storefront: "LYLA",
  ...overrides,
});
const unused = { totalUses: 0, customerUses: 0, now };

describe("promoCodeProblem", () => {
  it("accepts an active Lyla's code within its limits", () => {
    expect(promoCodeProblem(code({ usageLimit: 5, perUserLimit: 1 }), { ...unused, totalUses: 4 })).toBeNull();
  });

  it("refuses a missing code and another Storefront's code alike", () => {
    expect(promoCodeProblem(null, unused)).toBe("Invalid promo code");
    expect(promoCodeProblem(code({ storefront: "LORACE" }), unused)).toBe("Invalid promo code");
  });

  it("refuses an inactive or expired code", () => {
    expect(promoCodeProblem(code({ isActive: false }), unused)).toBe("Promo code is not active");
    expect(promoCodeProblem(code({ expiresAt: new Date("2026-12-18T00:00:00Z") }), unused)).toBe("Promo code has expired");
  });

  it("refuses a code used up overall or by this Customer", () => {
    expect(promoCodeProblem(code({ usageLimit: 3 }), { ...unused, totalUses: 3 })).toBe("Promo code usage limit exceeded");
    expect(promoCodeProblem(code({ perUserLimit: 1 }), { ...unused, customerUses: 1 })).toBe(
      "You have already used this promo code the maximum number of times"
    );
  });
});

describe("promoDiscount", () => {
  it("takes a percentage or a fixed amount off, never more than the subtotal", () => {
    expect(promoDiscount(code(), 250)).toBe(25);
    expect(promoDiscount(code({ discountType: "FIXED", discountValue: 40 }), 250)).toBe(40);
    expect(promoDiscount(code({ discountType: "FIXED", discountValue: 400 }), 250)).toBe(250);
  });
});

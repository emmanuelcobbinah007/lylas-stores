import { describe, expect, it } from "vitest";
import { variantView } from "./variantView";
import type { SellableVariant, VariantProduct } from "./variantRules";

const v = (id: string, name: string, stock: number, price: number | null, position = 0): SellableVariant => ({
  id,
  name,
  stock,
  price,
  position,
});
const product = (overrides: Partial<VariantProduct> = {}): VariantProduct => ({
  id: "p1",
  price: 120,
  salePercent: 0,
  stock: 0,
  variants: [],
  variantSet: null,
  ...overrides,
});

describe("variantView", () => {
  it("shows no picker for a Product with only the Default Variant", () => {
    const view = variantView(product({ price: 35, stock: 56, variants: [v("d", "Default", 56, null)] }));
    expect(view).toMatchObject({ hasVariants: false, variants: [], originalPrice: "₵35.00", stock: 56, inStock: true });
    expect(view.price).toBeUndefined();
    expect(view.priceRange).toBeUndefined();
  });

  it("prices each option and shows the range when they differ", () => {
    const view = variantView(
      product({
        variants: [v("s", "Small", 27, null, 0), v("l", "Large", 0, 345, 1)],
        variantSet: { label: "Size" },
      })
    );
    expect(view.hasVariants).toBe(true);
    expect(view.variants.map((o) => [o.name, o.originalPrice, o.price, o.stock])).toEqual([
      ["Small", "₵120.00", undefined, 27],
      ["Large", "₵345.00", undefined, 0],
    ]);
    expect(view.originalPrice).toBe("₵120.00");
    expect(view.priceRange).toBe("₵120.00 – ₵345.00");
    expect(view.inStock).toBe(true);
  });

  it("gives every option its sale price and keeps the price before it", () => {
    const view = variantView(
      product({ price: 200, salePercent: 10, variants: [v("a", "Cream", 3, null), v("b", "Sage", 0, 300, 1)] })
    );
    expect(view.variants.map((o) => [o.price, o.originalPrice])).toEqual([
      ["₵180.00", "₵200.00"],
      ["₵270.00", "₵300.00"],
    ]);
    expect([view.price, view.originalPrice, view.priceRange]).toEqual(["₵180.00", "₵200.00", "₵180.00 – ₵270.00"]);
  });

  it("is out of stock when every Variant is", () => {
    const view = variantView(product({ variants: [v("a", "Cream", 0, null), v("b", "Sage", 0, null, 1)] }));
    expect([view.stock, view.inStock]).toEqual([0, false]);
  });

  it("sells a Product with no Variants on Product stock", () => {
    expect(variantView(product({ stock: 4 }))).toMatchObject({ hasVariants: false, stock: 4, inStock: true });
  });
});

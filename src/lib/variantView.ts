// What Lyla's pages show about a Product's Variants: the picker's options with
// their prices, the price range, and stock. Pure and client-safe; the product
// APIs build it from the database with `variantInclude`.
// Lyla's prices: `originalPrice` is always the price before any sale, and
// `price` is the sale price, present only when there is a sale.
import {
  chargePrice,
  needsVariantPicker,
  pickerVariants,
  priceBeforeSale,
  priceRange,
  totalStock,
  variantLabel,
  type VariantProduct,
} from "./variantRules";

/** What the product APIs load with a Product so these rules can run. */
export const variantInclude = {
  variants: { orderBy: { position: "asc" as const } },
  variantSet: { select: { label: true } },
};

/** Money as Lyla's has always shown it, e.g. "₵120.00". */
export const cedis = (amount: number) => `₵${amount.toFixed(2)}`;

/** One option in the picker, priced for the Customer. */
export interface VariantOption {
  id: string;
  name: string;
  stock: number;
  /** The price before any sale. */
  originalPrice: string;
  /** The sale price; only when on sale. */
  price?: string;
}

export interface ProductVariantView {
  /** True when the Customer must choose a Variant before adding to the cart. */
  hasVariants: boolean;
  /** The picker's heading: the Variant set's label, else "Size". */
  variantLabel: string;
  variants: VariantOption[];
  /** The cheapest price before any sale: what a listing shows. */
  originalPrice: string;
  /** The cheapest sale price; only when on sale. */
  price?: string;
  /** "₵120.00 – ₵345.00" (after any sale) when the Variants cost different amounts. */
  priceRange?: string;
  stock: number;
  inStock: boolean;
}

export function variantView(product: VariantProduct): ProductVariantView {
  const onSale = product.salePercent > 0;
  const range = priceRange(product);
  // One sale applies to every Variant, so the cheapest stays the cheapest before it.
  const variants = product.variants ?? [];
  const cheapestBeforeSale = Math.min(
    ...(variants.length ? variants.map((variant) => priceBeforeSale(product, variant)) : [product.price])
  );
  const stock = totalStock(product);
  return {
    hasVariants: needsVariantPicker(product),
    variantLabel: variantLabel(product),
    variants: pickerVariants(product).map((variant) => ({
      id: variant.id,
      name: variant.name,
      stock: variant.stock,
      originalPrice: cedis(priceBeforeSale(product, variant)),
      price: onSale ? cedis(chargePrice(product, variant)) : undefined,
    })),
    originalPrice: cedis(cheapestBeforeSale),
    price: onSale ? cedis(range.min) : undefined,
    priceRange: range.min !== range.max ? `${cedis(range.min)} – ${cedis(range.max)}` : undefined,
    stock,
    inStock: stock > 0,
  };
}

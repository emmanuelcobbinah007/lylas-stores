// Whether a Promo code can be used on a Lyla's Stores Order, and what it takes
// off. The checkout's "Apply" check and Order creation use the same rule, so a
// code is never accepted at one and refused at the other.
import type { PrismaClient, Prisma } from "@/generated/prisma";

export const STOREFRONT = "LYLA" as const;

/** The parts of a Promo code these rules need. */
export interface PromoCodeRecord {
  id: string;
  code: string;
  discountType: "PERCENTAGE" | "FIXED" | string;
  discountValue: number;
  isActive: boolean;
  usageLimit: number | null;
  perUserLimit: number | null;
  expiresAt: Date | null;
  storefront: string | null;
}

export interface PromoCodeUse {
  /** Times the code has been used by anyone. */
  totalUses: number;
  /** Times this Customer has used it. */
  customerUses: number;
  now: Date;
}

/** Why the code can't be used, or null when it can. */
export function promoCodeProblem(promo: PromoCodeRecord | null, use: PromoCodeUse): string | null {
  if (!promo || promo.storefront !== STOREFRONT) return "Invalid promo code";
  if (!promo.isActive) return "Promo code is not active";
  if (promo.expiresAt && promo.expiresAt < use.now) return "Promo code has expired";
  if (promo.usageLimit !== null && use.totalUses >= promo.usageLimit) return "Promo code usage limit exceeded";
  if (promo.perUserLimit !== null && use.customerUses >= promo.perUserLimit) {
    return "You have already used this promo code the maximum number of times";
  }
  return null;
}

/** What the code takes off an Order of this subtotal: never more than the subtotal. */
export function promoDiscount(promo: PromoCodeRecord, subtotal: number): number {
  const amount = promo.discountType === "PERCENTAGE" ? (subtotal * promo.discountValue) / 100 : promo.discountValue;
  return Math.max(0, Math.min(amount, subtotal));
}

export type PromoCodeCheck =
  | { ok: true; promo: PromoCodeRecord; discountAmount: number }
  | { ok: false; error: string };

/** Looks the code up and checks it for this Customer. `db` may be a transaction. */
export async function checkPromoCode(
  db: PrismaClient | Prisma.TransactionClient,
  code: string,
  customerId: string,
  subtotal: number
): Promise<PromoCodeCheck> {
  const promo = await db.promoCode.findUnique({ where: { code: code.trim().toUpperCase() } });
  const [totalUses, customerUses] = promo
    ? await Promise.all([
        db.promoCodeUsage.count({ where: { promoCodeId: promo.id } }),
        db.promoCodeUsage.count({ where: { promoCodeId: promo.id, userId: customerId } }),
      ])
    : [0, 0];
  const problem = promoCodeProblem(promo, { totalUses, customerUses, now: new Date() });
  if (problem || !promo) return { ok: false, error: problem ?? "Invalid promo code" };
  return { ok: true, promo, discountAmount: promoDiscount(promo, subtotal) };
}

import { NextRequest, NextResponse } from "next/server";
import { PrismaClient } from "@/generated/prisma";
import { customerIdFrom, signInRequired } from "@/lib/customer";
import { checkPromoCode } from "@/lib/promoCodes";

const prisma = new PrismaClient();

export async function POST(request: NextRequest) {
  try {
    // The Customer comes from their sign-in token, not the request body.
    const userId = customerIdFrom(request);
    if (!userId) return signInRequired();
    const { code, orderTotal } = await request.json();

    if (!code || typeof code !== "string") {
      return NextResponse.json({ error: "Promo code is required" }, { status: 400 });
    }
    const total = Number(orderTotal);
    if (!Number.isFinite(total) || total < 0) {
      return NextResponse.json({ error: "Order total must be a number of 0 or more" }, { status: 400 });
    }

    const check = await checkPromoCode(prisma, code, userId, total);
    if (!check.ok) {
      return NextResponse.json({ error: check.error }, { status: 400 });
    }
    const promoCode = check.promo;
    const discountAmount = check.discountAmount;

    return NextResponse.json({
      success: true,
      discount: {
        code: promoCode.code,
        discountType: promoCode.discountType,
        discountValue: promoCode.discountValue,
        discountAmount,
      },
    });
  } catch (error) {
    console.error("Promo code validation error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

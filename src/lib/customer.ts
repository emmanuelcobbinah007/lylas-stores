// Who the Customer is, from their sign-in token. Tokens are signed only with
// JWT_SECRET: there is no fallback secret, so a token nobody signed with the
// real secret is never accepted.
import jwt from "jsonwebtoken";
import { NextResponse } from "next/server";

/** The secret sign-in tokens are signed with. Throws when it isn't set, rather than signing with a guessable one. */
export function jwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error("JWT_SECRET is not set");
  return secret;
}

/** A sign-in token for a Customer, valid for 7 days. */
export function signCustomerToken(user: { id: string; email: string; role: string }): string {
  return jwt.sign({ userId: user.id, email: user.email, role: user.role }, jwtSecret(), { expiresIn: "7d" });
}

/** The token the request carries: the `token` cookie, else an `Authorization: Bearer` header. */
export function tokenFrom(request: { cookies: { get(name: string): { value: string } | undefined }; headers: Headers }): string | null {
  const cookie = request.cookies.get("token")?.value;
  if (cookie) return cookie;
  const header = request.headers.get("authorization");
  return header?.startsWith("Bearer ") ? header.slice("Bearer ".length) || null : null;
}

/** The signed-in Customer's id, or null when the token is missing, expired or not signed with JWT_SECRET. */
export function customerIdFrom(request: Parameters<typeof tokenFrom>[0]): string | null {
  const token = tokenFrom(request);
  if (!token) return null;
  try {
    const decoded = jwt.verify(token, jwtSecret());
    if (typeof decoded !== "object" || decoded === null) return null;
    const id = (decoded as { userId?: unknown; id?: unknown }).userId ?? (decoded as { id?: unknown }).id;
    return typeof id === "string" && id ? id : null;
  } catch {
    return null;
  }
}

/** The answer when a route needs a signed-in Customer. */
export function signInRequired() {
  return NextResponse.json({ success: false, error: "Please sign in to continue." }, { status: 401 });
}
